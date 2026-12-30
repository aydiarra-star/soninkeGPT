import csv
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
TRANSLATION_NOTE = "English gloss generated from the existing French gloss on 2026-12-27"
EXPECTED_IDS = [f"SNK-LEX-{number:04d}" for number in range(1, 101)]


class InitialHundredEnglishGlossTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with LEXICON.open(encoding="utf-8", newline="") as stream:
            cls.rows = list(csv.DictReader(stream, delimiter=";"))
        cls.by_id = {row["id"]: row for row in cls.rows}

    def test_all_first_100_referent_entries_have_english_glosses(self):
        for entry_id in EXPECTED_IDS:
            with self.subTest(entry_id=entry_id):
                row = self.by_id[entry_id]
                self.assertTrue(row["francais"].strip())
                self.assertTrue(row["english"].strip())
                self.assertIn(TRANSLATION_NOTE, row["definition"])

    def test_complex_french_senses_are_preserved_in_english(self):
        daga = self.by_id["SNK-LEX-0001"]["english"]
        self.assertIn("be allowed", daga)
        self.assertIn("moving away", daga)

        boxu = self.by_id["SNK-LEX-0059"]["english"]
        self.assertIn("tear; rip", boxu)
        self.assertIn("a group of mice", boxu)

        batu = self.by_id["SNK-LEX-0078"]["english"]
        self.assertIn("marabatu", batu)
        self.assertIn("accountability", batu)

        bara = self.by_id["SNK-LEX-0093"]["english"]
        self.assertIn("courtyard", bara)
        self.assertIn("string; thread", bara)


if __name__ == "__main__":
    unittest.main()
