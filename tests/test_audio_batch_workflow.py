"""Regression tests for the guarded audio-batch workflow triggers."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
import sys
sys.path.insert(0, str(ROOT / "scripts"))
from generate_voice import apply_validated_queue_provenance, key
import tempfile
import csv
WORKFLOW = ROOT / ".github/workflows/generate-next-100-audios.yml"


class AudioBatchWorkflowTests(unittest.TestCase):
    def test_audio_identity_preserves_distinct_soninke_graphemes(self):
        self.assertNotEqual(key("xaña"), key("xaɲa"))
        self.assertEqual(key("Xaña"), key("xaña"))
        self.assertEqual(key("xaña"), key("xaña"))

    def test_rebuilt_manifest_keeps_validated_queue_provenance_without_validating_audio(self):
        with tempfile.TemporaryDirectory() as directory:
            queue = Path(directory) / "queue.csv"
            queue.write_text(
                'soninke;francais;validation_status;source\n'
                '"xaña";"chasser";"valide_par_referent_linguistique";"lexique-valide.csv"\n',
                encoding="utf-8",
            )
            memory = {"audio": [
                {"text": "xaña", "kind": "voice_clone_unreviewed", "source": "old.csv", "francais": ""},
                {"text": "xana", "kind": "voice_clone_unreviewed", "source": "other.csv"},
                {"text": "xaña2", "kind": "voice_clone_validated", "source": "keep.csv"},
            ]}
            result = apply_validated_queue_provenance(memory, queue)
            self.assertEqual(result["audio"][0]["source"], "lexique-valide.csv")
            self.assertEqual(result["audio"][0]["francais"], "chasser")
            self.assertEqual(result["audio"][0]["generation_queue"], str(queue))
            self.assertEqual(result["audio"][0]["kind"], "voice_clone_unreviewed")
            self.assertEqual(result["audio"][1]["source"], "other.csv")
            self.assertEqual(result["audio"][2]["source"], "keep.csv")

    @classmethod
    def setUpClass(cls):
        cls.content = WORKFLOW.read_text(encoding="utf-8")

    def test_generation_has_manual_and_scoped_lot22_request_triggers(self):
        self.assertIn("  workflow_dispatch:", self.content)
        self.assertIn(
            '  push:\n    branches:\n      - main\n    paths:\n      - "data/reports/lot22-audio-batch-request.json"',
            self.content,
        )
        self.assertIn('--limit "${' + "{ inputs.batch_limit || '200' }}", self.content)
        self.assertIn("--validated-queue data/source/audio-lot-22-validated-queue.csv", self.content)

    def test_review_bundle_contains_only_new_or_modified_wavs(self):
        self.assertIn("git ls-files --others --modified --exclude-standard -- audio/generated/*.wav", self.content)
        self.assertIn("generated-audio-files.txt", self.content)
        self.assertIn("printf '%s\\n'", self.content)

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
