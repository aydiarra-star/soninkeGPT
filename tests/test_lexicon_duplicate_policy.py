import unittest

from scripts.check_doublons_lexique import (
    BATCH_SOURCE,
    analyser_lignes,
    cle,
    confirmation_ou_homonymie_validee,
)


class LexiconDuplicatePolicyTests(unittest.TestCase):
    def row(self, identifier, word, french, status="candidat_a_verifier", source=""):
        return {
            "id": identifier,
            "soninke": word,
            "francais": french,
            "statut": status,
            "source": source,
            "variantes": "",
        }

    def test_soninke_diacritics_are_not_erased(self):
        self.assertNotEqual(cle("ńké"), cle("àkê"))
        self.assertNotEqual(cle("ñ"), cle("n"))
        self.assertNotEqual(cle("ŋ"), cle("n"))

    def test_same_unvalidated_sense_remains_a_blocking_duplicate(self):
        rows = [
            self.row("A", "wutu", "prendre"),
            self.row("B", "Wutu", "Prendre"),
        ]
        duplicates, _, confirmations = analyser_lignes(rows)
        self.assertEqual(len(duplicates), 1)
        self.assertEqual(confirmations, 0)

    def test_one_validated_batch_row_can_confirm_one_unvalidated_same_sense(self):
        rows = [
            self.row("A", "wutu", "prendre", "source_externe_a_verifier"),
            self.row(
                "B", "Wutu", "Prendre", "valide_par_referent_linguistique", BATCH_SOURCE
            ),
        ]
        duplicates, _, confirmations = analyser_lignes(rows)
        self.assertEqual(duplicates, [])
        self.assertEqual(confirmations, 1)

    def test_validated_distinct_senses_are_preserved_as_homonyms(self):
        rows = [
            self.row(
                "A", "Ta", "Membre inférieur, jambe + pied",
                "valide_par_referent_linguistique", BATCH_SOURCE
            ),
            self.row(
                "B", "Ta", "Une fois",
                "valide_par_referent_linguistique", BATCH_SOURCE
            ),
        ]
        duplicates, _, confirmations = analyser_lignes(rows)
        self.assertEqual(duplicates, [])
        self.assertEqual(confirmations, 1)

    def test_repeated_same_sense_inside_approved_batch_still_fails(self):
        rows = [
            self.row(
                "A", "Wuru", "Courir",
                "valide_par_referent_linguistique", BATCH_SOURCE
            ),
            self.row(
                "B", "Wuru", "Courir",
                "valide_par_referent_linguistique", BATCH_SOURCE
            ),
        ]
        duplicates, _, confirmations = analyser_lignes(rows)
        self.assertEqual(len(duplicates), 1)
        self.assertEqual(confirmations, 0)

    def test_repeated_variant_on_same_row_is_not_counted_as_second_entry(self):
        rows = [
            self.row("A", "tu", "connaître", "source_externe_a_verifier"),
            self.row(
                "B", "Tu", "Savoir, connaître",
                "valide_par_referent_linguistique", BATCH_SOURCE
            ),
        ]
        rows[1]["variantes"] = "tu"
        duplicates, _, confirmations = analyser_lignes(rows)
        self.assertEqual(duplicates, [])
        self.assertEqual(confirmations, 1)

    def test_real_main_lexicon_passes_strict_duplicate_analysis(self):
        import csv
        from pathlib import Path

        lexicon = Path(__file__).resolve().parents[1] / "data/source/lexique-soninke-fr-base.csv"
        with lexicon.open(encoding="utf-8", newline="") as stream:
            rows = list(csv.DictReader(stream, delimiter=";"))
        duplicates, _, _ = analyser_lignes(rows)
        self.assertEqual(
            duplicates, [],
            "Le lexique réellement publié doit passer le contrôle strict sans doublon non résolu",
        )

    def test_multiple_old_duplicates_are_not_hidden_by_one_approval(self):
        rows = [
            self.row("A", "wuru", "courir", "source_externe_a_verifier"),
            self.row("B", "wuru", "courir", "source_externe_a_verifier"),
            self.row(
                "C", "Wuru", "Courir",
                "valide_par_referent_linguistique", BATCH_SOURCE
            ),
        ]
        duplicates, _, confirmations = analyser_lignes(rows)
        self.assertEqual(len(duplicates), 1)
        self.assertEqual(confirmations, 0)


if __name__ == "__main__":
    unittest.main()
