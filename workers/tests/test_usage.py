from datetime import UTC, date, datetime
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import Mock, patch

from workers.sync import run
from workers.usage import usage_status


class UsageTests(TestCase):
    def test_thresholds_and_invalid_readings(self):
        today = date(2026, 11, 26)
        self.assertEqual(usage_status("", today), {"state": "unmeasured", "max_probes": 2})
        for raw, expected in (
            ("2026-11-26:49.9", ("normal", 2)), ("2026-11-26:50", ("warning", 2)),
            ("2026-11-26:70", ("restricted", 1)), ("2026-11-26:80", ("paused", 0)),
            ("2026-11-01:40", ("stale", 0)), ("2026-11-27:40", ("stale", 0)),
            ("2026-11-26:NaN", ("invalid", 0)), ("not-a-reading", ("invalid", 0)),
        ):
            result = usage_status(raw, today)
            self.assertEqual((result["state"], result["max_probes"]), expected)

    def test_quota_pause_prevents_probes_and_batches_manual_rows(self):
        state = {"history": [], "sources": {}, "queue": {}}
        save = Mock()
        reading = f"{datetime.now(UTC).date()}:80"
        with patch.dict("os.environ", WORKER_USAGE_SNAPSHOT=reading), patch("workers.sync.probe") as probe:
            report = run(state, SimpleNamespace(source=None, dry_run=False), save)
        self.assertEqual(report["usage"]["state"], "paused")
        self.assertEqual(report["http_attempts_recorded"], 0)
        self.assertIn("quota_guard", {item.get("reason") for item in report["results"]})
        self.assertGreater(len(report["results"]), 10)
        self.assertEqual(save.call_count, 2)
        probe.assert_not_called()
