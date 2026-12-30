import csv
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
EXPECTED = {
    "SNK-LEX-0201": "ransom",
    "SNK-LEX-0202": "a variety of thorny acacia",
    "SNK-LEX-0203": "a type of European fabric; percale",
    "SNK-LEX-0205": "boiled millet or maize",
    "SNK-LEX-0206": "dove; a variety of turtledove; a variety of fish",
    "SNK-LEX-0207": "exit; departure",
    "SNK-LEX-0208": "toad",
    "SNK-LEX-0209": "G-string; (women's) loincloth",
    "SNK-LEX-0210": "beam; crosspiece; clavicle",
    "SNK-LEX-0211": "at someone's place; toward; side; party",
    "SNK-LEX-0212": "trap; mound of earth pushed up by germinating plants",
    "SNK-LEX-0213": "to bless; to reward; divine reward; divine grace; blessing; offering / ungrateful",
    "SNK-LEX-0214": "blessing; prosperity; protection; strength",
    "SNK-LEX-0215": "size; pride; haughty; arrogant",
    "SNK-LEX-0216": "to fish for fry (small fish); a fry fishing net",
    "SNK-LEX-0217": "branding iron; metal mold for printing leather or branding cattle; grilling rack / metal mold; branding iron; grilling rack",
    "SNK-LEX-0218": "riverbank beach; bathing place; meeting place for settling matters (figurative) / riverbank beach where people wash; place where people gather to settle their affairs (figurative)",
    "SNK-LEX-0219": "small street; alley; vestibule",
    "SNK-LEX-0220": "death; the state of being spoiled or broken down",
    "SNK-LEX-0221": "to be spoiled; a person with a mental illness",
    "SNK-LEX-0222": "a variety of bird; doe; pig",
    "SNK-LEX-0223": "pile of banco (mud building material); fetish buried during construction",
    "SNK-LEX-0224": "to urinate; urine",
    "SNK-LEX-0225": "south; traditional name for the region south of the Upper Senegal River",
    "SNK-LEX-0226": "to be outdated; to be out of fashion; to assault; to bother; to provoke; to tease / bexu",
    "SNK-LEX-0227": "to lie face down; to overturn; to cause to overturn",
    "SNK-LEX-0228": "to push; to come about; to be realized; to come out; to make something come out; to remove; to subtract / bukku",
    "SNK-LEX-0229": "to go bad; to spoil; to destroy; to ruin",
    "SNK-LEX-0230": "to return a purchased item to the seller; to set aside part of a meal; to reduce; to unstitch",
    "SNK-LEX-0231": "to erase; to wipe out; to destroy; to eliminate; to cross out; to sow / buruxu",
}

class EnglishGlossBatch0201To0231Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with LEXICON.open(encoding="utf-8-sig", newline="") as stream:
            cls.rows = {row["id"]: row for row in csv.DictReader(stream, delimiter=";")}

    def test_exact_batch_and_english_glosses(self):
        for entry_id, expected in EXPECTED.items():
            with self.subTest(entry_id=entry_id):
                row = self.rows[entry_id]
                self.assertEqual(row["english"], expected)
                self.assertTrue(row["francais"].strip())

    def test_candidates_are_not_marked_as_new_soninke_validation(self):
        for entry_id in EXPECTED:
            with self.subTest(entry_id=entry_id):
                row = self.rows[entry_id]
                self.assertIn("translation candidate only", row["definition"])
                expected_status = (
                    "valide_par_referent;candidat_dictionnaire_a_verifier"
                    if entry_id in {"SNK-LEX-0213", "SNK-LEX-0217", "SNK-LEX-0218", "SNK-LEX-0226", "SNK-LEX-0228", "SNK-LEX-0231"}
                    else "valide_par_referent"
                )
                self.assertEqual(row["statut"], expected_status)

if __name__ == "__main__":
    unittest.main()
