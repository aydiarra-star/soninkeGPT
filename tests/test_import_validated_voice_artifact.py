import importlib.util
import json
import tempfile
import unittest
import wave
from pathlib import Path


MODULE_PATH = Path(__file__).resolve().parents[1] / "scripts/import_validated_voice_artifact.py"
SPEC = importlib.util.spec_from_file_location("import_validated_voice_artifact", MODULE_PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def write_wav(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(16000)
        wav.writeframes(b"\\x00\\x00" * 160)


class ImportValidatedAudioTests(unittest.TestCase):
    def test_imports_only_new_audio_and_records_validation_urls(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "repo"
            artifact = Path(tmp) / "artifact"
            (root / "data").mkdir(parents=True)
            (root / "audio/generated").mkdir(parents=True)
            artifact.mkdir()

            old_url = "audio/generated/old.wav"
            new_url = "audio/generated/new.wav"
            (root / old_url).write_bytes(b"historical-audio")
            (root / "data/voice-memory.json").write_text(json.dumps({
                "audio": [{"text": "ancien", "url": old_url}]
            }), encoding="utf-8")
            (artifact / "voice-memory.json").write_text(json.dumps({
                "audio": [
                    {"text": "ancien", "url": old_url},
                    {"text": "nouveau", "url": new_url}
                ]
            }), encoding="utf-8")
            write_wav(artifact / new_url)

            result = MODULE.import_artifact(root, artifact, 1)

            self.assertEqual(result["copied"], 1)
            self.assertEqual(result["distinct_words"], 1)
            self.assertEqual((root / old_url).read_bytes(), b"historical-audio")
            self.assertTrue((root / new_url).is_file())
            rows = (root / "data/source/audio-validation-referent-2026-12-19.csv").read_text()
            self.assertIn(new_url, rows)
            self.assertNotIn(old_url, rows)

    def test_refuses_unexpected_new_audio_count(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "repo"
            artifact = Path(tmp) / "artifact"
            (root / "data").mkdir(parents=True)
            artifact.mkdir()
            (root / "data/voice-memory.json").write_text('{"audio": []}', encoding="utf-8")
            (artifact / "voice-memory.json").write_text(
                '{"audio": [{"text": "x", "url": "audio/generated/x.wav"}]}',
                encoding="utf-8"
            )
            with self.assertRaises(SystemExit):
                MODULE.import_artifact(root, artifact, 99)


if __name__ == "__main__":
    unittest.main()
