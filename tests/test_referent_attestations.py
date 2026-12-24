import csv
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
CANDIDATES = ROOT / "data/candidates/attestations-referent-2026-12-24.csv"
REPORT = ROOT / "data/source/reports/attestation-referentielle-gacce-2026-12-24.md"
ACTIVE = ROOT / "data/source/lexique-soninke-fr-base.csv"


class ReferentAttestationTests(unittest.TestCase):
    def test_gacce_is_preserved_as_confirmed_non_active_candidate(self):
        with CANDIDATES.open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle, delimiter=";"))

        self.assertEqual(len(rows), 1)
        row = rows[0]
        self.assertEqual(row["candidate_id"], "OWNER-ATT-2026-12-24-001")
        self.assertEqual(row["soninke"], "gàccê")
        self.assertEqual(row["francais"], "honte")
        self.assertEqual(row["validation"], "confirme_par_referent_dans_conversation")
        self.assertEqual(row["statut_integration"], "candidate_confirmee_non_active")
        self.assertIn("ne suffit pas", row["note"])

    def test_gacce_is_active_without_replacing_existing_gace(self):
        with ACTIVE.open(encoding="utf-8-sig", newline="") as handle:
            active_rows = list(csv.DictReader(handle, delimiter=";"))
        matching = [r for r in active_rows if r.get("id") == "SNK-LEX-2282"]
        self.assertEqual(len(matching), 1)
        self.assertEqual(matching[0]["soninke"], "gace")
        gacce = [r for r in active_rows if r.get("soninke") == "gàccê"]
        self.assertEqual(len(gacce), 1)
        self.assertIn("honte", gacce[0]["francais"].lower())
        self.assertIn("respect", gacce[0]["francais"].lower())

    def test_report_documents_limits_of_attestation(self):
        report = REPORT.read_text(encoding="utf-8")
        self.assertIn("`gàccê`", report)
        self.assertIn("non intégrée au lexique actif", report)
        self.assertIn("Aucune licence tierce", report)
        self.assertIn("Aucun audio", report)


if __name__ == "__main__":
    unittest.main()
