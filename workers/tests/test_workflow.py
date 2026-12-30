from pathlib import Path
import unittest


class WorkerWorkflowTests(unittest.TestCase):
    def test_trial_schedule_and_job_guard(self):
        workflow_path = Path(__file__).resolve().parents[2] / ".github/workflows/worker-sync.yml"
        workflow = workflow_path.read_text(encoding="utf-8")
        self.assertRegex(
            workflow,
            r"(?m)^on:\n  schedule:\n(?:    # [^\n]+\n)*"
            r"    - cron: '57 10 \* \* 1,3,5'\n  workflow_dispatch:$",
        )
        self.assertIn(
            "jobs:\n"
            "  review:\n"
            "    if: github.repository == 'Saji-d/gradmeridian' && "
            "github.ref == format('refs/heads/{0}', github.event.repository.default_branch) && "
            "(github.event_name == 'workflow_dispatch' || vars.WORKER_SCHEDULE_PAUSED != 'true')\n",
            workflow,
        )
