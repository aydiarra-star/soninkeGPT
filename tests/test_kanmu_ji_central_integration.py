import csv
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
EXPECTED_IDS = [
    "KANMU-001", "KANMU-002", "KANMU-003", "KANMU-004", "KANMU-005",
    "KANMU-006", "KANMU-007", "KANMU-008", "KANMU-009", "KANMU-010",
    "KANMU-011", "KANMU-012",
    *[f"JI-{number:03d}" for number in range(1, 26)],
]


class KanmuJiCentralIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with LEXICON.open(encoding="utf-8", newline="") as stream:
            cls.rows = list(csv.DictReader(stream, delimiter=";"))
        cls.by_id = {row["id"]: row for row in cls.rows}

    def test_all_37_source_identifiers_are_in_the_central_lexicon(self):
        for source_id in EXPECTED_IDS:
            with self.subTest(source_id=source_id):
                matches = [
                    row for row in self.rows
                    if f"Dossier KANMU-JI — {source_id};" in row["source"]
                ]
                self.assertEqual(len(matches), 1, f"{source_id} must be represented exactly once")


    def test_kanmu_003_original_metadata_remain_preserved(self):
        row = self.by_id["SNK-RES-0365"]
        self.assertIn("Dossier KANMU-JI — KANMU-003;", row["source"])
        # Preserve the prevalidation metadata in the original documentary note.
        metadata = row["exemple_original"]
        self.assertIn("statut original :", metadata)
        self.assertIn("Métadonnées originales KANMU-JI:", metadata)
        self.assertRegex(metadata, r"variété source = .+; production_eligible = false")
        self.assertIn("audio_merge_eligible = false; decision = null.", metadata)

    def test_new_records_remain_review_only(self):
        expected = {
            "SNK-RES-0433": "a_clarifier",
            "SNK-RES-0434": "a_clarifier",
            "SNK-RES-0435": "a_clarifier",
            "SNK-RES-0436": "a_clarifier",
            "SNK-RES-0437": "a_verifier",
            "SNK-RES-0438": "a_clarifier",
            "SNK-RES-0439": "a_clarifier",
            "SNK-RES-0440": "a_clarifier",
            "SNK-RES-0441": "a_clarifier",
            "SNK-RES-0442": "a_clarifier",
            "SNK-RES-0443": "a_clarifier",
            "SNK-RES-0444": "a_clarifier",
            "SNK-RES-0445": "a_clarifier",
            "SNK-RES-0446": "a_verifier",
            "SNK-RES-0447": "a_clarifier",
        }
        for entry_id, status in expected.items():
            with self.subTest(entry_id=entry_id):
                row = self.by_id[entry_id]
                self.assertEqual(row["statut"], status)
                self.assertEqual(row["definition_statut"], status)
                self.assertIn("Ne constitue pas une validation", row["definition"])

    def test_unestablished_meanings_are_not_filled_in(self):
        for entry_id in ("SNK-RES-0435", "SNK-RES-0441"):
            with self.subTest(entry_id=entry_id):
                row = self.by_id[entry_id]
                self.assertEqual(row["francais"], "")
                self.assertEqual(row["english"], "")
                if entry_id == "SNK-RES-0435":
                    self.assertIn("forme associée à ɲugu", row["definition"])
                    self.assertIn("Synonymie non confirmée", row["definition"])
                else:
                    self.assertIn("sens non établi", row["definition"].lower())

    def test_conflicting_senses_and_homonyms_remain_distinct(self):
        kanme = [row for row in self.rows if row["soninke"] == "kanme"]
        self.assertEqual(len(kanme), 2)
        self.assertTrue(any("pluie, ciel" in row["francais"] for row in kanme))
        self.assertTrue(any("sens divergents" in row["francais"] for row in kanme))

        xaare = [row for row in self.rows if row["soninke"].casefold() == "xaare"]
        self.assertTrue(any("mare" in row["francais"] for row in xaare))
        self.assertTrue(any("karité" in row["francais"] for row in xaare))

        self.assertTrue(any(row["soninke"] == "xaso" and row["francais"] == "mois, lune" for row in self.rows))
        self.assertTrue(any(row["soninke"] == "qaso" and row["francais"] == "lune" for row in self.rows))
        ji_batte = self.by_id["SNK-RES-0108"]
        self.assertEqual(ji_batte["francais"], "cultures de décrue")
        self.assertIn("JI-023", ji_batte["source"])
        self.assertIn("trace d’eau", ji_batte["definition"])

        self.assertTrue(any(row["soninke"] == "ɲugu" for row in self.rows))
        self.assertFalse(any(row["soninke"] == "ñugu" and "KANMU-008" in row["source"] for row in self.rows))

    def test_existing_referent_and_source_statuses_are_not_promoted_or_replaced(self):
        self.assertEqual(self.by_id["SNK-LEX-3022"]["statut"], "valide_par_referent_linguistique")
        self.assertEqual(self.by_id["SNK-LEX-4029"]["statut"], "source_externe_a_verifier")
        self.assertEqual(self.by_id["SNK-LEX-4029"]["soninke"], "ɲugu")
        self.assertEqual(self.by_id["SNK-LEX-0766"]["statut"], "source_externe_a_verifier;valide_par_referent")


if __name__ == "__main__":
    unittest.main()
