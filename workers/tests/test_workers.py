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

    def test_invalid_dst_closing_times_are_rejected(self):
        for date, clock in (("2026-03-29", "01:30"), ("2026-10-25", "01:30")):
            with self.subTest(date=date), tempfile.TemporaryDirectory() as tmp:
                data = Path(tmp) / "data"
                shutil.copytree(DATA, data)
                path = data / "seeds" / "scholarships.json"
                records = json.loads(path.read_text())
                record = next(item for item in records["items"] if item["cycle"] is not None)
                record["cycle"].update({
                    "opens": None,
                    "closes": date,
                    "closesTime": clock,
                    "timeZone": "Europe/London",
                })
                path.write_text(json.dumps(records))
                with self.assertRaisesRegex(ValueError, "ambiguous or nonexistent"):
                    validate(data)


class FetchTests(unittest.TestCase):
    source = Source("fixture", "https://example.org/catalog/", "allowed", "html")
    allowed = (None, b"User-agent: *\nDisallow: /catalog/private\n")

    def test_plan_is_offline(self):
        with patch("workers.fetch._request") as request:
            self.assertEqual(fetch.plan(self.source).geturl(), self.source.base_url)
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
                fetch._scope(target, https_url(self.source.base_url))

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

    @patch("workers.fetch.socket.getaddrinfo")
    def test_special_purpose_dns_answers_are_denied(self, resolve):
        for address in ("192.88.99.1", "2001::1", "64:ff9b:1::1", "3fff::1"):
            resolve.return_value = [(None, None, 0, "", (address, 443))]
            with self.subTest(address=address), self.assertRaises(ValueError):
                fetch._resolve("example.org")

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
        connection.return_value.getresponse.return_value = response
        with self.assertRaisesRegex(ValueError, "byte limit"):
            fetch._request(https_url(self.source.base_url), {"text/html"}, monotonic() + 5)
