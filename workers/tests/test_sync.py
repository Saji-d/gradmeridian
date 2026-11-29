import json
import subprocess
import sys
import tempfile
import unittest
from datetime import UTC, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from workers.approvals import APPROVALS, Approval
from workers.extract import deduplicate, extract
from workers.fetch import Response, digest
from workers.probe import Probe
from workers.registry import Source, https_url, load_registry
from workers.sync import discover, probe, run

HTML = (Path(__file__).parent / "fixtures" / "erasmus-mundus.html").read_bytes()
ROBOTS = b"User-agent: *\nDisallow: /private\n"
TERMS = b"<html>fixture terms</html>"
APPROVAL = Approval("https://example.org/catalog/scholarship",
                    "https://policy.example.org/terms", digest(TERMS), "erasmus-mundus")
SOURCE = Source("fixture", "https://example.org/catalog/", "allowed", "html")


class ProbeTests(unittest.TestCase):
    def test_terms_change_denies_target(self):
        instance = Probe(SOURCE, APPROVAL)
        with patch.object(instance, "request", side_effect=[
            Response(200, ROBOTS), Response(200, ROBOTS), Response(200, b"<html>updated</html>"),
        ]) as request:
            self.assertEqual(instance.run(APPROVAL, {})["reason"], "terms_changed")
        self.assertEqual(request.call_count, 3)

    def test_robots_disallow_and_redirect_stop_before_target(self):
        for response, reason in (
            (Response(200, b"User-agent: *\nDisallow: /"), "robots_disallows"),
            (Response(302), "robots_unavailable"),
        ):
            instance = Probe(SOURCE, APPROVAL)
            with patch.object(instance, "request", side_effect=[Response(200, ROBOTS), response]) as request:
                self.assertEqual(instance.run(APPROVAL, {})["reason"], reason)
            self.assertEqual(request.call_count, 2)

    def test_exact_egress_scope(self):
        instance = Probe(SOURCE, APPROVAL)
        with patch("workers.probe._request") as request:
            for url in ("https://example.org/catalog/other", APPROVAL.target + "?q=extra",
                        "https://others.example.org/catalog/scholarship"):
                with self.assertRaisesRegex(ValueError, "egress_denied"):
                    instance.request(https_url(url), {"text/html"})
            request.assert_not_called()

    def test_conditional_and_hash_fallback(self):
        for response, expected in ((Response(304), "not_modified"),
                                   (Response(200, HTML), "hash_unchanged")):
            instance = Probe(SOURCE, APPROVAL)
            validators = {"If-None-Match": '"record"', "If-Modified-Since": "Fri, 13 Nov 2026 00:00:00 GMT"}
            with patch.object(instance, "request", side_effect=[
                Response(200, ROBOTS), Response(200, ROBOTS), Response(200, TERMS), response,
            ]) as request:
                result = instance.run(APPROVAL, {"hash": digest(HTML), "validators": validators})
            self.assertEqual(result["outcome"], expected)
            self.assertEqual(request.call_args.args[-1], validators)

    def test_link_adapter_returns_health_and_hash_without_scholarship_extraction(self):
        approval = Approval(APPROVAL.target, APPROVAL.terms, APPROVAL.terms_hash, "link")
        instance = Probe(SOURCE, approval)
        with patch.object(instance, "request", side_effect=[
            Response(200, ROBOTS), Response(200, ROBOTS), Response(200, TERMS),
            Response(200, b"<html>reviewed link</html>"),
        ]):
            result = instance.run(approval, {"hash": digest(HTML)})
        self.assertEqual(result["outcome"], "fetched")
        self.assertEqual(result["candidates"], [])
        self.assertNotEqual(result["hash"], digest(HTML))

    def test_retries_back_off_and_retry_after_is_not_retried(self):
        instance = Probe(SOURCE, APPROVAL)
        with patch("workers.probe.time.sleep") as pause, patch("workers.probe._request", side_effect=[
            Response(503), Response(503), Response(503, retry_seconds=3600),
        ]):
            response = instance.request(instance.target, {"text/html"})
        self.assertEqual(response.retry_seconds, 3600)
        self.assertEqual([call.args[0] for call in pause.call_args_list], [0, 2, 4])

    def test_supervisor_kills_a_stuck_probe(self):
        original_run = subprocess.run
        with patch("workers.sync.subprocess.run", side_effect=lambda _cmd, **kwargs:
                   original_run([sys.executable, "-c", "import time; time.sleep(30)"], **kwargs)):
            self.assertEqual(probe("fixture", {}, 0.2)["reason"], "process_deadline")


