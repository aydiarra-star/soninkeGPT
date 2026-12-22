import csv
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
VALIDATED_LIST = ROOT / "data/source/liste-lexicale-validee-2026-10-25.csv"
DUPLICATE_CHECKER = ROOT / "scripts/check_doublons_lexique.py"
BATCH_SOURCE = "Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22"
BATCH_STATUS = "valide_par_referent_linguistique"


def batch_rows():
    with LEXICON.open(encoding="utf-8", newline="") as stream:
        return [
            row for row in csv.DictReader(stream, delimiter=";")
            if BATCH_SOURCE in row["source"]
        ]


def duplicate_checker():
    spec = importlib.util.spec_from_file_location("_lexicon_duplicate_checker", DUPLICATE_CHECKER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class ApprovedTWBatchTests(unittest.TestCase):
    def test_all_123_approved_contributions_are_preserved_and_validated(self):
        rows = batch_rows()
        self.assertEqual(len(rows), 123)
        sense_keys = {
            (row["soninke"].strip().casefold(), row["francais"].strip().casefold())
            for row in rows
        }
        self.assertEqual(len(sense_keys), 123)
        self.assertEqual(len({row["id"] for row in rows}), 123)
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
        self.assertIn(BATCH_SOURCE.lower(), tinne["source"].lower())

    def test_current_lexicon_has_no_duplicate_same_sense_and_preserves_multi_glosses(self):
        checker = duplicate_checker()
        cle, normaliser_glose = checker.charger_normalisation()
        with LEXICON.open(encoding="utf-8", newline="") as stream:
            rows = list(csv.DictReader(stream, delimiter=";"))
        duplicates, multiple_glosses, _ = checker.analyser(rows, cle, normaliser_glose)
        self.assertEqual(duplicates, [])
        multiple_keys = {key for key, _ in multiple_glosses}
        self.assertIn(cle("Ta"), multiple_keys)
        self.assertIn(cle("Timi"), multiple_keys)

    def test_checker_flags_same_headword_and_same_gloss(self):
        checker = duplicate_checker()
        cle, normaliser_glose = checker.charger_normalisation()
        rows = [
            {"id": "A", "soninke": "Wuru", "francais": "Courir", "variantes": ""},
            {"id": "B", "soninke": "wuru", "francais": "courir", "variantes": ""},
        ]
        duplicates, multiple_glosses, _ = checker.analyser(rows, cle, normaliser_glose)
        self.assertEqual(len(duplicates), 1)
        self.assertEqual(multiple_glosses, [])

    def test_checker_does_not_infer_homonymy_from_an_untranslated_entry(self):
        checker = duplicate_checker()
        cle, normaliser_glose = checker.charger_normalisation()
        rows = [
            {"id": "A", "soninke": "Tinte", "francais": "", "variantes": ""},
            {"id": "B", "soninke": "tinte", "francais": "près", "variantes": ""},
        ]
        duplicates, multiple_glosses, _ = checker.analyser(rows, cle, normaliser_glose)
        self.assertEqual(duplicates, [])
        self.assertEqual(multiple_glosses, [])


if __name__ == "__main__":
    unittest.main()
