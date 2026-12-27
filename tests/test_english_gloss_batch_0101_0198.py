import csv
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
TRANSLATION_NOTE = "English gloss generated from the existing French gloss on 2026-12-27"
EXPECTED_IDS = [f"SNK-LEX-{number:04d}" for number in range(101, 199)]


class SecondEnglishGlossBatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with LEXICON.open(encoding="utf-8", newline="") as stream:
            cls.rows = list(csv.DictReader(stream, delimiter=";"))
        cls.by_id = {row["id"]: row for row in cls.rows}

    def test_all_98_entries_have_english_glosses_from_french(self):
        for entry_id in EXPECTED_IDS:
            with self.subTest(entry_id=entry_id):
                row = self.by_id[entry_id]
                self.assertTrue(row["francais"].strip())
                self.assertTrue(row["english"].strip())
                self.assertIn(TRANSLATION_NOTE, row["definition"])

    def test_multiple_senses_and_documentary_details_are_preserved(self):
        bante = self.by_id["SNK-LEX-0129"]["english"]
        self.assertIn("be absent", bante)
        self.assertIn("refuse to do", bante)

        simandi = self.by_id["SNK-LEX-0139"]["english"]
        self.assertIn("bring something back to mind", simandi)

        sumba = self.by_id["SNK-LEX-0143"]["english"]
        self.assertIn("pull on a rope", sumba)

        baabo = self.by_id["SNK-LEX-0184"]["english"]
        self.assertIn("first major rain of the rainy season", baabo)
        self.assertIn("guardian of circumcised boys", baabo)

        baana = self.by_id["SNK-LEX-0188"]["english"]
        self.assertIn("Tabaski", baana)
        self.assertIn("be united; be one", baana)

        bado = self.by_id["SNK-LEX-0198"]["english"]
        self.assertIn("secco mats or fences", bado)
        self.assertIn("closely spaced pregnancies", bado)


if __name__ == "__main__":
    unittest.main()
