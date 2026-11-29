"""Render the worker's structured evidence as a private plain-text review."""

import json
import os
from pathlib import Path
from unicodedata import category

from workers.discovery import ADAPTERS
from workers.approvals import APPROVALS
from workers.registry import DATA
from workers.sync import seeds

FOCUS = (
    "eacea-catalogue", "swedish-institute", "kth", "lund-university", "uppsala-university",
    "aalto-university", "university-helsinki", "tampere-university",
    "daad-database", "uni-bonn-scholarships", "maeci", "study-in-italy", "unipd-scholarships",
    "educanada-listing", "dfat", "japan-embassy-dhaka", "study-in-korea", "korean-embassy-notices",
    "csc", "chevening",
)


def main():
    report = json.loads(Path("worker-review.json").read_text(encoding="utf-8"))
    run = report["run"]
    results = {item["source"]: item for item in run["results"]}
    listings = [key for key, approval in APPROVALS.items() if approval.adapter in ADAPTERS]
    events = [event for key in listings for event in results.get(key, {}).get("candidates", [])]
    new = sum(event["event"] == "new_lead" for event in events)
    lines = [f"Scholarship discovery review   {run['started_at']}",
             f"{new} new leads and {len(events) - new} timing changes this run.",
             "Verify provider terms before adding any entry to the catalogue. See the intake publication steps in docs/WORKER_ARCHITECTURE.md.", "", "Source status"]
    for key in dict.fromkeys([*listings, *FOCUS]):
        if key not in results:
            continue
        item = results[key]
        detail = item.get("reason") or item.get("next_check", "")
        if item.get("freshness"):
            detail += f" | {item['freshness']} | last checked {item['last_success'] or 'never'}"
        if "status" in item:
            detail = f"{detail} HTTP {item['status']}".strip()
        lines.append(f"- {key}: {item['outcome']} {detail} ({item['permission']})".replace("  (", " ("))
    lines.extend(["", "Open discovery reviews"])
    backlog = report["review_queue"] + [dict(results[key], state="open", fingerprint="queue full")
                                       for key in listings if results.get(key, {}).get("queue_full")]
    for item in backlog:
        if item["source"] not in listings or item["state"] != "open":
            continue
        for event in item.get("candidates", []):
            lines.extend([
                f"- {event['event']} | {event['name']}",
                f"  {event['scope']}",
                f"  Evidence: {event['provider']} | {event['evidence_url']}",
                f"  Record: {event['url']}",
                f"  Cycle: {event['cycle'] or 'unknown'} | Opens: {event['opens'] or 'unknown'} | Deadline: {event['deadline'] or 'unknown'}",
                f"  Unknown: {', '.join(event['missing'])}",
                f"  Page SHA-256: {item['hash']} | Review ID: {item['fingerprint']}",
            ])
            if event["previous"]:
                before = event["previous"]
                lines.append(f"  Previous cycle: {before['cycle'] or 'unknown'}"
                             f" | Previous opening: {before['opens'] or 'unknown'}"
                             f" | Previous deadline: {before['deadline'] or 'unknown'}")
            if event["catalogue_matches"]:
                lines.append(f"  Catalogue: {', '.join(event['catalogue_matches'])}")
            if event["partner_url"]:
                lines.append(f"  Listed consortium URL: {event['partner_url']}")
            if event["event"] != "new_lead":
                lines.append("  After confirming a new official call, append the reviewed cycle under the stable award slug in data/seeds/intake-preparation.json.")
    lines.extend(["", "2028 recurring award watchlist", "Open the official links for manual review. "
                  "Forecasts and past cycles do not trigger notifications."])
    catalogue = {item["slug"]: item for item in seeds("scholarships")}
    watch = json.loads((DATA / "seeds" / "intake-preparation.json").read_text(encoding="utf-8"))
    for entry in watch:
        award = catalogue[entry["slug"]]
        confirmed = [cycle for cycle in entry["cycles"] if cycle.get("announcement") and cycle.get("intakeYear") == 2028]
        status = "official cycle reviewed" if confirmed else "manual check for 2028"
        lines.append(f"- {entry['slug']} | {status} | {award['officialUrl']}")
        for cycle in confirmed:
            lines.append(f"  {cycle['intake']} | {cycle['reviewedOn']} | {cycle['source']}")
    # Plain text only, with control and bidi formatting characters removed.
    Path("scholarship-discovery.txt").write_text(
        "\n".join("".join(c for c in line if category(c) not in {"Cc", "Cf"}) for line in lines) + "\n",
        encoding="utf-8",
    )
    if path := os.environ.get("GITHUB_STEP_SUMMARY"):
        good = {"fetched", "not_modified", "hash_unchanged", "deferred"}
        failed = sum(results.get(key, {}).get("health") not in {"healthy", "unchecked", None}
                     or results.get(key, {}).get("outcome") not in good for key in listings)
        overdue = sum(results.get(key, {}).get("freshness") == "overdue" for key in listings)
        with open(path, "a", encoding="utf-8") as summary:
            if failed:
                summary.write("> One or more approved listings need attention. Check source status in the artifact.\n\n")
            summary.write(f"## Scholarship discovery\n\n{new} new leads, {len(events) - new} timing changes, "
                          f"{failed} approved listings requiring source review, {overdue} overdue for a successful check. "
                          "See the review artifact.\n")


if __name__ == "__main__":
    main()
