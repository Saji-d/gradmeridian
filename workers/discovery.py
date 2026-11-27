"""Extract review leads from approved public scholarship listings."""

import re
from datetime import date
from html.parser import HTMLParser
from urllib.parse import urljoin

from workers.extract import identity, normalize
from workers.registry import https_url

ADAPTERS = {"eacea-catalogue", "educanada-listing"}
PROJECT = re.compile(r"https://erasmus-plus\.ec\.europa\.eu/projects/search/details/[0-9]{9}")
MAX_IDENTITIES = 2000


class Listing(HTMLParser):
    """Collect links and visible text within source-specific listing rows."""

    def __init__(self, adapter):
        super().__init__()
        self.adapter = adapter
        self.rows = []
        self.stack = []
        self.row = None
        self.link = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = (attrs.get("class") or "").split()
        is_row = (tag == "article" and "ecl-card" in classes if self.adapter == "eacea-catalogue"
                  else tag == "section" and "col-md-4" in classes)
        if is_row and self.row is None:
            self.stack = [tag]
            self.row = {"text": [], "links": []}
        elif self.row is not None and tag in {"article", "section"}:
            self.stack.append(tag)
        if self.row is not None and tag == "a":
            self.link = (attrs.get("href") or "", "data-ecl-title-link" in attrs, [])
            self.row["links"].append(self.link)

    def handle_endtag(self, tag):
        if tag == "a":
            self.link = None
        if self.stack and tag == self.stack[-1]:
            self.stack.pop()
            if not self.stack:
                self.rows.append(self.row)
                self.row = self.link = None

    def handle_data(self, data):
        if self.row is not None and not self.cdata_elem:
            self.row["text"].append(data)
            if self.link:
                self.link[2].append(data)


def key_url(value):
    try:
        url = https_url(value)
    except ValueError:
        return ""
    host = url.hostname.removeprefix("www.")
    return host + url.path.rstrip("/") + ("?" + url.query if url.query else "")


def dates(text):
    # Explicit labels only. Catalogue project dates are not application dates.
    cycles = set(re.findall(r"\b(?:application cycle|academic year|intake)\s*:?\s*"
                           r"(20[0-9]{2}(?:\s*[-–/]\s*20[0-9]{2})?)\b", text, re.I))
    cycles = {re.sub(r"\s*[-–/]\s*", "/", cycle) for cycle in cycles}
    cycle = next(iter(cycles)) if len(cycles) == 1 else None
    opens = labeled_date(text, "applications open|application opening date")
    deadline = labeled_date(text, "application deadline|applications close")
    return cycle, opens, deadline


def labeled_date(text, labels):
    candidates = set(re.findall(rf"\b(?:{labels})\s*:?\s*(20[0-9]{{2}}-[0-9]{{2}}-[0-9]{{2}})\b",
                               text, re.I))
    if len(candidates) != 1:
        return None
    try:
        return date.fromisoformat(candidates.pop()).isoformat()
    except ValueError:
        return None


def extract_listing(approval, body):
    listing = Listing(approval.adapter)
    listing.feed(body.decode("utf-8"))
    listing.close()
    candidates = []
    recognized = 0
    for row in listing.rows:
        text = normalize(" ".join(row["text"]))
        if approval.adapter == "eacea-catalogue":
            projects = {url for url, _, _ in row["links"] if PROJECT.fullmatch(url)}
            titles = [(url, normalize(" ".join(name))) for url, title, name in row["links"] if title]
            if len(projects) != 1 or len(titles) != 1:
                continue
            recognized += 1
            url = projects.pop()
            partner, name = titles[0]
            partner = partner if key_url(partner) and len(partner) <= 300 else None
            acronym = re.search(r"\b([A-Z0-9]{4,16})\s+- Project overview\b", text)
            alias = acronym[1] if acronym else None
            provider = "European Education and Culture Executive Agency (EACEA)"
            scope = "Erasmus Mundus programme listing. Confirm scholarship availability with the consortium."
        else:
            links = [(urljoin(approval.target, url), normalize(" ".join(name)))
                     for url, _, name in row["links"]
                     if re.fullmatch(r"/scholarships-bourses/(?:non_can/|can/institutions/)"
                                     r"[a-zA-Z0-9_/-]+\.aspx\?lang=eng", url)]
            if len(links) != 1:
                continue
            recognized += 1
            if re.search(r"\b(?:short[- ]term|exchange program|OAS member states)\b", text, re.I):
                continue
            url, name = links[0]
            partner = alias = None
            provider = "Global Affairs Canada (EduCanada)"
            scope = "Award listing. Confirm degree level and country eligibility."
        if not 4 <= len(name) <= 250 or len(url) > 300:
            continue
        cycle, opens, deadline = dates(text)
        missing = ["funding coverage", "Bangladesh eligibility", "application status"]
        missing += [field for field, value in (("application cycle", cycle), ("opening date", opens), ("deadline", deadline)) if value is None]
        candidates.append({"url": url, "partner_url": partner, "name": name, "alias": alias,
                           "provider": provider, "scope": scope, "cycle": cycle,
                           "opens": opens, "deadline": deadline, "missing": missing, "verification": "needs_verification",
                           "evidence_url": approval.target})
    if not recognized or recognized > 100:
        raise ValueError("unrecognized listing")
    return candidates


def award_name(name):
    return re.sub(r"\s+20[0-9]{2}(?:\s+20[0-9]{2}|\s+[0-9]{2})?$", "", identity(name))


def matches(candidate, reviewed):
    url = key_url(candidate["url"])
    partner = key_url(candidate["partner_url"] or "")
    name = award_name(candidate["name"])
    alias = identity(candidate["alias"] or "")
    for award in reviewed:
        official = key_url(award.get("officialUrl", ""))
        known = award_name(award["name"])
        if ((official and (official == url or (partner and (official == partner or official.startswith(partner + "/")))))
                or name == known
                or (alias and alias in known.split())):
            yield award


def changes(candidates, reviewed, seen):
    events = []
    for item in candidates:
        key = key_url(item["url"])
        if not key:
            continue
        record = seen.get(key, {})
        previous = record.get("latest")
        history = record.get("cycles", {}).copy()
        catalogue = list(matches(item, reviewed))
        current = {field: item[field] for field in ("cycle", "opens", "deadline")}
        if key not in seen and len(seen) >= MAX_IDENTITIES:
            raise ValueError("discovery checkpoint capacity reached")
        if item["cycle"]:
            recorded = history.get(item["cycle"], {})
            history[item["cycle"]] = {field: value if value is not None else recorded.get(field)
                                      for field, value in current.items()}
        seen[key] = {"latest": current, "cycles": dict(sorted(history.items())[-12:])}
        if previous is None:
            event = "new_lead"
            if catalogue:
                previous = None
                for award in catalogue:
                    published = award.get("cycle") or {}
                    known, _, _ = dates("intake " + (published.get("academicYear") or published.get("label") or ""))
                    if item["cycle"] and known:
                        previous = {"cycle": known, "opens": published.get("opens"),
                                    "deadline": published.get("closes")}
                        break
                if previous is None:
                    continue
        if previous is not None:
            if previous == current:
                continue
            if previous["cycle"] != current["cycle"]:
                event = "cycle_changed"
            elif previous["deadline"] != current["deadline"]:
                event = "deadline_changed"
            else:
                event = "opening_changed"
        events.append(dict(item, event=event, previous=previous,
                           catalogue_matches=[award["slug"] for award in catalogue]))
    return events
