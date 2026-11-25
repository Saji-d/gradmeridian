"""Evaluate a dated operator reading of the most-used free-tier allowance."""

import json
import os
from datetime import datetime, UTC
from decimal import Decimal, InvalidOperation


def usage_status(snapshot, today):
    if not snapshot:
        return {"state": "unmeasured", "max_probes": 2}
    try:
        date_string, percent_string = snapshot.split(":", 1)
        checked = datetime.strptime(date_string, "%Y-%m-%d").date()
        percent = Decimal(percent_string)
        if not percent.is_finite() or percent < 0 or percent > 1000:
            raise ValueError("invalid usage")
    except (ValueError, InvalidOperation):
        return {"state": "invalid", "max_probes": 0}
    result = {"measured_on": checked.isoformat(), "used_percent": float(percent)}
    if not 0 <= (today - checked).days <= 14:
        return dict(result, state="stale", max_probes=0)
    if percent >= 80:
        return dict(result, state="paused", max_probes=0)
    if percent >= 70:
        return dict(result, state="restricted", max_probes=1)
    return dict(result, state="warning" if percent >= 50 else "normal", max_probes=2)


if __name__ == "__main__":
    print(json.dumps(usage_status(os.environ.get("WORKER_USAGE_SNAPSHOT"), datetime.now(UTC).date())))
