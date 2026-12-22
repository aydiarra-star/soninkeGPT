import importlib.util
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/check_doublons_lexique.py"


def load_audit_module():
    spec = importlib.util.spec_from_file_location("lexicon_integrity_audit", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class LexiconIntegrityAuditTests(unittest.TestCase):
    def test_strict_audit_allows_only_documented_archive_repetitions(self):
        result = subprocess.run(
            [sys.executable, "scripts/check_doublons_lexique.py", "--strict"],
            cwd=ROOT, capture_output=True, text=True, check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        # L'allowlist a 23 lignes, mais « ti » contient aussi un sens distinct ;
        # l'audit compte uniquement les 22 groupes de répétitions strictement identiques.
        self.assertIn("répétitions identiques archivées et autorisées : 22", result.stdout)
        self.assertIn("répétitions identiques non autorisées : 0", result.stdout)
        self.assertIn("homonymes conservés", result.stdout)
        self.assertIn("anomalies structurelles : 0", result.stdout)

    def test_new_identical_headword_and_gloss_is_not_allowlisted(self):
        module = load_audit_module()
        cle = lambda value: str(value or "").strip().casefold()
        rows = [
            {"id":"A-1","soninke":"testword","francais":"sens identique","variantes":""},
            {"id":"A-2","soninke":"testword","francais":"sens identique","variantes":""},
        ]
        allowed, rejected, homonyms, renvois, errors = module.auditer(rows, cle, set())
        self.assertEqual(allowed, [])
        self.assertEqual(len(rejected), 1)
        self.assertEqual(homonyms, [])
        self.assertEqual(errors, [])

    def test_distinct_glosses_are_reported_as_homonyms_not_duplicates(self):
        module = load_audit_module()
        cle = lambda value: str(value or "").strip().casefold()
        rows = [
            {"id":"A-1","soninke":"testword","francais":"construire","variantes":""},
            {"id":"A-2","soninke":"testword","francais":"bâtir","variantes":""},
        ]
        allowed, rejected, homonyms, renvois, errors = module.auditer(rows, cle, set())
        self.assertEqual(allowed, [])
        self.assertEqual(rejected, [])
        self.assertEqual(len(homonyms), 1)
        self.assertEqual(errors, [])

    def test_gloss_normalization_does_not_change_source_rows(self):
        module = load_audit_module()
        self.assertEqual(module.normaliser_glose("École, étude !"), "ecole etude")
        self.assertEqual(module.normaliser_glose("S'affoler, devenir fou"), "s affoler devenir fou")
        self.assertNotEqual(module.normaliser_glose("niño"), module.normaliser_glose("nino"),
            "Le tilde de ñ ne doit pas être effacé pendant l'audit des gloses")


if __name__ == "__main__":
    unittest.main()
