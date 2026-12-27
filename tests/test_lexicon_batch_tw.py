import csv
import subprocess
import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
VALIDATED_LIST = ROOT / "data/source/liste-lexicale-validee-2026-10-25.csv"
BATCH_SOURCE = "Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22"
BATCH_STATUS = "valide_par_referent_linguistique"
BATCH_ID_RANGE = range(5578, 5702)
EXCLUDED_BATCH_IDS = {5631, 5644}


def batch_rows():
    with LEXICON.open(encoding="utf-8", newline="") as stream:
        return [
            row for row in csv.DictReader(stream, delimiter=";")
            if BATCH_SOURCE in row["source"]
            and row["id"].startswith("SNK-LEX-")
            and int(row["id"].removeprefix("SNK-LEX-")) in BATCH_ID_RANGE
            and int(row["id"].removeprefix("SNK-LEX-")) not in EXCLUDED_BATCH_IDS
        ]


class ApprovedTWBatchTests(unittest.TestCase):
    def test_122_glossed_rows_are_imported_and_validated(self):
        rows = batch_rows()
        self.assertEqual(len(rows), 122)
        self.assertEqual(
            [row["id"] for row in rows],
            [f"SNK-LEX-{number:04d}" for number in BATCH_ID_RANGE if number not in EXCLUDED_BATCH_IDS],
        )
        self.assertTrue(all(row["statut"] == BATCH_STATUS for row in rows))
        unhun = next(row for row in rows if row["soninke"] == "Unhun")
        self.assertEqual(unhun["francais"], "Murmure d'approbation dans une réunion")
        self.assertEqual(unhun["id"], "SNK-LEX-5630")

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
        long_life = next(row for row in rows if row["soninke"] == "Wuyi" and row["francais"] == "Longue vie")
        queue_path = ROOT / "data/review/lot27-english-translation-queue.csv"
        with queue_path.open(encoding="utf-8", newline="") as stream:
            tinte = next(row for row in csv.DictReader(stream, delimiter=";") if row["soninke"] == "Tinte")
        self.assertEqual(tinte["francais"], "")
        self.assertEqual(tinte["translation_status"], "glose_francaise_manquante")
        self.assertEqual(long_life["variantes"], "i,")
        self.assertEqual(next(row for row in rows if row["soninke"] == "Ta")["variantes"], "a, taanu")

    def test_strict_duplicate_audit_accepts_only_approved_distinct_t_w_senses(self):
        result = subprocess.run(
            [sys.executable, "scripts/check_doublons_lexique.py", "--strict"],
            cwd=ROOT, text=True, capture_output=True, check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_tinne_keeps_documentary_homonym_separate_from_validated_batch(self):
        with LEXICON.open(encoding="utf-8", newline="") as stream:
            lexicon_rows = list(csv.DictReader(stream, delimiter=";"))
        documentary_tinne = [
            row for row in lexicon_rows
            if row["soninke"].casefold() == "tinne"
            and row["source"] == "Girier — lexique · RES-0011"
        ]
        self.assertEqual(len(documentary_tinne), 1)
        self.assertEqual(documentary_tinne[0]["francais"], "pied / base de l’arbre")
        self.assertEqual(documentary_tinne[0]["statut"], "a_verifier")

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
