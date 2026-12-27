import csv
import unittest
from pathlib import Path


LEXICON = Path("data/source/lexique-soninke-fr-base.csv")
FISH_FORMS = {"Ñaxe", "ɲexen", "nexe", "fenin", "ñeexe", "ɲexe"}


class TestFishAndTooxeReferentValidation(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with LEXICON.open(encoding="utf-8-sig", newline="") as handle:
            cls.rows = list(csv.DictReader(handle, delimiter=";"))

    def test_six_fish_forms_are_validated_without_collapsing_spellings(self):
        for form in FISH_FORMS:
            matches = [row for row in self.rows if row["soninke"] == form]
            self.assertEqual(len(matches), 1, f"{form} must have exactly one central entry")
            self.assertEqual(matches[0]["francais"], "poisson")
            self.assertEqual(matches[0]["statut"], "valide_par_referent_linguistique")

    def test_tooxe_is_pain_not_fish_or_poison(self):
        matches = [row for row in self.rows if row["soninke"] == "Tooxe"]
        self.assertEqual(len(matches), 1)
        row = matches[0]
        self.assertIn("mal", row["francais"].lower())
        self.assertIn("douleur", row["francais"].lower())
        self.assertNotIn("poisson", row["francais"].lower())
        self.assertNotIn("poison", row["francais"].lower())
        self.assertIn("tooxinte nia ni", row["exemple_original"])
        self.assertIn("ça fait mal", row["exemple_original"])
        self.assertEqual(row["statut"], "valide_par_referent_linguistique")


if __name__ == "__main__":
    unittest.main()
