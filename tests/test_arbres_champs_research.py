from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
DOCUMENT = ROOT / "docs" / "GROUPE-LEXICAL-ARBRES-CHAMPS.md"


class ResearchDocumentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.content = DOCUMENT.read_text(encoding="utf-8")

    def test_document_is_present_and_substantial(self):
        self.assertGreater(len(self.content), 100_000)

    def test_markdown_headings_are_unique(self):
        headings = re.findall(r"^#{1,6}\\s+(.+)$", self.content, flags=re.MULTILINE)
        self.assertTrue(headings)
        self.assertEqual(len(headings), len(set(headings)), "Duplicate headings can break navigation")

    def test_gelle_local_calendar_is_explicit_and_unextrapolated(self):
        match = re.search(r"^### BE16[\\s\\S]*?(?=^### BE17|\\Z)", self.content, flags=re.MULTILINE)
        self.assertIsNotNone(match, "BE16 local gellé testimony is missing")
        section = match.group(0)
        for required in ("\u0060gellé\u0060", "*Hyphaene thebaica*", "Bakel / Gajaaga",
                         "pendant la saison sèche et après l’hivernage",
                         "sans fournir de mois précis", "ne pas convertir cette observation"):
            self.assertIn(required, section)

    def test_comparative_calendar_is_separate_from_local_testimony(self):
        match = re.search(r"^### BE15[\\s\\S]*?(?=^### BE16|\\Z)", self.content, flags=re.MULTILINE)
        self.assertIsNotNone(match, "BE15 comparative calendar is missing")
        section = match.group(0)
        self.assertIn("Niger", section)
        self.assertIn("Soudan", section)
        self.assertIn("Mali", section)
        self.assertIn("Bakel", section)

    def test_external_references_use_https(self):
        self.assertNotRegex(self.content, r"\\]\\(http://")
        self.assertGreaterEqual(len(re.findall(r"https://", self.content)), 10)


if __name__ == "__main__":
    unittest.main()
