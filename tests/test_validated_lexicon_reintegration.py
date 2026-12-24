import csv
import unittest
from pathlib import Path

FORMS = {
    "cúcúhú",
    "gúrúmú",
    "gúrúsú",
    "kásáhó",
    "kókkóhí",
    "kólóncé",
    "kólóncó",
    "kórósí",
    "léhétó",
    "lénmáanó",
    "márásó",
    "mínáaxó",
    "náxáhà",
    "náxándá",
    "náxálí",
    "nóxólí",
    "ñáláxú",
    "qáxásó",
    "qííríndí",
    "qórótí",
    "qúntúrú",
    "ságárá",
    "ságáré",
    "ságátá",
    "séxétó",
    "téhétó",
    "télénnó",
    "tólónqó",
    "tórómí",
    "gàccê",
}

class TestValidatedLexiconQuarantine(unittest.TestCase):
    def test_user_confirmed_forms_are_not_active_until_rights_and_independent_review(self):
        path = Path("data/source/lexique-soninke-fr-base.csv")
        with path.open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle, delimiter=";"))
        active_forms = {row["soninke"] for row in rows}
        for form in FORMS:
            self.assertNotIn(form, active_forms, f"{form} must remain quarantined")
        self.assertEqual(len(FORMS), 30)
