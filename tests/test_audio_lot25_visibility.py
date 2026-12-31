import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class AudioVisibilityTests(unittest.TestCase):
    def test_lot25_is_complete_and_user_validated(self):
        memory = json.loads((ROOT / "data/voice-memory.json").read_text(encoding="utf-8"))
        batch = [item for item in memory["audio"] if item.get("validation_batch") == "audio-lot-25-2026-12-27"]

        self.assertEqual(len(batch), 200)
        self.assertEqual(len({item["url"] for item in batch}), 200)
        self.assertEqual(len({item["sha256"] for item in batch}), 200)
        self.assertTrue(all(item.get("kind") == "voice_clone_validated" for item in batch))
        self.assertTrue(all(item.get("validation_date") == "2026-12-27" for item in batch))
        self.assertTrue(all((ROOT / item["url"]).is_file() for item in batch))

    def test_audio_explorer_prioritizes_newest_validated_batches(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        index = (ROOT / "index.html").read_text(encoding="utf-8")

        self.assertIn('Date.parse(a.validation_date || a.date_validation_prononciation || "")', app)
        self.assertIn('Date.parse(b.validation_date || b.date_validation_prononciation || "")', app)
        self.assertIn("if (!key) continue;", app)
        # Dédoublonnage O(1) par Set (Phase 2) : même sémantique que l'ancien
        # .some() quadratique — une URL déjà présente n'est jamais ré-ajoutée,
        # et chaque URL ajoutée est immédiatement enregistrée dans le Set.
        self.assertIn("const audioUrlSet = new Set(state.audioList.map((audio) => audio.url));", app)
        self.assertIn("if (!audioUrlSet.has(info.url)) { audioUrlSet.add(info.url); state.audioList.push(info); }", app)
        self.assertNotIn("if (!state.audioList.some((audio) => audio.url === info.url)) state.audioList.push(info);", app)
        self.assertIn("app.js?v=20261231-community-contributions-2", index)
        self.assertIn("data/voice-memory.json?v=20261227-audio-recency-1", app)


if __name__ == "__main__":
    unittest.main()
