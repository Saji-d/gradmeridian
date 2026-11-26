"""Assembles reviewed per-country research files into data/seeds/family.json.

Usage: python3 scripts/build-family.py <folder of CC.json files>
"""
import json
import pathlib
import sys

folder = pathlib.Path(sys.argv[1])
items = [json.loads(path.read_text()) for path in sorted(folder.glob("??.json"))]
verified = min(item["reviewedOn"] for item in items)
target = pathlib.Path(__file__).resolve().parent.parent / "data" / "seeds" / "family.json"
target.write_text(json.dumps({"verifiedOn": verified, "items": items}, ensure_ascii=False, indent=1) + "\n")
print(f"{len(items)} destinations written, checked {verified}")
