"""Offline structural checks for checked-in seeds and their references."""

import json
import re
from datetime import date, datetime, time, timezone
from zoneinfo import ZoneInfo

from workers.registry import DATA, https_url, load_registry


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _evidence(records):
    _require(isinstance(records, list) and records, "Missing evidence")
    for record in records:
        https_url(record["url"])
        _require(isinstance(record["covers"], str) and record["covers"].strip(),
                 "Missing evidence description")


def validate(data=DATA):
    load_registry(data / "sources" / "sources.json")
    catalog = {}
    keys = {
        "countries": ("code", "name", "slug", "sources"),
        "universities": ("slug", "name", "countryCode", "sources"),
        "programs": ("slug", "name", "universitySlug", "sources", "url"),
        "scholarships": ("slug", "name", "countryCode", "officialUrl", "status", "sources"),
        "ielts-resources": ("id", "name", "url", "provider", "module", "access"),
        "ielts-mock-tests": ("id", "name", "url", "provider", "modules", "access"),
    }
    for name, required in keys.items():
        records = json.loads((data / "seeds" / (name + ".json")).read_text(encoding="utf-8"))
        date.fromisoformat(records["verifiedOn"])
        identifiers = set()
        for record in records["items"]:
            for field in required:
                _require(record.get(field), f"{name}: missing {field}")
            identifier = record[required[0]]
            _require(isinstance(identifier, str) and identifier not in identifiers,
                     f"{name}: invalid or duplicate identifier {identifier!r}")
            identifiers.add(identifier)
            for field, value in record.items():
                if (field == "url" or field.endswith("Url")) and value is not None:
                    https_url(value)
            if "sources" in required:
                _evidence(record["sources"])
            if name in {"universities", "programs"}:
                date.fromisoformat(record["verifiedOn"])
            if name == "universities":
                for ranking in record["rankings"]:
                    date.fromisoformat(ranking["verifiedOn"])
                    https_url(ranking["url"])
                    https_url(ranking["licenseUrl"])
                    _require(ranking["license"] == "link-only" and ranking["rank"] is None, f"{identifier}: invalid ranking licence")
            if name == "scholarships":
                date.fromisoformat(record["verifiedOn"])
                coverage = record.get("tuitionCoveragePct")
                _require(coverage is None or type(coverage) in (int, float) and 0 <= coverage <= 100,
                         f"{identifier}: invalid tuition coverage")
            if name == "scholarships" and record.get("cycle") is not None:
                cycle = record["cycle"]
                _require(isinstance(cycle["label"], str) and cycle["label"].strip(),
                         f"{identifier}: missing cycle label")
                opens, closes = (date.fromisoformat(cycle[key]) if cycle[key] else None
                                 for key in ("opens", "closes"))
                _require(not (opens and closes) or opens <= closes, f"{identifier}: invalid cycle dates")
                zone, clock = cycle.get("timeZone"), cycle.get("closesTime")
                zone_info = ZoneInfo(zone) if zone is not None else None
                if clock is not None:
                    _require(re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", clock),
                             f"{identifier}: closing time must use HH:MM")
                    _require(closes and zone_info, f"{identifier}: closing time needs a date and zone")
                    wall_time = datetime.combine(closes, time.fromisoformat(clock))
                    instants = {
                        aware.astimezone(timezone.utc)
                        for fold in (0, 1)
                        if (aware := wall_time.replace(tzinfo=zone_info, fold=fold))
                        .astimezone(timezone.utc).astimezone(zone_info).replace(tzinfo=None) == wall_time
                    }
                    _require(len(instants) == 1, f"{identifier}: closing time is ambiguous or nonexistent in its zone")
            if name.startswith("ielts-"):
                _require(record["access"] in {"free", "free_registration", "freemium"},
                         f"{identifier}: unknown access classification")
        catalog[name] = (records["items"], identifiers)
    for name, field, destination in (
        ("universities", "countryCode", "countries"),
        ("programs", "universitySlug", "universities"),
    ):
        for record in catalog[name][0]:
            _require(record[field] in catalog[destination][1], f"{name}: unknown {field} {record[field]}")
    for record in catalog["universities"][0]:
        _require(set(record["scholarshipSlugs"]) <= catalog["scholarships"][1],
                 f"{record['slug']}: unknown scholarship slug")
    format_data = json.loads((data / "seeds" / "ielts-format.json").read_text(encoding="utf-8"))
    date.fromisoformat(format_data["verifiedOn"])
    _evidence(format_data["sources"])
    modules = [item["module"] for item in format_data["modules"]]
    _require(sorted(modules) == ["listening", "reading", "speaking", "writing"],
             "Unexpected IELTS format module list")
