"""Fetch one approved source under the parent process deadline."""

import http.client
import json
import signal
import sys
import time

from workers.approvals import APPROVALS
from workers.discovery import ADAPTERS, extract_listing
from workers.extract import extract
from workers.fetch import _can_fetch, _request, _scope, digest
from workers.registry import https_url, load_registry

DEADLINE_SECONDS = 24
REQUEST_LIMIT = 8
HTML = {"text/html", "application/xhtml+xml"}


class Probe:
    def __init__(self, source, approval):
        self.target = _scope(approval.target, https_url(source.base_url))
        self.terms = _scope(approval.terms, https_url(approval.terms))
        self.robots_urls = {
            url.hostname: https_url(f"https://{url.hostname}/robots.txt")
            for url in (self.target, self.terms)
        }
        self.urls = {self.target, self.terms, *self.robots_urls.values()}
        self.deadline = time.monotonic() + DEADLINE_SECONDS
        self.attempts = 0
        self.next_request = 0
        self.policy = {}
        self.robots_responses = {}
        self.stage = "robots"

    def request(self, url, types, validators=None):
        if url not in self.urls:
            raise ValueError("egress_denied")
        for attempt in range(3):
            delay = max(self.next_request - time.monotonic(), 2 ** attempt if attempt else 0)
            if self.attempts >= REQUEST_LIMIT or time.monotonic() + delay >= self.deadline:
                raise TimeoutError("request_budget")
            time.sleep(delay)
            self.attempts += 1
            self.next_request = time.monotonic() + 1
            try:
                result = _request(url, types, self.deadline, validators)
            except (OSError, http.client.HTTPException):
                if attempt == 2:
                    raise
                continue
            if (result.status not in {500, 502, 503, 504} or result.retry_seconds or attempt == 2):
                return result

    def robots(self, url):
        self.stage = "robots"
        if url.hostname not in self.robots_responses:
            self.robots_responses[url.hostname] = self.request(self.robots_urls[url.hostname], {"text/plain"})
        result = self.robots_responses[url.hostname]
        self.policy[url.hostname] = {"robots_status": result.status}
        if result.status != 200:
            return {"outcome": "manual_review", "reason": "robots_unavailable", "status": result.status,
                    "retry_seconds": result.retry_seconds}
        allowed = _can_fetch(result.body, url)
        self.policy[url.hostname].update(robots_hash=digest(result.body), allowed=allowed)
        if not allowed:
            return {"outcome": "manual_review", "reason": "robots_disallows"}
        return None

    def run(self, approval, checkpoint, report_policy=lambda _policy: None):
        validators = checkpoint.get("validators", {})
        # Both policy endpoints are checked on every due attempt, before catalog access.
        for url in (self.terms, self.target):
            denied = self.robots(url)
            if denied:
                return denied
        self.stage = "terms"
        terms = self.request(self.terms, HTML)
        self.policy["terms"] = {"url": approval.terms, "status": terms.status}
        if terms.status != 200:
            return {"outcome": "manual_review", "reason": "terms_unavailable", "status": terms.status,
                    "retry_seconds": terms.retry_seconds}
        self.policy["terms"]["hash"] = digest(terms.body)
        if self.policy["terms"]["hash"] != approval.terms_hash:
            return {"outcome": "manual_review", "reason": "terms_changed"}
        report_policy(self.policy)
        self.stage = "target"
        page = self.request(self.target, HTML, validators)
        if page.status == 304 and validators:
            return {"outcome": "not_modified", "status": 304}
        if page.status != 200:
            return {"outcome": "source_unavailable", "reason": "target_http", "status": page.status,
                    "retry_seconds": page.retry_seconds}
        page_hash = digest(page.body)
        if page_hash == checkpoint.get("hash"):
            return {"outcome": "hash_unchanged", "status": 200, "hash": page_hash,
                    "etag": page.etag, "modified": page.modified}
        try:
            adapter = extract_listing if approval.adapter in ADAPTERS else extract
            candidates = adapter(approval, page.body)
        except ValueError:
            return {"outcome": "manual_review", "reason": "unrecognized_content", "status": 200}
        return {
            "outcome": "fetched",
            "status": 200,
            "hash": page_hash,
            "etag": page.etag,
            "modified": page.modified,
            "candidates": candidates,
        }


def main():
    signal.alarm(DEADLINE_SECONDS + 1)
    source_id = sys.argv[1]
    source = load_registry()[source_id]
    approval = APPROVALS[source_id]
    if source.permission != "allowed" or source.extraction != "html":
        raise SystemExit(2)
    probe = Probe(source, approval)
    try:
        result = probe.run(approval, json.load(sys.stdin), lambda policy: print(json.dumps(policy), flush=True))
    except (ValueError, OSError, http.client.HTTPException) as exc:
        outcome = "manual_review" if probe.stage in {"robots", "terms"} else "source_unavailable"
        result = {"outcome": outcome, "reason": f"{probe.stage}_{type(exc).__name__}"}
    print(json.dumps(dict(result, attempts=probe.attempts, policy=probe.policy)))


if __name__ == "__main__":
    main()
