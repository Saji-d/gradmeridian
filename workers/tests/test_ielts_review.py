from datetime import date
from unittest import TestCase

from workers.ielts_review import due_records


class IeltsReviewTests(TestCase):
    def test_old_and_future_verification_dates_are_queued(self):
        self.assertEqual(list(due_records(date(2026, 11, 26))), [])
        for today in (date(2026, 11, 1), date(2027, 3, 1)):
            rows = list(due_records(today))
            self.assertTrue(rows)
            self.assertTrue(all(row["state"] == "manual_review" for row in rows))
            self.assertEqual(len(rows), len({(row["group"], row["id"]) for row in rows}))
