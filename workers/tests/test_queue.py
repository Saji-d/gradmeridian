import unittest

from workers.sync import QUEUE_LIMIT, add_review


class QueueTests(unittest.TestCase):
    def test_real_findings_replace_unapproved_inventory_when_full(self):
        state = {"queue": {}}
        for index in range(QUEUE_LIMIT):
            self.assertTrue(add_review(state, {"source": str(index), "reason": "no_exact_approval"}))
        self.assertFalse(add_review(state, {"source": "extra", "reason": "no_exact_approval"}))
        self.assertTrue(add_review(state, {"source": "changed", "reason": "content_changed"}))
        self.assertEqual(len(state["queue"]), QUEUE_LIMIT)
        self.assertIn("changed", {item["source"] for item in state["queue"].values()})


if __name__ == "__main__":
    unittest.main()
