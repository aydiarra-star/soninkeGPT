import unittest

from scripts.check_english_lexicon import changed_lexical_ids, validate_changes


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
