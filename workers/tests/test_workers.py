import io
import json
import shutil
import socket
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from workers import fetch
from workers.registry import DATA, Source, https_url, load_registry
from workers.validate import validate


class SeedTests(unittest.TestCase):
    def test_checked_in_data(self):
        validate()
        self.assertIn("erasmus-plus", load_registry())

    def test_unknown_program_university(self):
        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp) / "data"
            shutil.copytree(DATA, data)
            path = data / "seeds" / "programs.json"
            records = json.loads(path.read_text())
            records["items"][0]["universitySlug"] = "missing-fixture"
            path.write_text(json.dumps(records))
            with self.assertRaisesRegex(ValueError, "unknown universitySlug"):
                validate(data)


class FetchTests(unittest.TestCase):
    source = Source("fixture", "https://example.org/catalog/", "allowed", "html")
    allowed = (None, b"User-agent: *\nDisallow: /catalog/private\n")

    @patch("workers.fetch._request")
    def test_dry_run_and_manual_source_make_no_requests(self, request):
        self.assertIsNone(fetch.fetch(self.source))
        with self.assertRaisesRegex(ValueError, "reviewed permission"):
            fetch.fetch(Source("fixture", self.source.base_url, "unknown", "manual"), dry_run=False)
        request.assert_not_called()

    def test_invalid_scope(self):
        for target in (
            "http://example.org/catalog/",
            "https://example.org:444/catalog/",
            "https://user@example.org/catalog/",
            "https://example.org/catalog/../private",
            "https://example.org/catalog/%2e%2e/private",
            "https://example.org/catalogue/",
        ):
            with self.subTest(target=target), self.assertRaises(ValueError):
                fetch.fetch(self.source, target)

    @patch("workers.fetch.socket.getaddrinfo")
    def test_rejects_mixed_dns_answers_and_ip_literals(self, resolve):
        resolve.return_value = [
            (socket.AF_INET, socket.SOCK_STREAM, 0, "", ("8.8.8.8", 443)),
            (socket.AF_INET6, socket.SOCK_STREAM, 0, "", ("::1", 443, 0, 0)),
        ]
        with self.assertRaisesRegex(ValueError, "prohibited address"):
            fetch._resolve("example.org")
        with self.assertRaisesRegex(ValueError, "IP literals"):
            fetch._resolve("8.8.8.8")
        resolve.assert_called_once_with("example.org", 443, type=socket.SOCK_STREAM)

    @patch("workers.fetch._request")
    def test_redirect_requires_same_scope_and_robots_permission(self, request):
        for redirect, error in (
            ("https://other.example/catalog/", "outside approved source"),
            ("/catalog/private", "robots.txt disallows"),
        ):
            with self.subTest(redirect=redirect), self.assertRaisesRegex(ValueError, error):
                request.side_effect = [self.allowed, (redirect, None)]
                fetch.fetch(self.source, dry_run=False)

    @patch("workers.fetch._request")
    def test_same_scope_redirect_succeeds_and_redirect_limit(self, request):
        request.side_effect = [self.allowed, ("/catalog/new", None), (None, b"<html>")]
        self.assertEqual(fetch.fetch(self.source, dry_run=False), b"<html>")
        request.side_effect = [self.allowed] + [("/catalog/new", None)] * 4
        with self.assertRaisesRegex(ValueError, "Too many redirects"):
            fetch.fetch(self.source, dry_run=False)

    def test_robots_longest_rule_and_end_anchor(self):
        rules = b"User-agent: *\nDisallow: /catalog/\nAllow: /catalog/*open$\n"
        self.assertTrue(fetch._can_fetch(rules, https_url("https://example.org/catalog/1/open")))
        self.assertFalse(fetch._can_fetch(rules, https_url("https://example.org/catalog/open?q=1")))

    @patch("workers.fetch._PinnedHTTPS")
    @patch("workers.fetch._resolve", return_value="8.8.8.8")
    def test_streaming_byte_cap(self, _resolve, connection):
        from http.client import HTTPResponse
        from time import monotonic

        class FixtureSocket:
            def makefile(self, *_args):
                return io.BytesIO(b"HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n"
                                  + b"x" * (fetch.MAX_BYTES + 1))

        response = HTTPResponse(FixtureSocket())
        response.begin()
        connection.return_value.__enter__.return_value.getresponse.return_value = response
        with self.assertRaisesRegex(ValueError, "byte limit"):
            fetch._request(https_url(self.source.base_url), {"text/html"}, monotonic() + 5)
