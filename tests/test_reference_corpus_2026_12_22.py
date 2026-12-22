import json
import unittest
from pathlib import Path


CORPUS_PATH = (
    Path(__file__).resolve().parents[1]
    / "data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json"
)


class ValidatedReferenceCorpusTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.corpus = json.loads(CORPUS_PATH.read_text(encoding="utf-8"))

    def test_owner_validation_metadata_is_preserved(self):
        metadata = self.corpus["metadata"]
        self.assertEqual(metadata["status"], "validated_by_corpus_owner")
        self.assertEqual(metadata["date"], "2026-12-22")

    def test_all_proverbs_have_soninke_and_french(self):
        self.assertEqual(len(self.corpus["proverbs"]), 36)
        for item in self.corpus["proverbs"]:
            self.assertTrue(item["soninke"].strip())
            self.assertTrue(item["french"].strip())

    def test_vocabulary_and_letter_k_entries_are_complete(self):
        self.assertEqual(len(self.corpus["vocabulary"]), 21)
        self.assertEqual(len(self.corpus["lexicon_k"]), 101)
        for item in self.corpus["vocabulary"] + self.corpus["lexicon_k"]:
            self.assertTrue(item["soninke"].strip())
            self.assertTrue(item["french"].strip())

    def test_additional_validated_lexicon_m_to_p_is_complete(self):
        expected = {"lexicon_m": 32, "lexicon_n": 8, "lexicon_ny": 37, "lexicon_o": 2, "lexicon_p": 6}
        for section, count in expected.items():
            self.assertEqual(len(self.corpus[section]), count, section)
            for item in self.corpus[section]:
                self.assertTrue(item["soninke"].strip())
                self.assertTrue(item["french"].strip())
        self.assertEqual(self.corpus["lexicon_m"][8]["french"], "Réponse des hommes à une salutation")
        self.assertEqual(self.corpus["lexicon_ny"][28]["soninke"], "Ñiine")
        self.assertEqual(self.corpus["lexicon_ny"][29]["soninke"], "Ñiine")
        self.assertEqual(self.corpus["lexicon_p"][2]["french"], "Prix du transport, du billet")

    def test_kafu_cleaned_residual_is_preserved(self):
        kafu = next(item for item in self.corpus["lexicon_k"] if item["soninke"] == "Kafu")
        self.assertEqual(kafu["paradigm"], "(Kappa)")
        self.assertIn("résidu", kafu["notes"])


    def test_additional_validated_lexicon_t_u_w_is_complete(self):
        expected = {"lexicon_t": 87, "lexicon_u": 1, "lexicon_w": 37}
        for section, count in expected.items():
            self.assertEqual(len(self.corpus[section]), count, section)
            for item in self.corpus[section]:
                self.assertTrue(item["soninke"].strip())
                self.assertIn("french", item)
        self.assertEqual(self.corpus["lexicon_t"][0]["soninke"], "Ta")
        self.assertEqual(self.corpus["lexicon_t"][1]["soninke"], "Ta")
        self.assertEqual(self.corpus["lexicon_t"][39]["soninke"], "Texe")
        self.assertEqual(self.corpus["lexicon_t"][40]["soninke"], "Texe")
        self.assertEqual(self.corpus["lexicon_t"][50]["soninke"], "Timi")
        self.assertEqual(self.corpus["lexicon_t"][51]["soninke"], "Timi")
        self.assertEqual(self.corpus["lexicon_t"][53]["french"], "")
        self.assertEqual(self.corpus["lexicon_t"][68]["soninke"], "Toxo")
        self.assertEqual(self.corpus["lexicon_t"][69]["soninke"], "Toxo")
        self.assertEqual(self.corpus["lexicon_w"][35]["soninke"], "Wuyi")
        self.assertEqual(self.corpus["lexicon_w"][36]["soninke"], "Wuyi")

    def test_greetings_and_responses_are_present(self):
        greetings = self.corpus["greetings"]
        self.assertEqual(len(greetings["singular"]), 4)
        self.assertEqual(len(greetings["plural"]), 4)
        self.assertEqual(len(greetings["irregular_questions"]), 4)
        self.assertEqual(len(greetings["irregular_responses"]), 2)

    def test_both_conjugation_paradigms_have_six_persons(self):
        conjugation = self.corpus["conjugation"]
        self.assertEqual(len(conjugation["past"]["forms"]), 6)
        self.assertEqual(len(conjugation["present_and_near_future"]["forms"]), 6)

    def test_expression_is_preserved_without_invented_translation(self):
        self.assertEqual(len(self.corpus["expressions"]), 1)
        expression = self.corpus["expressions"][0]
        self.assertIn("Soninke renme", expression["soninke"])
        self.assertIn("gelli a wuyiye gunne ke/", expression["continuation"])
        self.assertIn("non ajouté", expression["note"])
        self.assertNotIn("french", expression)
        app_source = (Path(__file__).resolve().parents[1] / "app.js").read_text(encoding="utf-8")
        self.assertIn('record.type === "expression"', app_source)
        self.assertIn('"EXPRESSION ATTESTÉE"', app_source)
        self.assertIn(' — TRADUCTION NON FOURNIE', app_source)
        self.assertIn("forme validée ; traduction non fournie", app_source)


if __name__ == "__main__":
    unittest.main()
