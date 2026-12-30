#!/usr/bin/env python3
"""Génère data/grammaire/grammar-retrieval.json depuis data/grammaire/soninke.yaml.

Source grammaticale canonique : soninke.yaml (décision Phase 2).
grammar-retrieval.json est une projection générée : ne pas la modifier à la main.

Chaque règle projetée porte un statut explicite :
- « validated » : construction confirmée dans la source (commentaires YAML
  « confirmé », exemples du référent, paradigmes validés) ;
- « partially_validated » : construction documentée avec une limite explicite
  (ex. initiales n/p/l à confirmer pour la particule) ;
- « documented » : fait documenté sans autorisation de génération fiable
  (ex. la formation du gérondif exige une forme attestée dans le lexique).

Le builder échoue si soninke.yaml contient des clés dupliquées dans `temps`
ou si une règle projetée référence une clé absente de la source canonique.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
YAML_PATH = ROOT / "data" / "grammaire" / "soninke.yaml"
OUTPUT_PATH = ROOT / "data" / "grammaire" / "grammar-retrieval.json"
ALLOWED_STATUSES = {"validated", "partially_validated", "documented"}

# Réconciliation explicite YAML <-> règles de récupération préexistantes.
# Les textes (faits/exemples) des 11 premières règles sont repris sans
# modification depuis l'ancien grammar-retrieval.json afin de préserver les
# constructions déjà confirmées ; seuls status/provenance/source_keys sont
# ajoutés. Les deux dernières règles rendent explicites des constructions
# déjà codées en dur dans app.js (past intransitif, forme inaccomplie).
RULES: list[dict] = [
    {
        "id": "pronoun-series",
        "title": "Séries de pronoms personnels",
        "terms": ["pronom", "pronoms", "personne", "personnels", "sujet", "je", "tu", "il", "elle", "nous", "vous", "ils", "elles"],
        "facts": [
            "Deux séries sont distinguées : longue et diminutive.",
            "Série longue : nke (1sg), anke (2sg), ake (3sg), oku (1pl), xaku (2pl), iku (3pl).",
            "Série diminutive : n (1sg), an (2sg), a (3sg), o (1pl), xa (2pl), i (3pl).",
            "Les pronoms diminutifs ne prennent jamais la particule.",
        ],
        "examples": [],
        "status": "validated",
        "provenance": "soninke.yaml#pronoms ; data/source/pronoms-personnels-valides-2026-10-25.csv",
        "source_keys": ["pronoms"],
    },
    {
        "id": "subject-particles",
        "title": "Particules liées au sujet",
        "terms": ["particule", "particules", "initiale", "consonne", "préfixe", "sujet"],
        "facts": [
            "Seuls les pronoms anke, ake, xaku et iku prennent la particule ; nke et oku ne la prennent pas.",
            "La particule se colle au mot qui suit le pronom : au verbe au passé ou au marqueur au futur.",
            "Pour b, f et m : m' ; pour r : l' ; pour w : ŋ'.",
            "La forme par défaut est n'.",
            "Les initiales n, p et l restent à confirmer : leur forme exacte n'est pas confirmée.",
        ],
        "examples": ["anke m'fayi rini daga", "anke l'rini daga", "ŋ'wori"],
        "status": "partially_validated",
        "provenance": "soninke.yaml#particules (initiales n, p, l explicitement a_confirmer)",
        "source_keys": ["particules"],
    },
    {
        "id": "ongoing-yi",
        "title": "Action en cours avec yi",
        "terms": ["action", "cours", "présent", "progressif", "progressive", "yi"],
        "facts": [
            "La construction d'action en cours utilise le marqueur yi.",
            "Avec les pronoms longs concernés, la particule peut se placer sur yi ; les pronoms diminutifs ne prennent pas la particule.",
            "Dans un récit au passé, la même forme peut se lire « il était en train de », selon le contexte.",
        ],
        "examples": ["nke yi yigene", "a yi terene", "anke n'yi terene", "ma-ma yi taxunu"],
        "status": "validated",
        "provenance": "soninke.yaml#temps.en_cours et temps.en_cours_objet (exemples confirmés)",
        "source_keys": ["en_cours", "en_cours_objet"],
    },
    {
        "id": "ongoing-variants",
        "title": "Variantes de l'action en cours",
        "terms": ["action", "cours", "wa", "fayi", "watia", "variante", "équivalent", "progressif"],
        "facts": [
            "Les données confirment les marqueurs wa, yi et fayi pour l'action en cours.",
            "Les formes en wa et fayi sont aussi documentées avec objet.",
            "La forme progressive_watia utilise fayi avec le suffixe watia, qui insiste sur le moment : « là, maintenant ».",
        ],
        "examples": ["xoxone ke wa yigene", "a fayi safandini", "nke fayi maro yigane", "anke m'fayi dagana watia"],
        "status": "validated",
        "provenance": "soninke.yaml#temps.en_cours_wa, en_cours_objet_wa, en_cours_fayi, en_cours_objet_fayi, progressive_watia",
        "source_keys": ["en_cours_wa", "en_cours_objet_wa", "en_cours_fayi", "en_cours_objet_fayi", "progressive_watia"],
    },
    {
        "id": "future-near",
        "title": "Futur proche",
        "terms": ["futur", "proche", "avenir", "temps", "yi", "rini"],
        "facts": [
            "Le futur proche est indiqué par le marqueur yi rini placé avant le verbe.",
            "Le fichier grammatical distingue ce futur proche du futur lointain, qui utilise rini seul.",
        ],
        "examples": [],
        "status": "validated",
        "provenance": "soninke.yaml#temps.future (yi rini)",
        "source_keys": ["future"],
    },
    {
        "id": "future-distant",
        "title": "Futur lointain",
        "terms": ["futur", "lointain", "avenir", "temps", "rini"],
        "facts": [
            "Le futur lointain utilise le marqueur rini avant le verbe.",
            "Pour les pronoms concernés, la particule se place sur le marqueur qui suit le pronom ; l'exemple fourni est anke l'rini daga.",
        ],
        "examples": ["nke rini daga", "anke l'rini daga"],
        "status": "validated",
        "provenance": "soninke.yaml#temps.future_lointain ; classes.regulier confirmé 2026-09-25",
        "source_keys": ["future_lointain"],
    },
    {
        "id": "past-object",
        "title": "Passé avec objet",
        "terms": ["passé", "accompli", "objet", "transitif", "di", "da", "conjugaison", "conjuguer", "pronoms", "personne", "sujet", "perfectif", "j'ai", "tu as", "il a", "nous avons", "vous avez", "ils ont"],
        "facts": [
            "Dans le modèle confirmé par le référent, da est un marqueur d'aspect perfectif dans une construction transitive ; ce n'est pas un verbe autonome signifiant « avoir » ni un auxiliaire possessif.",
            "Paradigme diminutif directement confirmé par le référent : N da (1sg), An da (2sg), A da (3sg), O da (1pl), Xa da (2pl), I da (3pl).",
            "Ces formes sujet + da correspondent en français au début « j'ai / tu as / il-elle a / nous avons / vous avez / ils-elles ont » d'une construction accomplie transitive ; elles appellent la suite de la phrase.",
            "Exemples complets confirmés par le référent : N da maro yiga = J'ai mangé du riz ; An da maro yiga = Tu as mangé du riz ; A da maro yiga = Il a mangé du riz ; O da maro yiga = Nous avons mangé du riz ; Xa da maro yiga = Vous avez mangé du riz ; I da maro yiga = Ils ont mangé du riz.",
            "Le corpus documentaire du projet atteste aussi la construction avec di. Ne pas déduire que da et di sont interchangeables dans tous les contextes au-delà des exemples confirmés.",
            "Dans l'écriture du référent, l'apostrophe de la variante n'da n'est pas obligatoire : N da reste la forme de référence et n'da maro yiga est une graphie acceptée, sans normalisation forcée.",
            "Pour le nom « riz », une source de Girier distingue maaro (indéfini/partitif : du riz) et maaron (défini : le riz). Le référent indique que l'article français est souvent sous-entendu dans son parler ; ne pas imposer maaron ni réécrire les exemples confirmés N da maro yiga.",
        ],
        "examples": ["N da maro yiga", "n'da maro yiga", "An da maro yiga", "A da maro yiga", "O da maro yiga", "Xa da maro yiga", "I da maro yiga", "ake n'di maro n'yiga"],
        "status": "validated",
        "provenance": "soninke.yaml#temps.past_object et temps.past_object_da (paradigme diminutif confirmé par le référent)",
        "source_keys": ["past_object", "past_object_da"],
    },
    {
        "id": "imperative",
        "title": "Impératif",
        "terms": ["impératif", "imperatif", "ordre", "demande", "négatif", "pluriel"],
        "facts": [
            "L'impératif simple est indiqué sans sujet explicite.",
            "L'impératif avec objet est également documenté sans sujet explicite.",
            "L'impératif négatif utilise le marqueur maxa.",
            "L'impératif pluriel est illustré par xa guiri.",
        ],
        "examples": ["taxu", "maro ke yiga", "ke kitabe wutu", "maxa daga", "xa guiri"],
        "status": "validated",
        "provenance": "soninke.yaml#temps.imperatif, imperatif_objet, imperatif_negatif, imperatif_pluriel ; classes.regulier (confirmé)",
        "source_keys": ["imperatif", "imperatif_objet", "imperatif_negatif", "imperatif_pluriel"],
    },
    {
        "id": "verb-negation",
        "title": "Négation verbale",
        "terms": ["négation", "negation", "négatif", "négative", "negatif", "negative", "ne", "pas", "futur", "passé", "temps", "marqueur", "n'ti", "n'taxa", "maxa", "non", "refus", "refuser"],
        "facts": [
            "L'impératif négatif utilise le marqueur maxa ; l'exemple confirmé est maxa daga.",
            "La négation du futur proche utilise le marqueur n'ti rini avant le verbe ; l'exemple confirmé est anke n'ti rini daga.",
            "Une variante confirmée utilise n'taxa rini ; l'exemple fourni est anke n'taxa rini daga.",
            "La construction de négation du passé est documentée avec maxa ; aucune forme supplémentaire n'est déduite.",
        ],
        "examples": ["maxa daga", "anke n'ti rini daga", "anke n'taxa rini daga"],
        "status": "partially_validated",
        "provenance": "soninke.yaml#temps.past_negative, future_negative, future_negative_ntaxa ; limite : past_negative diminutifs « généralement (retenu pour le moment) » dans classes.regulier",
        "source_keys": ["past_negative", "future_negative", "future_negative_ntaxa", "imperatif_negatif"],
    },
    {
        "id": "request-na",
        "title": "Demande avec le marqueur na",
        "terms": ["demande", "demander", "requête", "souhait", "na", "objet", "verbe", "action", "complement", "complément", "formuler", "politesse"],
        "facts": [
            "Le marqueur na est documenté pour exprimer une demande.",
            "L'exemple sans objet fourni est a na yige.",
            "Un autre exemple fourni est anke na n'sefe.",
            "La demande avec objet est documentée avec na ; l'exemple fourni est a na maro n'yiga.",
        ],
        "examples": ["a na yige", "anke na n'sefe", "a na maro n'yiga"],
        "status": "validated",
        "provenance": "soninke.yaml#temps.demande et demande_objet ; classes.regulier (douze pronoms validés 2026-09-25)",
        "source_keys": ["demande", "demande_objet"],
    },
    {
        "id": "imminent-action",
        "title": "Action imminente",
        "terms": ["imminent", "imminence", "sur", "point", "bientôt", "prochainement", "futur", "avenir", "action", "commencer", "débuter", "démarrer", "imminente"],
        "facts": [
            "La construction imminente est documentée avec le marqueur fayi rini placé avant le verbe.",
            "L'exemple confirmé fourni est nke fayi rini daga.",
            "Cette construction est distinguée du futur lointain, qui utilise rini seul, et du futur proche yi rini.",
        ],
        "examples": ["nke fayi rini daga"],
        "status": "validated",
        "provenance": "soninke.yaml#temps.imminent ; classes.regulier (douze pronoms validés 2026-09-25)",
        "source_keys": ["imminent"],
    },
    {
        "id": "past-intransitive",
        "title": "Passé intransitif",
        "terms": ["passé intransitif", "accompli intransitif", "sans objet"],
        "facts": [
            "Construction accomplie sans objet : marqueur null dans soninke.yaml (temps.past) ; la particule éventuelle suit la règle des pronoms concernés.",
            "Exemples attestés dans le corpus : « N daga » ; « Aké n'daga sakha lenki ».",
            "La particule n'est pas ajoutée pour les initiales n, p et l, dont la forme exacte reste à confirmer.",
        ],
        "examples": ["N daga", "Aké n'daga sakha lenki"],
        "status": "partially_validated",
        "provenance": "soninke.yaml#temps.past ; exemples préexistants SNK-GRM du lexique (app.js, avant Phase 2)",
        "source_keys": ["past"],
    },
    {
        "id": "imperfective-form",
        "title": "Forme inaccomplie (gérondif)",
        "terms": ["gérondif", "gerondif", "forme inaccomplie"],
        "facts": [
            "Les classes de conjugaison de soninke.yaml utilisent la forme {gerondif} ou {gerondif_objet} attestée pour chaque verbe.",
            "Aucun suffixe n'est ajouté automatiquement par SoninkeGPT : sans forme inaccomplie attestée dans le lexique, la construction est refusée.",
        ],
        "examples": ["dagana", "yigene", "rini"],
        "status": "documented",
        "provenance": "soninke.yaml#classes.regulier (forme {gerondif}) ; entrées verbe_gerondif du lexique central",
        "source_keys": ["classes.regulier.conjugaison.en_cours"],
    },
]


def parse_temps_keys(text: str) -> tuple[list[str], list[str]]:
    """Extrait les clés de premier niveau sous `temps:` et signale les doublons."""
    keys: list[str] = []
    duplicates: list[str] = []
    in_temps = False
    for line in text.splitlines():
        if re.match(r"^temps:\s*(#.*)?$", line):
            in_temps = True
            continue
        if in_temps:
            if line and not line[0].isspace():
                break
            match = re.match(r"^  ([A-Za-z_][A-Za-z0-9_]*):", line)
            if match:
                key = match.group(1)
                if key in keys:
                    duplicates.append(key)
                else:
                    keys.append(key)
    return keys, duplicates


def has_top_level_section(text: str, name: str) -> bool:
    return re.search(rf"^{re.escape(name)}:\s*(#.*)?$", text, flags=re.MULTILINE) is not None


def validate_rules(text: str, temps_keys: list[str], duplicates: list[str]) -> list[str]:
    errors: list[str] = []
    if duplicates:
        errors.append(f"Clés dupliquées dans soninke.yaml#temps : {sorted(set(duplicates))}")
    seen_ids: set[str] = set()
    for rule in RULES:
        rule_id = rule["id"]
        if rule_id in seen_ids:
            errors.append(f"Identifiant de règle dupliqué : {rule_id}")
        seen_ids.add(rule_id)
        if rule["status"] not in ALLOWED_STATUSES:
            errors.append(f"{rule_id} : statut invalide {rule['status']!r}")
        if not rule.get("provenance"):
            errors.append(f"{rule_id} : provenance manquante")
        if not rule.get("source_keys"):
            errors.append(f"{rule_id} : source_keys manquant")
        if not rule.get("facts") or not all(isinstance(f, str) and f.strip() for f in rule["facts"]):
            errors.append(f"{rule_id} : facts vides ou invalides")
        for key in rule.get("source_keys", []):
            if key in ("pronoms", "particules"):
                if not has_top_level_section(text, key):
                    errors.append(f"{rule_id} : section YAML absente {key}")
            elif key.startswith("classes."):
                if not has_top_level_section(text, "classes"):
                    errors.append(f"{rule_id} : section YAML absente classes")
            elif key not in temps_keys:
                errors.append(f"{rule_id} : clé temps absente de soninke.yaml : {key}")
    return errors


def generate_payload() -> dict:
    text = YAML_PATH.read_text(encoding="utf-8")
    temps_keys, duplicates = parse_temps_keys(text)
    errors = validate_rules(text, temps_keys, duplicates)
    if errors:
        raise ValueError("Projection grammaticale invalide :\n- " + "\n- ".join(errors))
    return {
        "version": 2,
        "generated_from": "data/grammaire/soninke.yaml",
        "generator": "scripts/build_grammar_retrieval.py",
        "rules": RULES,
    }


def render(payload: dict) -> str:
    return json.dumps(payload, ensure_ascii=False, indent=2) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Vérifie que le fichier commité est à jour sans l'écrire.")
    args = parser.parse_args()
    try:
        rendered = render(generate_payload())
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 1
    if args.check:
        current = OUTPUT_PATH.read_text(encoding="utf-8") if OUTPUT_PATH.exists() else ""
        if current != rendered:
            print("grammar-retrieval.json est périmé : lancez python3 scripts/build_grammar_retrieval.py", file=sys.stderr)
            return 1
        print("grammar-retrieval.json est à jour avec soninke.yaml")
        return 0
    OUTPUT_PATH.write_text(rendered, encoding="utf-8")
    print(f"Écrit {OUTPUT_PATH.relative_to(ROOT)} ({len(RULES)} règles)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
