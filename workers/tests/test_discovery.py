import unittest
from pathlib import Path
from unittest.mock import patch

from workers.approvals import APPROVALS
from workers.discovery import changes, extract_listing
from workers.fetch import Response
from workers.probe import Probe
from workers.registry import load_registry

FIXTURES = Path(__file__).parent / "fixtures"


class DiscoveryTests(unittest.TestCase):
    def test_themes_require_one_labelled_https_link_per_programme(self):
        approval = APPROVALS["eea-ai-programmes"]
        page = (b'<h3>ABC - Applied Computing</h3>'
                b'<eac-card-cta url="https://abc.example/" url-text="Discover ABC">')
        lead, = extract_listing(approval, page)
        self.assertEqual(lead["url"], "https://abc.example/")
        self.assertEqual(lead["evidence_url"], approval.target)
        self.assertEqual(lead["verification"], "needs_verification")
        self.assertIsNone(lead["deadline"])
        for invalid in (page.replace(b"https:", b"http:"), page + page,
                        page + b"<h3>DEF - Another Programme</h3>"):
            with self.subTest(page=invalid), self.assertRaises(ValueError):
                extract_listing(approval, invalid)

    def test_extracts_only_qualified_listing_rows(self):
        approval = APPROVALS["eacea-catalogue"]
        first, second = extract_listing(approval, (FIXTURES / "eacea-catalogue.html").read_bytes())
        self.assertEqual(first["evidence_url"], approval.target)
        self.assertEqual(first["alias"], "JMXE")
        self.assertEqual(first["deadline"], "2027-02-26")
        self.assertEqual(first["cycle"], "2027/2028")
        self.assertIsNone(second["partner_url"])
        self.assertIsNone(second["deadline"])
        self.assertIsNone(second["cycle"])
        canada, = extract_listing(APPROVALS["educanada-listing"],
                                  (FIXTURES / "educanada-listing.html").read_bytes())
        self.assertEqual(canada["name"], "Example Graduate Scholarships")
        self.assertEqual(canada["deadline"], "2027-03-04")
        with self.assertRaises(ValueError):
            extract_listing(approval, b"<h1>Service unavailable</h1>")

    def test_deduplicates_catalogue_and_prior_leads_and_reports_date_changes(self):
        first, second = extract_listing(APPROVALS["eacea-catalogue"],
                                       (FIXTURES / "eacea-catalogue.html").read_bytes())
        reviewed = [{"name": "JMXE programme scholarship", "officialUrl": "https://www.master.example/apply/",
                     "slug": "jmxe", "cycle": {"academicYear": "2027/2028", "closes": "2027-02-26"}}]
        seen = {}
        new, = changes([first, second, second], reviewed, seen)
        self.assertEqual(new["name"], second["name"])
        self.assertEqual(new["event"], "new_lead")
        self.assertEqual(changes([first, second], reviewed, seen), [])
        extension, = changes([dict(first, deadline="2027-03-11")], reviewed, seen)
        self.assertEqual(extension["event"], "deadline_changed")
        self.assertEqual(extension["catalogue_matches"], ["jmxe"])
        self.assertEqual(extension["previous"]["deadline"], "2027-02-26")
        new_cycle, = changes([dict(first, cycle="2028/2029", deadline=None)], reviewed, seen)
        self.assertEqual(new_cycle["event"], "cycle_changed")
        self.assertIsNone(new_cycle["deadline"])
        cycles = next(record["cycles"] for record in seen.values() if record["cycles"])
        self.assertEqual(cycles["2027/2028"]["deadline"], "2027-03-11")
        self.assertIsNone(cycles["2028/2029"]["deadline"])
        self.assertEqual(changes([], reviewed, seen), [])
        self.assertEqual(cycles["2027/2028"]["deadline"], "2027-03-11")

    def test_robots_refusal_stops_before_terms_and_listing(self):
        approval = APPROVALS["eacea-catalogue"]
        probe = Probe(load_registry()["eacea-catalogue"], approval)
        with patch.object(probe, "request", side_effect=[
            Response(200, b"User-agent: *\nDisallow:\n"),
            Response(200, b"User-agent: GradMeridian\nDisallow: /scholarships/\n"),
        ]) as request:
            self.assertEqual(probe.run(approval, {})["reason"], "robots_disallows")
        self.assertEqual(request.call_count, 2)
