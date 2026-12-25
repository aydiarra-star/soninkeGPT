import unittest

from scripts.check_english_lexicon import changed_lexical_ids, validate_changes, validate_source_changes


def row(record_id="SNK-NEW-1", soninke="test", francais="essai", variantes="", english="test"):
    return {"id": record_id, "soninke": soninke, "francais": francais,
            "variantes": variantes, "english": english}


def approval(r, status="verified"):
    return {
        "status": status, "soninke": r["soninke"], "french": r["francais"],
        "variants": r["variantes"], "english": r["english"],
        "reviewer": "bilingual-reviewer", "reviewed_at": "2026-12-25",
        "review_method": "human",
    }


class EnglishLexiconGateTests(unittest.TestCase):
    def test_existing_legacy_rows_are_not_retroactively_blocked(self):
        old = row("SNK-OLD", english="")
        self.assertEqual(validate_changes([old], [old], {"entries": {}}), [])

    def test_new_entry_requires_english(self):
        new = row(english="")
        errors = validate_changes([], [new], {"entries": {}})
        self.assertTrue(any("english vide" in error for error in errors))

    def test_new_entry_requires_human_verified_status(self):
        new = row()
        errors = validate_changes([], [new], {"entries": {new["id"]: approval(new, "needs_review")}})
        self.assertTrue(any("needs_review" in error for error in errors))

    def test_matching_human_verified_entry_passes(self):
        new = row()
        self.assertEqual(validate_changes([], [new], {"entries": {new["id"]: approval(new)}}), [])

    def test_stale_approval_does_not_pass_after_variant_change(self):
        old = row()
        changed = row(variantes="testa")
        errors = validate_changes([old], [changed], {"entries": {changed["id"]: approval(old)}})
        self.assertTrue(any("obsolète" in error for error in errors))

    def test_english_change_requires_new_matching_approval(self):
        old = row()
        changed = row(english="trial")
        errors = validate_changes([old], [changed], {"entries": {changed["id"]: approval(old)}})
        self.assertTrue(any("obsolète" in error for error in errors))

    def test_variant_change_is_detected(self):
        old = row()
        changed = row(variantes="testa")
        self.assertEqual(changed_lexical_ids([old], [changed]), [old["id"]])

    def test_duplicate_ids_fail_closed(self):
        duplicate = row()
        with self.assertRaises(ValueError):
            changed_lexical_ids([], [duplicate, duplicate])

    def test_deleting_active_entry_is_blocked(self):
        old = row("SNK-OLD")
        errors = validate_changes([old], [], {"entries": {}})
        self.assertTrue(any("suppression du lexique actif interdite" in error for error in errors))

    def test_validated_source_legacy_rows_are_not_retroactively_blocked(self):
        old = "id;soninke;francais;variantes;english\\nA;ka;maison;;\\n"
        self.assertEqual(validate_source_changes("data/source/validated.csv", old, old, {}), [])

    def test_new_validated_source_row_requires_english(self):
        base = "id;soninke;francais;variantes;english\\n"
        current = base + "B;ta;pied;;\\n"
        errors = validate_source_changes("data/source/validated.csv", base, current, {})
        self.assertTrue(any("traduction anglaise absente" in error for error in errors))

    def test_new_validated_source_row_requires_matching_human_review(self):
        path = "data/source/validated.csv"
        base = "id;soninke;francais;variantes;english\\n"
        current = base + "B;ta;pied;;foot\\n"
        approval = {
            "status": "verified", "soninke": "ta", "french": "pied",
            "variants": "", "english": "foot", "reviewer": "bilingual-reviewer",
            "reviewed_at": "2026-12-25", "review_method": "human",
        }
        self.assertEqual(validate_source_changes(path, base, current, {f"{path}::B": approval}), [])

    def test_validated_source_variant_change_needs_new_review(self):
        path = "data/source/validated.csv"
        base = "id;soninke;francais;variantes;english\\nA;ka;maison;;house\\n"
        current = "id;soninke;francais;variantes;english\\nA;ka;maison;kaa;house\\n"
        errors = validate_source_changes(path, base, current, {})
        self.assertTrue(any("fiche de vérification anglaise humaine absente" in error for error in errors))

    def test_deleting_validated_source_row_is_blocked(self):
        path = "data/source/validated.csv"
        base = "id;soninke;francais;variantes;english\\nA;ka;maison;;house\\n"
        current = "id;soninke;francais;variantes;english\\n"
        errors = validate_source_changes(path, base, current, {})
        self.assertTrue(any("suppression d'une entrée validée interdite" in error for error in errors))

    def test_new_validated_json_proverb_requires_english_review(self):
        path = "data/source/validated.json"
        base = '{"proverbs":[{"soninke":"x","french":"sens"}]}'
        current = '{"proverbs":[{"soninke":"x","french":"sens"},{"soninke":"y","french":"autre sens"}]}'
        errors = validate_source_changes(path, base, current, {})
        self.assertTrue(any("traduction anglaise absente" in error for error in errors))

    def test_new_validated_json_record_without_french_gloss_is_blocked(self):
        path = "data/source/validated.json"
        base = '{"proverbs":[{"soninke":"x","french":"sens"}]}'
        current = '{"proverbs":[{"soninke":"x","french":"sens"},{"soninke":"y","continuation":"pending"}]}'
        errors = validate_source_changes(path, base, current, {})
        self.assertTrue(any("glose française absente" in error for error in errors))

    def test_nonempty_row_without_id_fails_closed(self):
        with self.assertRaises(ValueError):
            changed_lexical_ids([], [{"id": "", "soninke": "new", "francais": "nouveau"}])

    def test_invalid_review_date_does_not_pass(self):
        new = row()
        record = approval(new)
        record["reviewed_at"] = "yesterday"
        errors = validate_changes([], [new], {"entries": {new["id"]: record}})
        self.assertTrue(any("date ISO" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
