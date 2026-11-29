"""Run a bounded review-only synchronization from the curated catalog."""

import argparse
import fcntl
import json
import os
import subprocess
import sys
import tempfile
import time
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

from workers.approvals import APPROVALS
from workers.discovery import ADAPTERS, changes
from workers.extract import deduplicate
from workers.fetch import digest
from workers.probe import DEADLINE_SECONDS
from workers.registry import DATA, load_registry
from workers.validate import validate
from workers.usage import usage_status

RUN_SECONDS = 60
HISTORY_LIMIT = 12
QUEUE_LIMIT = 150


def seeds(name):
    return json.loads((DATA / "seeds" / f"{name}.json").read_text())["items"]


def discover(registry):
    for source in registry.values():
        approval = APPROVALS.get(source.id)
        if not approval or approval.adapter != "link":
            yield source.id, source, approval.target if approval else source.base_url, bool(approval)
    for name in ("programs", "ielts-resources", "ielts-mock-tests"):
        for item in seeds(name):
            url = item["url"]
            match = next(((source, approval) for sid, approval in APPROVALS.items()
                          if (source := registry.get(sid)) and approval.adapter == "link"
                          and approval.target == url), (None, None))
            yield f"{name}:{item.get('slug') or item['id']}", match[0], url, match[1] is not None


def probe(source_id, prior, timeout):
    try:
        process = subprocess.run(
            [sys.executable, "-m", "workers.probe", source_id],
            input=json.dumps(prior), capture_output=True, text=True, timeout=timeout, check=True,
        )
    except subprocess.TimeoutExpired as exc:
        result = {"outcome": "source_unavailable", "reason": "process_deadline"}
        if exc.stdout and b"\n" in exc.stdout:
            result["policy"] = json.loads(exc.stdout.split(b"\n", 1)[0])
        return result
    except subprocess.CalledProcessError:
        return {"outcome": "source_unavailable", "reason": "probe_process_failed"}
    return json.loads(process.stdout.splitlines()[-1])


def atomic_json(path, value):
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as stream:
        temporary = Path(stream.name)
        try:
            json.dump(value, stream, indent=2, ensure_ascii=True)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


def add_review(state, item):
    key = digest(json.dumps(item, sort_keys=True).encode())
    queue = state["queue"]
    if key not in queue and len(queue) >= QUEUE_LIMIT:
        evict = next((fingerprint for fingerprint, entry in queue.items()
                      if entry["state"] == "reviewed"), None)
        if evict is None:
            return False
        del queue[evict]
    queue.setdefault(key, dict(item, state="open"))
    return True


