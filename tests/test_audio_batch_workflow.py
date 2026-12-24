"""Regression tests for the guarded audio-batch workflow triggers."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
import sys
sys.path.insert(0, str(ROOT / "scripts"))
from generate_voice import key
WORKFLOW = ROOT / ".github/workflows/generate-next-100-audios.yml"


class AudioBatchWorkflowTests(unittest.TestCase):
    def test_audio_identity_preserves_distinct_soninke_graphemes(self):
        self.assertNotEqual(key("xaña"), key("xaɲa"))
        self.assertEqual(key("Xaña"), key("xaña"))
        self.assertEqual(key("xa\\u006e\\u0303a"), key("xaña"))

    @classmethod
    def setUpClass(cls):
        cls.content = WORKFLOW.read_text(encoding="utf-8")

    def test_generation_has_manual_and_scoped_request_triggers(self):
        self.assertIn("  workflow_dispatch:", self.content)
        self.assertIn(
            '  push:\n    branches:\n      - main\n    paths:\n      - "data/reports/lot19-next-batch-request.json"',
            self.content,
        )

    def test_captures_main_sha_before_generation(self):
        capture = self.content.index("SONINKE_AUDIO_BASE_SHA=$(git rev-parse HEAD)")
        generate = self.content.index("python scripts/generate_voice.py --generate")
        self.assertLess(capture, generate)

    def test_stale_main_blocks_pull_request_creation(self):
        guard = self.content.index("Refuser un lot devenu obsolète")
        compare = self.content.index('CURRENT_MAIN="$(git rev-parse origin/main)"', guard)
        failure = self.content.index("exit 1", compare)
        create_pr = self.content.index("peter-evans/create-pull-request@v7")
        self.assertLess(guard, compare)
        self.assertLess(compare, failure)
        self.assertLess(failure, create_pr)
        self.assertIn('if [ "$CURRENT_MAIN" != "$SONINKE_AUDIO_BASE_SHA" ]; then', self.content)


if __name__ == "__main__":
    unittest.main()
