from pathlib import Path
import csv
import unittest

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "docs" / "CONSOLIDATION-LOTS-LEXICAUX-FAUNE-01-10.md"
FAUNA = ROOT / "research" / "lexicon" / "fauna"


class FaunaConsolidationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.document = DOC.read_text(encoding="utf-8")

    def test_all_ten_lots_are_indexed(self):
        self.assertIn("Lots 01–03", self.document)
        for number in range(4, 11):
            self.assertIn(f"Lot {number:02d}", self.document)

    def test_existing_lots_01_to_03_remain_referenced(self):
        files = (
            "lot01_animaux_elevage_100.csv",
            "lot02_insectes_100.csv",
            "lot03_oiseaux_100.csv",
            "lot01_animaux_elevage_rapport.md",
            "lot02_insectes_rapport.md",
            "lot03_oiseaux_rapport.md",
        )
        for name in files:
            self.assertTrue((FAUNA / name).is_file(), name)
            self.assertIn(name, self.document)

    def test_existing_100_notion_csvs_are_unchanged_in_scope(self):
        for name in (
            "lot01_animaux_elevage_100.csv",
            "lot02_insectes_100.csv",
            "lot03_oiseaux_100.csv",
        ):
            with (FAUNA / name).open(encoding="utf-8-sig", newline="") as stream:
                rows = list(csv.DictReader(stream, delimiter=";"))
            self.assertEqual(len(rows), 100, name)

    def test_existing_botanical_and_central_registers_are_reused(self):
        paths = (
            "docs/GROUPE-LEXICAL-ARBRES-CHAMPS.md",
            "docs/GROUPES-LEXICAUX-ETHNOBOTANIQUE-FAUNE-PECHE-ENCENS.md",
            "data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv",
            "data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv",
            "docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md",
        )
        for relative in paths:
            self.assertTrue((ROOT / relative).is_file(), relative)
            self.assertIn(relative, self.document)

    def test_new_followup_lots_are_not_promoted_to_production(self):
        required = (
            "toutes les formes citées dans ces sections restent des pistes à vérifier",
            "Aucune forme des lots 04–10 n'est automatiquement ajoutée",
            "Aucun audio n'est créé",
            "Les sources et provenances restent internes",
        )
        for phrase in required:
            self.assertIn(phrase, self.document)

    def test_overlap_warnings_are_preserved(self):
        for phrase in (
            "Recoupe largement le lot 02",
            "Recoupe les lots 01 et 02",
            "Recoupe le lot 07",
            "Recoupe le lot 01",
        ):
            self.assertIn(phrase, self.document)


if __name__ == "__main__":
    unittest.main()
