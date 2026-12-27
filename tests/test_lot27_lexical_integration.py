import csv
import json
import unicodedata
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
REVIEW = ROOT / "data/review/lot27-candidates-800-validation-queue.csv"
AUDIO_QUEUE = ROOT / "data/source/audio-lot-27-validated-queue.csv"
ENGLISH_QUEUE = ROOT / "data/review/lot27-english-translation-queue.csv"
ENGLISH_MAP = ROOT / "data/review/lot27-english-gloss-map.json"
MARKER = "Validation explicite du référent — lot 27, 2026-12-27"

def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle, delimiter=";"))

def key(value):
    return unicodedata.normalize("NFC", value or "").casefold().strip()

class Lot27LexicalIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.lexicon = read_csv(LEXICON)
        cls.review = read_csv(REVIEW)
        cls.audio_queue = read_csv(AUDIO_QUEUE)
        cls.english_queue = read_csv(ENGLISH_QUEUE)
        cls.english_map = json.loads(ENGLISH_MAP.read_text(encoding="utf-8"))["translations"]

    def test_all_800_referent_decisions_are_preserved(self):
        self.assertEqual(len(self.review), 800)
        self.assertEqual(len({r["candidate_id"] for r in self.review}), 800)
        self.assertTrue(all(r["review_status"] == "validated_by_referent" for r in self.review))
        self.assertEqual(len(self.audio_queue), 800)
        self.assertEqual(len({r["candidate_id"] for r in self.audio_queue}), 800)
        self.assertTrue(all(r["validation_status"] == "validated_by_referent" for r in self.audio_queue))

    def test_799_forms_and_two_nambi_senses_are_not_collapsed(self):
        forms = {key(r["soninke"]) for r in self.review}
        self.assertEqual(len(forms), 799)
        nambi = [r for r in self.review if key(r["soninke"]) == key("ñambi")]
        self.assertEqual(len(nambi), 2)
        self.assertEqual({r["francais"] for r in nambi}, {"igname", "manioc"})

    def test_799_glossed_entries_are_active_and_attributed(self):
        rows = [r for r in self.lexicon if MARKER in r["source"]]
        self.assertEqual(len(rows), 799)
        self.assertTrue(all({"valide_par_referent", "valide_par_referent_linguistique"}.intersection(r["statut"].split(";")) for r in rows))
        self.assertTrue(all(r["francais"].strip() for r in rows))
        self.assertTrue(all(r["english"].strip() for r in rows))
        keys = {(key(r["soninke"]), r["francais"]) for r in rows}
        self.assertEqual(len(keys), 799)

    def test_tinte_stays_out_of_active_lexicon_until_french_gloss_is_known(self):
        active = [r for r in self.lexicon if key(r["soninke"]) == key("Tinte")]
        self.assertFalse(any(not r["francais"].strip() for r in active))
        pending = [r for r in self.english_queue if r["soninke"] == "Tinte"]
        self.assertEqual(len(pending), 1)
        self.assertFalse(pending[0]["francais"].strip())
        self.assertEqual(pending[0]["translation_status"], "glose_francaise_manquante")
        self.assertFalse(pending[0]["english_existing"].strip())

    def test_all_french_glosses_have_an_english_translation(self):
        glossed = [r for r in self.english_queue if r["francais"].strip()]
        self.assertEqual(len(self.english_queue), 758)
        self.assertEqual(len(glossed), 757)
        self.assertTrue(all(r["english_existing"].strip() for r in glossed))
        unique_glosses = {r["francais"] for r in glossed}
        self.assertEqual(len(unique_glosses), 719)
        self.assertTrue(unique_glosses.issubset(self.english_map))
        self.assertTrue(all(r["translation_status"] in {
            "traduit_depuis_glose_francaise", "anglais_existant_conserve"
        } for r in glossed))

if __name__ == "__main__":
    unittest.main()
