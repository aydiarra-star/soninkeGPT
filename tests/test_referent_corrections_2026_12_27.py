import csv
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
HOMONYMS = ROOT / "data/source/lexique-homonymes-valides-2026-10-25.csv"

class ReferentCorrectionsDecember27Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with LEXICON.open(encoding="utf-8", newline="") as f:
            cls.rows = list(csv.DictReader(f, delimiter=";"))
        with HOMONYMS.open(encoding="utf-8", newline="") as f:
            cls.homonyms = list(csv.DictReader(f, delimiter=";"))

    def by_id(self, identifier):
        return next((r for r in self.rows if r["id"] == identifier), None)

    def test_six_directly_confirmed_entries_are_searchable_and_distinct(self):
        expected = {
            "SNK-RES-0735": ("xude", "ver (sens général)"),
            "SNK-RES-0736": ("dugunoxo", "ver de terre utilisé comme appât pour pêcher les poissons"),
            "SNK-RES-0737": ("bante", "absent"),
            "SNK-RES-0738": ("bala", "refuser"),
            "SNK-RES-0739": ("balaaxu", "refus"),
            "SNK-RES-0740": ("Ni xutu jara", "je me venge"),
        }
        for identifier, (form, gloss) in expected.items():
            row = self.by_id(identifier)
            self.assertIsNotNone(row, identifier)
            self.assertEqual(row["soninke"], form)
            self.assertEqual(row["francais"], gloss)
            self.assertIn("valide_par_referent", row["statut"])
            self.assertTrue(row["english"].strip())

    def test_distinct_existing_senses_are_preserved(self):
        xude = [r for r in self.rows if r["soninke"] == "xude"]
        self.assertTrue(any("ver (sens général)" in r["francais"] for r in xude))
        self.assertTrue(any("cuisse" in r["francais"] for r in xude))
        self.assertTrue(any(r["soninke"] == "bante" and "absenter" in r["francais"] for r in self.rows))
        self.assertTrue(any(r["soninke"] == "balaaxu" and "absence" in r["francais"] for r in self.rows))
        bara = self.by_id("SNK-LEX-0093")
        self.assertIn("bala", bara["variantes"].split(" | "))

    def test_xaso_month_moon_is_directly_confirmed_and_distinct_from_verb(self):
        row = self.by_id("SNK-RES-0365")
        self.assertIsNotNone(row)
        self.assertEqual(row["soninke"], "xaso")
        self.assertEqual(row["francais"], "mois, lune")
        self.assertIn("valide_par_referent", row["statut"])
        self.assertEqual(row["english"], "month; moon")
        verb = self.by_id("SNK-LEX-0122")
        self.assertEqual(verb["soninke"], "xaso")
        self.assertEqual(verb["francais"], "vieillir")
        self.assertIn("valide_par_referent", verb["statut"])
        self.assertEqual(verb["english"], "grow old; age")
        self.assertNotEqual(row["id"], verb["id"])

    def test_xoso_homonyms_remain_separate(self):
        xoso2 = next(r for r in self.homonyms if r["id"] == "SNK-HOM-LY-2026-0338")
        xoso3 = next(r for r in self.homonyms if r["id"] == "SNK-HOM-LY-2026-0381")
        self.assertIn("casser, briser", xoso2["definition"])
        self.assertIn("vaincre", xoso2["definition"])
        self.assertIn("mois, lune", xoso3["definition"].casefold())

if __name__ == "__main__":
    unittest.main()
