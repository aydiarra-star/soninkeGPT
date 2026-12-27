import csv
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
BATCH_SOURCE = "Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22"
TRANSLATION_NOTE = "English gloss generated from the existing French gloss on 2026-12-27"


class TWEnglishGlossTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with LEXICON.open(encoding="utf-8", newline="") as stream:
            cls.rows = [
                row for row in csv.DictReader(stream, delimiter=";")
                if BATCH_SOURCE in row["source"]
            ]
        cls.by_id = {row["id"]: row for row in cls.rows}

    def test_122_glossed_t_w_entries_remain_active_and_referent_validated(self):
        self.assertEqual(len(self.rows), 122)
        self.assertTrue(all(
            row["statut"] == "valide_par_referent_linguistique"
            for row in self.rows
        ))

    def test_117_english_glosses_are_translated_from_existing_french(self):
        translated = [
            row for row in self.rows
            if TRANSLATION_NOTE in row["definition"]
        ]
        self.assertEqual(len(translated), 117)
        self.assertTrue(all(row["francais"].strip() and row["english"].strip() for row in translated))

    def test_only_waare_remains_without_english_in_active_lexicon(self):
        blank_english = sorted(row["id"] for row in self.rows if not row["english"].strip())
        self.assertEqual(blank_english, ["SNK-LEX-5667"])

        queue_path = ROOT / "data/review/lot27-english-translation-queue.csv"
        with queue_path.open(encoding="utf-8", newline="") as stream:
            tinte_rows = [row for row in csv.DictReader(stream, delimiter=";") if row["soninke"] == "Tinte"]
        self.assertEqual(len(tinte_rows), 1)
        self.assertEqual(tinte_rows[0]["francais"], "")
        self.assertEqual(tinte_rows[0]["english_existing"], "")
        self.assertEqual(tinte_rows[0]["translation_status"], "glose_francaise_manquante")

        waare = self.by_id["SNK-LEX-5667"]
        self.assertEqual(waare["soninke"], "Waare")
        self.assertEqual(waare["francais"], "Béer")
        self.assertEqual(waare["english"], "")
        self.assertIn("no English equivalent is inferred pending clarification", waare["definition"])

    def test_preexisting_english_glosses_are_unchanged(self):
        expected = {
            "SNK-LEX-5624": "giraffe",
            "SNK-LEX-5636": "hoe",
            "SNK-LEX-5653": "bee",
            "SNK-LEX-5655": "game animal",
            "SNK-LEX-5661": "elephant",
        }
        for entry_id, english in expected.items():
            with self.subTest(entry_id=entry_id):
                self.assertEqual(self.by_id[entry_id]["english"], english)


if __name__ == "__main__":
    unittest.main()
