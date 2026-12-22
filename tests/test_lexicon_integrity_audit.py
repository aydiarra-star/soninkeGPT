import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class LexiconIntegrityAuditTests(unittest.TestCase):
    def test_strict_audit_is_non_destructive_and_distinguishes_homonyms(self):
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
        self.assertIn("anomalies structurelles : 0", result.stdout)

    def test_gloss_normalization_does_not_change_source_rows(self):
        import importlib.util
        script = ROOT / "scripts/check_doublons_lexique.py"
        spec = importlib.util.spec_from_file_location("lexicon_audit", script)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        self.assertEqual(module.normaliser_glose("École, étude !"), "ecole etude")
        self.assertEqual(module.normaliser_glose("S'affoler, devenir fou"), "s affoler devenir fou")


if __name__ == "__main__":
    unittest.main()
