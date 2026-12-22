import csv
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
VALIDATED_LIST = ROOT / "data/source/liste-lexicale-validee-2026-10-25.csv"
BATCH_SOURCE = "Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22"
BATCH_STATUS = "valide_par_referent_linguistique"


def batch_rows():
    with LEXICON.open(encoding="utf-8", newline="") as stream:
        return [
            row for row in csv.DictReader(stream, delimiter=";")
            if row["source"] == BATCH_SOURCE
        ]


class ApprovedTWBatchTests(unittest.TestCase):
    def test_all_123_non_duplicate_rows_are_imported_and_validated(self):
        rows = batch_rows()
        self.assertEqual(len(rows), 123)
        self.assertEqual(
            [row["id"] for row in rows],
            [f"SNK-LEX-{number:04d}" for number in range(5578, 5702) if number != 5630],
        )
        self.assertTrue(all(row["statut"] == BATCH_STATUS for row in rows))

    def test_homonyms_and_distinct_senses_are_preserved(self):
        by_word = {}
        for row in batch_rows():
            by_word.setdefault(row["soninke"], []).append(row["francais"])
        self.assertEqual(by_word["Ta"], ["Membre inférieur, jambe + pied", "Une fois"])
        self.assertEqual(by_word["Tifi"], [
            "Planter, faire des plantations",
            "Planter quelque chose (transitif)",
        ])
        self.assertEqual(by_word["Timi"], ["Sentir", "Jouer un instrument de musique"])
        self.assertEqual(by_word["Toore"], ["Trône, autorité", "Tresse"])
        self.assertEqual(by_word["Wuyi"], ["Passer la nuit", "Longue vie"])

    def test_morphology_notes_and_missing_gloss_are_not_invented(self):
        rows = batch_rows()
        tinte = next(row for row in rows if row["soninke"] == "Tinte")
        long_life = next(row for row in rows if row["soninke"] == "Wuyi" and row["francais"] == "Longue vie")
        self.assertEqual(tinte["francais"], "")
        self.assertEqual(tinte["variantes"], "a, o")
        self.assertEqual(long_life["variantes"], "i,")
        self.assertEqual(next(row for row in rows if row["soninke"] == "Ta")["variantes"], "a, taanu")

    def test_strict_duplicate_audit_preserves_distinct_homonyms(self):
        import subprocess
        import sys

        result = subprocess.run(
            [sys.executable, "scripts/check_doublons_lexique.py", "--strict"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("homonymes conservés", result.stdout)
        self.assertIn("répétitions identiques conservées dans les sources", result.stdout)
        self.assertIn("confirmations de même sens", result.stdout)
        self.assertIn("doublons strictement identiques", result.stdout)

        rows = batch_rows()
        waxe = [row["francais"] for row in rows if row["soninke"] == "Waxe"]
        self.assertEqual(waxe, ["Folie", "S'affoler, devenir fou"])

    def test_tinne_updates_existing_validated_list_without_duplicate(self):
        with LEXICON.open(encoding="utf-8", newline="") as stream:
            base_rows = list(csv.DictReader(stream, delimiter=";"))
        self.assertEqual(sum(row["soninke"].casefold() == "tinne" for row in base_rows), 0)
        with VALIDATED_LIST.open(encoding="utf-8", newline="") as stream:
            rows = list(csv.DictReader(stream, delimiter=";"))
        tinne = next(row for row in rows if row["soninke"].casefold() == "tinne")
        self.assertEqual(tinne["francais"], "Derrière (d'un animal, d'une personne) ; tronc d'arbre")
        self.assertEqual(tinne["categorie"], "particule")
        self.assertEqual(tinne["statut"], BATCH_STATUS)
        self.assertEqual(tinne["variantes"], "n,u")
        self.assertIn("lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22", tinne["source"])


if __name__ == "__main__":
    unittest.main()
