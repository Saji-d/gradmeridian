"""Read the checked-in source registry without making network requests."""

import json
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

DATA = Path(__file__).resolve().parents[1] / "data"


def https_url(value):
    if not isinstance(value, str) or any(ord(char) <= 32 or ord(char) == 127 for char in value):
        raise ValueError("Invalid URL")
    url = urlsplit(value)
    if (url.scheme != "https" or not url.hostname or url.username is not None
            or url.password is not None or url.port not in (None, 443)
            or "\\" in value or url.fragment):
        raise ValueError("Expected an HTTPS URL on port 443 without credentials or fragments")
    return url


@dataclass(frozen=True)
class Source:
    id: str
    base_url: str
    permission: str
    extraction: str
    refresh_days: int = 30


def load_registry(path=DATA / "sources" / "sources.json"):
    records = json.loads(path.read_text(encoding="utf-8"))["items"]
    sources = {}
    for record in records:
        for field in ("id", "name", "owner", "type", "trust", "accessRestrictions", "extraction"):
            if not isinstance(record[field], str) or not record[field].strip():
                raise ValueError(f"Missing registry field: {field}")
        source = Source(record["id"], record["baseUrl"], record["crawlPermission"],
                        record["extraction"], record["refreshDays"])
        https_url(source.base_url)
        if (source.id in sources or source.permission not in {"allowed", "unknown", "restricted"}
                or type(record["refreshDays"]) is not int or record["refreshDays"] <= 0):
            raise ValueError(f"Invalid registry entry: {source.id}")
        sources[source.id] = source
    return sources