def run(state, args, save):
    registry = load_registry()
    # Manual-only coverage is reported every run and does not need a queue entry.
    state["queue"] = {key: item for key, item in state["queue"].items()
                      if item.get("reason") != "no_exact_approval"}
    reviewed = seeds("scholarships")
    now = datetime.now(UTC)
    deadline = time.monotonic() + RUN_SECONDS
    usage = usage_status(os.environ.get("WORKER_USAGE_SNAPSHOT"), now.date())
    history = state["history"]
    cooldowns = state.setdefault("terms_cooldowns", {})
    for previous in history:
        # Recover provider throttles from checkpoints created before cooldowns were shared.
        for result in previous["results"]:
            terms = result.get("policy", {}).get("terms", {})
            if terms.get("status") == 429 and result.get("retry_seconds"):
                retry = datetime.fromisoformat(previous["started_at"]) + timedelta(seconds=result["retry_seconds"])
                cooldowns[terms["url"]] = max(cooldowns.get(terms["url"], ""), retry.isoformat())
    state["terms_cooldowns"] = cooldowns = {url: until for url, until in cooldowns.items()
                                               if now < datetime.fromisoformat(until)}
    for previous in history:
        if previous["status"] == "running":
            previous["status"] = "interrupted"
    run_info = {"id": str(uuid4()), "started_at": now.isoformat(), "status": "running",
                "dry_run": args.dry_run, "usage": usage, "results": []}
    history.append(run_info)
    del history[:-HISTORY_LIMIT]
    save()
    probes = 0
    targets = sorted(discover(registry), key=lambda entry: (
        state["sources"].get(entry[0], {}).get("last_attempt", "") if entry[3] else "",
        not entry[3],
    ))
    for key, source, target, approved in targets:
        if args.source and key != args.source:
            continue
        seen = None
        attempted = False
        checkpoint = state["sources"].setdefault(key, {})
        due = checkpoint.get("next_check")
        approved = approved and source.permission == "allowed" and source.extraction == "html"
        approval = APPROVALS[source.id] if approved else None
        cache_key = digest(repr(approval).encode()) if approval else None
        if not approved:
            result = {"outcome": "manual_review", "reason": "no_exact_approval"}
        elif due and now < datetime.fromisoformat(due) and checkpoint.get("approval") == cache_key:
            result = {"outcome": "deferred", "next_check": due}
        elif approval.terms in cooldowns:
            result = {"outcome": "deferred", "reason": "shared_terms_cooldown",
                      "next_check": cooldowns[approval.terms]}
        elif probes >= usage["max_probes"] or time.monotonic() >= deadline:
            result = {"outcome": "deferred", "reason": "quota_guard" if probes >= usage["max_probes"] < 2 else "run_budget"}
        else:
            if probes:
                time.sleep(1)
            attempted = True
            probes += 1
            prior = checkpoint.get("response", {}) if checkpoint.get("approval") == cache_key else {}
            result = probe(source.id, prior, max(0, min(DEADLINE_SECONDS, deadline - time.monotonic())))
            if result.get("policy", {}).get("terms", {}).get("status") == 429:
                retry = timedelta(seconds=max(result.get("retry_seconds", 0), 7 * 86400))
                cooldowns[approval.terms] = (now + retry).isoformat()
            checkpoint["approval"] = cache_key
            if not prior:
                checkpoint.pop("response", None)
            outcome = result["outcome"]
            if outcome in {"fetched", "hash_unchanged", "not_modified"}:
                if outcome != "not_modified":
                    validators = {}
                    for field, header in (("etag", "If-None-Match"), ("modified", "If-Modified-Since")):
                        if value := result.pop(field):
                            validators[header] = value
                    checkpoint["response"] = {"hash": result["hash"], "validators": validators}
                changed = outcome == "fetched" and "hash" in prior
                checkpoint.update(health="healthy", failures=0, last_success=now.isoformat())
                delay = timedelta(days=source.refresh_days)
                if outcome == "fetched":
                    result["change"] = "content_changed" if changed else "baseline"
                    if approval.adapter in ADAPTERS:
                        observations = result.pop("candidates")
                        seen = state.setdefault("discovery", {}).copy()
                        try:
                            result["candidates"] = changes(observations, reviewed, seen)
                        except ValueError as exc:
                            # Retry extraction on a later tick if the checkpoint cannot accept it.
                            checkpoint.pop("response", None)
                            seen = None
                            checkpoint["health"] = "manual_review"
                            result.update(outcome="manual_review", reason=str(exc), candidates=[])
                        else:
                            result["observations"] = len(observations)
                    else:
                        result["candidates"] = deduplicate(result["candidates"], reviewed)
            else:
                failures = min(checkpoint.get("failures", 0) + 1, 8)
                checkpoint.update(health=outcome, failures=failures)
                delay = timedelta(days=min(30, 2 ** (failures - 1)))
                if outcome == "manual_review" or result.get("status") in {401, 403, 429}:
                    delay = max(delay, timedelta(days=7))
                delay = max(delay, timedelta(seconds=result.get("retry_seconds", 0)))
            checkpoint.update(last_attempt=now.isoformat(), next_check=(now + delay).isoformat())
        outcome = result["outcome"]
        if outcome == "manual_review":
            checkpoint["health"] = "manual_review"
        is_listing = approval and approval.adapter in ADAPTERS
        needs_review = outcome == "fetched" and (not is_listing or result["candidates"])
        if approved and (outcome in {"manual_review", "source_unavailable"} or needs_review):
            issue = {"source": key, "url": target, "reason": result.get("reason", result.get("change")),
                     "verification": "source_unavailable" if outcome == "source_unavailable" else "needs_verification"}
            if "hash" in result:
                issue["hash"] = result["hash"]
                issue["candidates"] = result["candidates"]
            if not add_review(state, issue):
                result["queue_full"] = True
                if needs_review:
                    checkpoint.pop("response", None)
                    checkpoint.update(health="review_queue_full",
                                      next_check=(now + timedelta(days=1)).isoformat())
            elif seen is not None:
                state["discovery"] = seen
        elif seen is not None:
            state["discovery"] = seen
        if approved:
            last_success = checkpoint.get("last_success")
            stale = not last_success or now >= datetime.fromisoformat(last_success) + timedelta(days=source.refresh_days)
            result["freshness"] = "overdue" if stale else "current"
            result["last_success"] = last_success
            result["health"] = checkpoint.get("health", "unchecked")
        if source:
            result["permission"] = source.permission
        run_info["results"].append({"source": key, "url": target, **result})
        if attempted:
            save()
    run_info.update(status="review_required" if any(item["state"] == "open" for item in state["queue"].values())
                    or any(result.get("queue_full") for result in run_info["results"])
                    else "completed", finished_at=datetime.now(UTC).isoformat())
    run_info["http_attempts_recorded"] = sum(item.get("attempts", 0) for item in run_info["results"])
    save()
    return run_info


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", help="Limit the run to a registry source ID")
    parser.add_argument("--dry-run", action="store_true", help="Probe and report without advancing state")
    parser.add_argument("--state-dir", type=Path, default=Path(".worker-state"))
    parser.add_argument("--resolve", metavar="FINGERPRINT", nargs="+",
                        help="Mark queue items reviewed without changing the catalog")
    parser.add_argument("--report", type=Path, default=Path("worker-review.json"))
    args = parser.parse_args()
    if args.resolve and (args.dry_run or args.source):
        parser.error("--resolve only updates the local review queue")
    validate()
    if args.source and not any(key == args.source for key, *_ in discover(load_registry())):
        parser.error("unknown source ID")
    args.state_dir.mkdir(parents=True, exist_ok=True)
    state_path = args.state_dir / "checkpoint.json"
    if args.report.resolve() == state_path.resolve():
        parser.error("report and checkpoint must use different paths")
    with (args.state_dir / "sync.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        state = json.loads(state_path.read_text()) if state_path.exists() else {
            "sources": {}, "history": [], "queue": {},
        }

        def save():
            if not args.dry_run:
                atomic_json(state_path, state)

        if args.resolve:
            if any(fingerprint not in state["queue"] for fingerprint in args.resolve):
                parser.error("unknown review fingerprint")
            for fingerprint in args.resolve:
                state["queue"][fingerprint]["state"] = "reviewed"
            save()
            print(json.dumps({"reviewed": args.resolve}))
            return
        run_info = run(state, args, save)
        manual = sum(item.get("reason") == "no_exact_approval" for item in run_info["results"])
        coverage = {"automated": len(run_info["results"]) - manual, "manual_only": manual}
        atomic_json(args.report, {"coverage": coverage, "run": run_info, "sources": {
            key: {field: value for field, value in source.items() if field not in {"response", "approval"}}
            for key, source in state["sources"].items()
        }, "history": [{k: v for k, v in entry.items() if k != "results"} for entry in state["history"]],
            "review_queue": [dict(item, fingerprint=key) for key, item in state["queue"].items()]})
        print(json.dumps({"status": run_info["status"], "dry_run": args.dry_run,
                          "sources": len(run_info["results"]), "coverage": coverage, "usage": run_info["usage"], "review_queue": sum(item["state"] == "open" for item in state["queue"].values())}))


if __name__ == "__main__":
    main()
