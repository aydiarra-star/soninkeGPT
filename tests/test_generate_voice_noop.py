import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import generate_voice
from scripts.validate_lot24_audio_queue import validate_queue


class VoiceMemoryNoopTests(unittest.TestCase):
    def test_generate_with_no_missing_audio_preserves_manifest_byte_for_byte(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "data").mkdir()
            (root / "app.js").write_text("// no phrasebook", encoding="utf-8")
            manifest_path = root / "data/voice-memory.json"
            original = {
                "model": "k2-fsa/OmniVoice",
                "references": ["audio/snk-00054.wav"],
                "audio": [],
                "pending": [],
                "syllables": [],
                "note": "existing validated memory",
            }
            original_bytes = (json.dumps(original, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
            manifest_path.write_bytes(original_bytes)

            with patch.object(generate_voice, "ROOT", root):
                result = generate_voice.build(generate=True)

            self.assertEqual(result, original)
            self.assertEqual(manifest_path.read_bytes(), original_bytes)

    def test_generate_without_readable_manifest_fails_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "data").mkdir()
            (root / "app.js").write_text("// no phrasebook", encoding="utf-8")
            manifest_path = root / "data/voice-memory.json"
            manifest_path.write_text("{broken", encoding="utf-8")

            with patch.object(generate_voice, "ROOT", root):
                with self.assertRaisesRegex(RuntimeError, "mémoire vocale existante"):
                    generate_voice.build(generate=True)
            self.assertEqual(manifest_path.read_text(encoding="utf-8"), "{broken")

    def test_lot24_queue_has_200_unique_approved_missing_audio_forms(self):
        rows = validate_queue(post_generation=False)
        self.assertEqual(len(rows), 200)
        self.assertEqual(len({row["soninke"].casefold() for row in rows}), 200)
        self.assertTrue(all(row["francais"].strip() for row in rows))
        self.assertTrue(all(row["english"] == "" for row in rows))

    def test_post_generation_rebuild_does_not_restrict_global_pending_queue(self):
        with patch.object(generate_voice, "build", return_value={"pending": ["global-queue"]}) as mocked:
            result = generate_voice.rebuild_full_memory_after_generation(100, "cpu")
        self.assertEqual(result, {"pending": ["global-queue"]})
        mocked.assert_called_once_with(False, 100, "cpu", None)


if __name__ == "__main__":
    unittest.main()
