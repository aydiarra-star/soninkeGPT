import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("cultural_audio", ROOT / "scripts/generate_cultural_audio.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class CulturalAudioQueueTests(unittest.TestCase):
    def test_exact_category_counts_and_review_statuses(self):
        queue = module.load_queue()
        items = queue["items"]
        self.assertEqual(len(items), 41)
        self.assertEqual(sum(x["category"] == "proverb" for x in items), 36)
        self.assertEqual(sum(x["category"] == "expression" for x in items), 2)
        riddles = [x for x in items if x["category"] == "riddle"]
        self.assertEqual({x["id"] for x in riddles}, {"DOC18-0473", "DOC18-0474", "DOC18-0486"})
        self.assertTrue(all(x["source_status"] == "candidat_document_a_verifier" for x in riddles))
        self.assertTrue(all(x["audio_status"] == "candidate_audio_unreviewed" for x in riddles))

    def test_approved_expressions_are_exact(self):
        queue = module.load_queue()
        expressions = [x["text"] for x in queue["items"] if x["category"] == "expression"]
        self.assertEqual(expressions, ["Soninke renme an xanne safa", "gelli a wuyiye gunne ke"])

    def test_no_generated_audio_is_marked_human_validated(self):
        queue = module.load_queue()
        self.assertTrue(all(x["audio_status"] in {"generated_unreviewed", "candidate_audio_unreviewed"}
                            for x in queue["items"]))


if __name__ == "__main__":
    unittest.main()
