"""Conservative source-specific extraction and catalog identity matching."""

import re
import unicodedata
from html.parser import HTMLParser


class Heading(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.headings = []

    def handle_starttag(self, tag, attrs):
        if tag == "h1":
            self.active = True
            self.headings.append("")

    def handle_endtag(self, tag):
        if tag == "h1":
            self.active = False

    def handle_data(self, data):
        if self.active:
            self.headings[-1] += data


def normalize(text):
    return " ".join(unicodedata.normalize("NFKC", text).split())


def identity(text):
    return " ".join(re.findall(r"\w+", normalize(text).casefold()))


def extract(approval, body):
    if approval.adapter == "link":
        return []
    if approval.adapter != "erasmus-mundus":
        raise ValueError("unsupported adapter")
    parser = Heading()
    parser.feed(body.decode("utf-8"))
    parser.close()
    headings = [normalize(value) for value in parser.headings]
    title = "Erasmus Mundus Joint Masters"
    if sum(identity(value) == identity(title + " (students)") for value in headings) != 1:
        raise ValueError("expected programme heading missing or ambiguous")
    # This overview is not an intake call and does not establish cycle-specific facts.
    return [{"name": title, "provider": "European Commission", "url": approval.target,
             "cycle": None, "verification": "officially_sourced",
             "scope": "programme existence", "missing": ["intake-specific terms and dates"]}]


def deduplicate(candidates, reviewed):
    by_url = {}
    for item in reviewed:
        by_url.setdefault(item.get("officialUrl", "").rstrip("/"), []).append(item)
    unique = {}
    for candidate in candidates:
        cycle = candidate["cycle"]
        key = (identity(candidate["provider"]), candidate["url"].rstrip("/"),
               identity(candidate["name"]), cycle)
        if key in unique:
            continue
        matches = by_url.get(key[1], [])
        item = dict(candidate, possible_matches=[record["slug"] for record in matches])
        if len(matches) > 1:
            item["verification"] = "conflicting_information"
        unique[key] = item
    return list(unique.values())
