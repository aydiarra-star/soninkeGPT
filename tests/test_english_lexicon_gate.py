import json
import unittest
from scripts.validate_english_lexicon import validate

BASE = "id;soninke;francais;variantes;english\nA;daga;aller;;go\n"
HEAD = "id;soninke;francais;variantes;english\nA;daga;aller;;go\nB;ri;venir;;come\n"

class EnglishLexiconGateTests(unittest.TestCase):
    def test_new_entry_requires_explicit_validated_english(self):
        changed, errors = validate(BASE, HEAD, "{}")
        self.assertEqual(changed, ["B"])
        self.assertTrue(any("statut anglais" in error for error in errors))

    def test_new_entry_passes_only_when_english_matches_validated_register(self):
        register = json.dumps({"B": {"status": "validated", "english": "come"}})
        changed, errors = validate(BASE, HEAD, register)
        self.assertEqual(changed, ["B"])
        self.assertEqual(errors, [])

    def test_modified_variant_also_requires_english_validation(self):
        edited = HEAD.replace("ri;venir;;come", "ri;venir;rii;come")
        register = json.dumps({"B": {"status": "needs_review", "english": "come"}})
        _, errors = validate(BASE, edited, register)
        self.assertTrue(errors)

    def test_unmodified_legacy_rows_are_not_blocked(self):
        changed, errors = validate(BASE, BASE, "{}")
        self.assertEqual(changed, [])
        self.assertEqual(errors, [])

    def test_blank_id_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "identifiant lexical vide"):
            validate(BASE, "id;soninke;francais;variantes;english\\n;mot;mot;;;\\n", "{}")

    def test_duplicate_id_is_rejected_instead_of_overwriting(self):
        duplicate = "id;soninke;francais;variantes;english\\nA;daga;aller;;go\\nA;ri;venir;;come\\n"
        with self.assertRaisesRegex(ValueError, "identifiant lexical dupliqué A"):
            validate(BASE, duplicate, "{}")

if __name__ == "__main__":
    unittest.main()
