"""List IELTS records due for publisher review without fetching publisher material."""

import argparse
import json
from datetime import date

from workers.registry import DATA


def due_records(today, max_age=90, data=DATA):
    for group in ("ielts-resources", "ielts-mock-tests"):
        catalog = json.loads((data / "seeds" / f"{group}.json").read_text(encoding="utf-8"))
        checked = date.fromisoformat(catalog["verifiedOn"])
        if checked > today or (today - checked).days >= max_age:
            for item in catalog["items"]:
                yield {"group": group, "id": item["id"], "url": item["url"],
                       "verified_on": checked.isoformat(), "state": "manual_review"}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--as-of", type=date.fromisoformat, default=date.today())
    args = parser.parse_args()
    print(json.dumps(list(due_records(args.as_of)), indent=2))
