import csv
import unittest
from pathlib import Path

EXPECTED = {
    "cúcúhú": "Arroser, asperger",
    "gúrúmú": "Courber",
    "gúrúsú": "Égrener le coton",
    "kásáhó": "Devenir énorme, épais",
    "kókkóhí": "Devenir léger, faible",
    "kólóncé": "Se mélanger",
    "kólóncó": "Mélanger",
    "kórósí": "Éplucher, écosser",
    "léhétó": "S’aplatir",
    "lénmáanó": "Devenir tout petit",
    "márásó": "Devenir amer",
    "mínáaxó": "Devenir brumeux",
    "náxáhà": "Assurer la subsistance, prendre en charge",
    "náxándá": "Remplir à moitié",
    "náxálí": "Se réjouir",
    "nóxólí": "Chatouiller",
    "ñáláxú": "Briller",
    "qáxásó": "Devenir amer",
    "qííríndí": "Ronfler",
    "qórótí": "Être pressé",
    "qúntúrú": "Enfler, cailler",
    "ságárá": "Ramasser",
    "ságáré": "Ramasser (emploi intransitif)",
    "ságátá": "Rejoindre",
    "séxétó": "Devenir pointu",
    "téhétó": "Devenir large, épais",
    "télénnó": "Devenir droit",
    "tólónqó": "Broyer",
    "tórómí": "Tordre",
    "gàccê": "Respect ; honte (deux validations explicites successives à conserver)",
    "gìkkê": "Piquet",
    "gòppê": "Épervier",
    "hàarê": "Envoyé, prophète, message",
    "hàllê": "Fil de coton",
    "hànkâ": "Force, pouvoir, autorités",
    "hànnê": "Fleuve",
    "hàrâ": "Bas-fond inondable",
    "hèenê": "Crème du lait",
    "hìitê": "Teigne",
    "hìnkû": "Cécité",
    "hòndê": "Bouillie de granulés de farine de mil",
    "hùlê": "Flûte",
    "hùnê": "Jumeau",
    "hùrê": "Cadavre, défunt",
    "hûtô": "Couscous",
    "hùttê": "Transpiration",
    "hùuñê": "Insecte",
}

VERBS = set(EXPECTED) - {"gàccê", "gìkkê", "gòppê", "hàarê", "hàllê", "hànkâ", "hànnê", "hàrâ", "hèenê", "hìitê", "hìnkû", "hòndê", "hùlê", "hùnê", "hùrê", "hûtô", "hùttê", "hùuñê"}

class TestValidatedLexiconReintegration(unittest.TestCase):
    def test_all_owner_confirmed_forms_are_active_and_searchable_source(self):
        path = Path("data/source/lexique-soninke-fr-base.csv")
        with path.open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle, delimiter=";"))
        by_form = {}
        for row in rows:
            by_form.setdefault(row["soninke"], []).append(row)
        for form, gloss in EXPECTED.items():
            matches = by_form.get(form, [])
            self.assertEqual(len(matches), 1, f"{form}: exactly one active row")
            row = matches[0]
            self.assertEqual(row["francais"], gloss, form)
            self.assertEqual(row["statut"], "valide_par_referent_linguistique", form)
            self.assertEqual(row["categorie"], "verbe" if form in VERBS else "nom", form)
        self.assertEqual(len(EXPECTED), 47)

    def test_gacce_is_not_merged_with_gace(self):
        with Path("data/source/lexique-soninke-fr-base.csv").open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle, delimiter=";"))
        self.assertTrue(any(r["soninke"] == "gace" for r in rows))
        self.assertTrue(any(r["soninke"] == "gàccê" for r in rows))