class ReviewTests(unittest.TestCase):
    def test_normalizes_known_heading_and_keeps_cycles_distinct(self):
        item = extract(APPROVAL, HTML)[0]
        self.assertIsNone(item["cycle"])
        self.assertEqual(item["scope"], "programme existence")
        self.assertEqual(len(deduplicate([item, item, dict(item, cycle="2027")], [])), 2)
        with self.assertRaises(ValueError):
            extract(APPROVAL, b"<h1>Unrecognized</h1>")

    def test_unapproved_registry_and_link_workers_are_manual(self):
        self.assertTrue(any(key.startswith("ielts-") for key, *_ in discover(load_registry())))
        self.assertTrue(any(key.startswith("programs:") for key, *_ in discover(load_registry())))
        with patch("workers.sync.probe") as call:
            state = {"history": [], "sources": {}, "queue": {}}
            args = SimpleNamespace(source="chevening", dry_run=True)
            result = run(state, args, lambda: None)
            self.assertEqual(result["results"][0]["outcome"], "manual_review")
            call.assert_not_called()

    def test_checkpoints_deduplication_and_failure_keep_last_success(self):
        approval = APPROVALS["erasmus-plus"]
        item = extract(approval, HTML)[0]
        fetched = {"outcome": "fetched", "status": 200, "hash": digest(HTML), "etag": '"check"',
                   "modified": None, "candidates": [item]}
        state = {"history": [], "sources": {}, "queue": {}}
        args = SimpleNamespace(source="erasmus-plus", dry_run=False)
        with patch("workers.sync.probe", return_value=fetched.copy()) as call:
            first = run(state, args, lambda: None)
            self.assertEqual(first["status"], "review_required")
            self.assertEqual(len(state["queue"]), 1)
            second = run(state, args, lambda: None)
            self.assertEqual(second["results"][0]["outcome"], "deferred")
            call.assert_called_once()
        checkpoint = state["sources"]["erasmus-plus"]
        checkpoint["next_check"] = (datetime.now(UTC) - timedelta(days=1)).isoformat()
        success = checkpoint["last_success"]
        with patch("workers.sync.probe", return_value={
            "outcome": "source_unavailable", "status": 429, "retry_seconds": 864000,
        }) as call:
            run(state, args, lambda: None)
            self.assertEqual(call.call_args.args[1]["validators"], {"If-None-Match": '"check"'})
        self.assertEqual(checkpoint["last_success"], success)
        self.assertEqual(checkpoint["response"]["hash"], digest(HTML))
        self.assertEqual(checkpoint["health"], "source_unavailable")
        self.assertGreater(datetime.fromisoformat(checkpoint["next_check"]),
                           datetime.now(UTC) + timedelta(days=9))

    def test_terms_throttle_defers_other_sources_with_the_same_policy(self):
        registry = load_registry()
        shared = ("eea-ai-programmes", "eacea-catalogue", "educanada-listing")
        targets = [(key, registry[key], APPROVALS[key].target, True) for key in shared]
        terms = APPROVALS[shared[0]].terms
        denied = {"outcome": "manual_review", "reason": "terms_unavailable", "status": 429,
                  "retry_seconds": 604800, "policy": {"terms": {"url": terms, "status": 429}}}
        state = {"history": [], "sources": {}, "queue": {}}
        args = SimpleNamespace(source=None, dry_run=False)
        with patch("workers.sync.discover", return_value=targets), patch("workers.sync.time.sleep"), \
                patch("workers.sync.probe", side_effect=[denied, {"outcome": "not_modified"}]) as probe:
            output = run(state, args, lambda: None)
        self.assertEqual([call.args[0] for call in probe.call_args_list], [shared[0], shared[2]])
        self.assertEqual(output["results"][1]["reason"], "shared_terms_cooldown")
        self.assertEqual(state["terms_cooldowns"][terms], output["results"][1]["next_check"])

    def test_dry_run_writes_report_only(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory)
            report, state = path / "report.json", path / "state"
            subprocess.run([sys.executable, "-m", "workers.sync", "--source", "chevening", "--dry-run",
                            "--report", str(report), "--state-dir", str(state)],
                           check=True, capture_output=True)
            self.assertEqual(json.loads(report.read_text())["run"]["status"], "completed")
            checkpoint = state / "checkpoint.json"
            self.assertFalse(checkpoint.exists())
            subprocess.run([sys.executable, "-m", "workers.sync", "--source", "chevening",
                            "--state-dir", str(state), "--report", str(report)],
                           check=True, capture_output=True)
            self.assertEqual(json.loads(report.read_text())["review_queue"], [])
            checkpoint.write_text(json.dumps({"queue": {"test-review": {"state": "open"}}}))
            fingerprint = "test-review"
            subprocess.run([sys.executable, "-m", "workers.sync", "--resolve", fingerprint,
                            "--state-dir", str(state)], check=True, capture_output=True)
            self.assertEqual(json.loads(checkpoint.read_text())["queue"][fingerprint]["state"], "reviewed")

