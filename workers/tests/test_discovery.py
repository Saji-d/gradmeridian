import unittest
from pathlib import Path
from unittest.mock import patch

from workers.approvals import APPROVALS
from workers.discovery import changes, dates, extract_listing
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

    def test_extracts_explicit_cycles_and_dates_without_inferring_timing(self):
        self.assertEqual(dates("Intake 2028–29. Applications open on 1 October 2027. "
                               "Application deadline: January 13, 2028"),
                         ("2028/2029", "2027-10-01", "2028-01-13"))
        self.assertEqual(dates("Academic year 2028 to 2029. Application deadline: 13 January 2028"),
                         ("2028/2029", None, "2028-01-13"))
        self.assertEqual(dates("Intake 2028-10-01. Start date January 13, 2028"), (None, None, None))
        self.assertEqual(dates("Intake 2028. Intake 2029. Application deadline: 31 February 2028"),
                         (None, None, None))

    def test_cross_listing_deduplication_and_partial_dates(self):
        award, _ = extract_listing(APPROVALS["eacea-catalogue"],
                                   (FIXTURES / "eacea-catalogue.html").read_bytes())
        seen = {}
        self.assertEqual(len(changes([award], [], seen)), 1)
        theme = dict(award, url=award["partner_url"], cycle=None, opens=None, deadline=None)
        self.assertEqual(changes([theme, dict(award, deadline=None)], [], seen), [])
        self.assertEqual(len(seen), 1)
        revised, = changes([dict(award, deadline="2027-03-08")], [], seen)
        self.assertEqual(revised["previous"]["deadline"], "2027-02-26")
        self.assertEqual(changes([dict(award, cycle="2026/2027")], [], seen), [])

    def test_smart_cities_requires_only_its_reviewed_labelled_programmes(self):
        approval = APPROVALS["eea-smart-cities-programmes"]
        page = b"".join(
            f'<h3>{alias} - Programme name</h3><eac-card-cta url="https://{alias}.example/" '
            f'url-text="Discover {alias}">'.encode()
            for alias in approval.theme_aliases
        )
        page += b'<h3>OTHER - Another programme</h3><eac-card-cta url-text="Explore the programme">'
        self.assertEqual(len(extract_listing(approval, page)), 3)
        with self.assertRaises(ValueError):
            extract_listing(approval, page.replace(b"Discover imfse", b"Explore the programme"))

    def test_nuffic_extracts_only_the_explicit_year_from_the_call(self):
        approval = APPROVALS["nuffic-nl-scholarship"]
        page = b"<p>The application period for the 2028-2029 academic year is currently open.</p>"
        item, = extract_listing(approval, page)
        self.assertEqual(item["cycle"], "2028/2029")
        self.assertIsNone(item["deadline"])
        with self.assertRaises(ValueError):
            extract_listing(approval, page + page.replace(b"2028-2029", b"2027-2028"))

    def test_robots_refusal_stops_before_terms_and_listing(self):
        approval = APPROVALS["eacea-catalogue"]
        probe = Probe(load_registry()["eacea-catalogue"], approval)
        with patch.object(probe, "request", side_effect=[
            Response(200, b"User-agent: *\nDisallow:\n"),
            Response(200, b"User-agent: GradMeridian\nDisallow: /scholarships/\n"),
        ]) as request:
            self.assertEqual(probe.run(approval, {})["reason"], "robots_disallows")
        self.assertEqual(request.call_count, 2)
