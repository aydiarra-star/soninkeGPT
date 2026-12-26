#!/usr/bin/env python3
"""Construit les lots candidats de la recherche du 2026-12-23.

Entrée  : data/candidates/recherche-2026-12-23/transcriptions/ (relevés des sources)
Sortie  : lots/, comparaison/ et manifeste.json du même dossier

    python3 scripts/construire_lots_recherche_2026_12_23.py            # écrit
    python3 scripts/construire_lots_recherche_2026_12_23.py --verifier # compare sans écrire

Rien n'est promu : chaque entrée porte `validation_status = a_verifier`. Le lexique
principal n'est jamais modifié. Les lots sont en JSONL, pas en CSV, car
`scripts/generate_voice.py` prend pour vocabulaire tout CSV placé sous `data/`, et
`voice-memory.yml` se déclenche sur `data/candidates/**/*.csv`.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comparaison_graphies_soninke import (  # noqa: E402
    Lexique, RACINE, cle_lache, moderniser_1887, moderniser_koelle, mots_francais, sans_accents,
)

BASE = RACINE / "data/candidates/recherche-2026-12-23"
T = BASE / "transcriptions"
DATE = "2026-12-23"
IA = "https://archive.org/details/louis-faidherbe-langues-senegalaises"
BLOOM = "https://bloomlibrary.org/language:snk/book/"

SOURCES = {
    "SRC-FAIDHERBE-1887": dict(titre="Faidherbe, Langues sénégalaises, 1887", url=IA, type="livre_ancien_numerise",
        licence="domaine public (auteur mort en 1889)", droits="domaine_public", parler="non précisé (Sénégal)", annee=1887),
    "SRC-KOELLE-1854": dict(titre="Koelle, Polyglotta Africana, 1854 (Lexibank polyglottaafricana 45cab9c)",
        url="https://github.com/lexibank/polyglottaafricana", type="liste_lexicale",
        licence="CC BY 4.0", droits="licence_ouverte", parler="Gadiaga (« Gadsaga »)", annee=1854),
    "SRC-BAF2-2022": dict(titre="Hantgan 2022, liste Soninke (Lexibank baf2 1d0d305)",
        url="https://github.com/lexibank/baf2", type="liste_lexicale",
        licence="CC BY 4.0", droits="licence_ouverte", parler="non précisé (prononciation en h- et q-)", annee=2022),
    "SRC-DANIEL-1910": dict(titre="Daniel, Étude sur les Soninkés ou Sarakolés, Anthropos 5, 1910",
        url="https://archive.org/details/anthropos_1910_5", type="article_ancien_numerise",
        licence="publication de 1910, date de décès de l'auteur inconnue", droits="rights_to_verify",
        parler="non précisé (Sahel, région de Nioro)", annee=1910),
    "SRC-MONTEIL-1905": dict(titre="Monteil, Contes soudanais, 1905",
        url="https://archive.org/details/soudanfranaisco00montgoog", type="livre_ancien_numerise",
        licence="domaine public (auteur mort en 1949)", droits="domaine_public", parler="", annee=1905),
    "SRC-BLOOM-SNK": dict(titre="Livres en soninké de Bloom Library (LiNEMA, SIL LEAD / SIL International)",
        url="https://bloomlibrary.org/language:snk", type="livre_jeunesse",
        licence="CC BY 4.0", droits="licence_ouverte", parler="graphie standard du Mali", annee=2022),
    "SRC-OPENSNK": dict(titre="OpenSNK / Sooninkanxanne, contributions (f3c8c434)",
        url="https://github.com/Birama-cloud/soninke-dataset", type="corpus_locuteur",
        licence="CC BY 4.0", droits="licence_ouverte", parler="Gadiaga", annee=2026),
    "SRC-SNK-ENGINE": dict(titre="snk_engine, phrases du locuteur (61947c0)",
        url="https://github.com/oscarmedra/snk_engine", type="corpus_locuteur",
        licence="CC BY 4.0", droits="licence_ouverte", parler="non précisé", annee=2026),
    "SRC-WIKTIONNAIRE-SNK": dict(titre="Wiktionnaire, lemmes en soninké (éditions française et anglaise)",
        url="https://fr.wiktionary.org/wiki/Catégorie:soninké", type="dictionnaire_collaboratif",
        licence="CC BY-SA 4.0", droits="partage_a_l_identique", parler="", annee=2026),
    "SRC-WIKIPEDIA-ORAL": dict(titre="Wikipédia (en), Oral traditions of the Soninke people",
        url="https://en.wikipedia.org/wiki/Oral_traditions_of_the_Soninke_people", type="article_encyclopedique",
        licence="CC BY-SA 4.0 ; textes d'origine cités aux droits non établis", droits="rights_to_verify", parler="", annee=2025),
}


# --- Lecture des transcriptions ------------------------------------------------

def psv(nom: str) -> list[list[str]]:
    with (T / nom).open(encoding="utf-8") as fh:
        return [l.rstrip("\n").split("|") for l in fh if l.strip() and not l.startswith("#")]


def jsonl(nom: str) -> list[dict]:
    with (T / nom).open(encoding="utf-8") as fh:
        return [json.loads(l) for l in fh if l.strip()]


def livres_bloom() -> list[dict]:
    champs = ("id", "titre", "titre_fr", "titre_origine", "auteur", "version_soninke", "relecture", "illustration", "droits_origine", "dossier")
    livres: list[dict] = []
    for ligne in (T / "bloom-livres-cc-by.txt").read_text(encoding="utf-8").splitlines():
        if not ligne or ligne.startswith("#"):
            continue
        if ligne.startswith("@"):
            livres.append(dict(zip(champs, ligne[1:].split("|"))) | {"lignes": []})
        else:
            genre, snk, fr, en, remarque = ligne.split("|")
            livres[-1]["lignes"].append(dict(type=genre, soninke=snk, francais=fr, anglais=en, remarque=remarque))
    return livres


# --- Entrées communes ----------------------------------------------------------

def socle(source: str, reference: str, **champs) -> dict:
    """Champs partagés par tous les lots. Une valeur vide signifie « non donné par la source »."""
    s = SOURCES[source]
    entree = dict(
        candidate_id="", soninke="", francais="", anglais="", categorie_proposee="",
        forme_normalisee_proposee="", origine_normalisation="",
        source_id=source, source_reference=reference, source_url=s["url"], source_type=s["type"],
        licence=s["licence"], license_status=s["droits"], attribution=s["titre"], parler=s["parler"],
        confiance="", validation_status="a_verifier", audio_status="aucun",
        rapprochement={}, notes="",
    )
    inconnus = set(champs) - set(entree)
    entree.update({k: v for k, v in champs.items()})
    entree["_ordre"] = sorted(inconnus)
    return entree


def numeroter(entrees: list[dict], prefixe: str) -> list[dict]:
    sortie = []
    for i, e in enumerate(entrees, 1):
        e = dict(e)
        e.pop("_ordre", None)
        e["candidate_id"] = f"RECH23-{prefixe}-{i:03d}"
        sortie.append(e)
    return sortie


def resume_rapprochement(r: dict) -> dict:
    return {
        "statut": r["statut"],
        "entrees_lexique": [{"id": e["id"], "soninke": e["soninke"], "francais": (e.get("francais") or "")[:120]} for e in r["entrees"][:4]],
        "autres_fichiers": r.get("en_attente", []),
    }


# --- Relevés lexicaux ----------------------------------------------------------

# Formes de baf2 écartées : bruit manifeste, ou formes en ɔ étrangères au système vocalique du soninké.
BRUIT_BAF2 = {"kai", "tuba", "tupa", "tufa", "tú", "bworo", "kie", "xe", "kee", "ŋkɔni"}

# Relevés de Faidherbe laissés hors du lot A3 : phrase ou forme conjuguée donnée pour un mot,
# mot français, ou lecture trop abîmée. Ils restent dans la transcription et la comparaison.
HORS_LOT_A3 = {
    "Akhénou", "Adimama", "Antchiriniana", "Illérini", "Mpo", "Akhallé", "Neqhqhati", "Café", "Factour", "Limonat",
    "Chrétien killé", "Mahmadi batana", "Valla", "Fo foungonté", "Mohimbali", "Kitaé", "Khéfounou", "Coco-ité", "Bar",
}

def attestations() -> list[dict]:
    """Toutes les formes traduites relevées, chacune avec sa lecture en lettres actuelles."""
    gloses = {a: b for a, b in psv("gloses-anglais-francais.psv")}
    sortie = []

    def ajoute(source, reference, forme, lecture, fr, en, sure, remarque, pluriel=""):
        sortie.append(dict(source=source, reference=reference, forme=forme, lecture=lecture.strip(" '"), francais=fr,
                           anglais=en, sure=sure, remarque=remarque, pluriel=pluriel))

    for page, fr, snk, pluriel, remarque in psv("faidherbe-1887-vocabulaire.psv"):
        ajoute("SRC-FAIDHERBE-1887", f"p. {page}", snk, moderniser_1887(snk), fr, "", remarque in ("", "I/J"), remarque, pluriel)
    for ident, en, forme, _, _ in psv("koelle-1854-gadsaga.psv"):
        if en in gloses:
            ajoute("SRC-KOELLE-1854", ident, forme, moderniser_koelle(forme), gloses[en], en, True, "équivalent français établi pour cette recherche d'après la glose anglaise")
    for ident, en, forme, _, _ in psv("baf2-soninke.psv"):
        if en in gloses and forme not in BRUIT_BAF2 and not re.search(r"[?ⁿ~ɔ]", forme):
            ajoute("SRC-BAF2-2022", ident, forme, sans_accents(forme), gloses[en], en, True, "équivalent français établi pour cette recherche d'après la glose anglaise")
    for page, forme, fr, sure, remarque in psv("daniel-1910-mots.psv"):
        ajoute("SRC-DANIEL-1910", f"p. {page}", forme, moderniser_1887(forme), fr, "", sure == "oui", remarque)
    return sortie


CONNUS = {"forme_et_sens_connus", "variante_finale_meme_sens"}


# Liens repérés à la relecture entre le lot A1 et des fiches du lexique de forme différente.
LIENS_A1 = {
    "bora": "Second élément probable de lifindibora, « fil à coudre » (SNK-LEX-3452).",
    "gerte": "Synonyme possible de tiga (SNK-LEX-0856), relevé au Sénégal ; ne remplace pas tiga.",
    "sambamirane": "Variante probable de sanbameraana (SNK-LEX-4264).",
    "taŋŋe": "Variante probable de Teingé, teŋe, Tenŋe (SNK-LEX-0278).",
    "yage": "Homonyme probable de yaage, « honte » (SNK-LEX-0700) : garder deux entrées. Aucun mot pour « miel » trouvé ailleurs dans le projet.",
    "gara": "Homonyme de gara, « mentir » (SNK-LEX-0168) : garder deux entrées.",
}


def comparer_tout(lexique: Lexique, releves: list[dict]) -> None:
    for a in releves:
        a["comparaison"] = lexique.comparer(a["lecture"], a["francais"])


def lots_mots(releves: list[dict], livres: list[dict], lexique: Lexique) -> tuple[dict[str, list[dict]], list[dict]]:
    candidats = [a for a in releves if a["comparaison"]["statut"] not in CONNUS]
    par_cle: dict[str, list[dict]] = defaultdict(list)
    for a in candidats:
        par_cle[cle_lache(a["lecture"])].append(a)

    recoupes, confirmations, deja = [], [], set()
    for cle, groupe in sorted(par_cle.items()):
        accord = [a for a in groupe if any(b["source"] != a["source"] and mots_francais(a["francais"]) & mots_francais(b["francais"]) for b in groupe)]
        if not accord:
            continue
        deja.add(cle)
        rang = {"SRC-BAF2-2022": 0, "SRC-FAIDHERBE-1887": 1, "SRC-DANIEL-1910": 2, "SRC-KOELLE-1854": 3}
        tete = sorted(accord, key=lambda a: rang[a["source"]])[0]
        if tete["comparaison"]["en_attente"]:
            confirmations.append(dict(fiches=tete["comparaison"]["en_attente"], lecture=tete["lecture"], francais=tete["francais"],
                attestations=[dict(source_id=a["source"], reference=a["reference"], forme=a["forme"], francais=a["francais"], anglais=a["anglais"]) for a in accord]))
            continue
        recoupes.append(socle(tete["source"], tete["reference"], soninke=tete["forme"], francais=tete["francais"], anglais=tete["anglais"], categorie_proposee="mot",
            forme_normalisee_proposee=tete["lecture"], origine_normalisation="règles de graphie automatiques ; longueur des voyelles et consonnes doubles à vérifier",
            confiance="haute", rapprochement=resume_rapprochement(tete["comparaison"]),
            notes=("Même forme et même sens dans plusieurs sources indépendantes. " + LIENS_A1.get(tete["lecture"], "")).strip(),
            attestations=[dict(source_id=a["source"], reference=a["reference"], forme=a["forme"], francais=a["francais"], anglais=a["anglais"]) for a in accord],
            pluriel=tete["pluriel"], definition="", exemple="", exemple_francais="", synonymes=[], antonymes=[], variantes=sorted({a["forme"] for a in accord if a["forme"] != tete["forme"]}),
            prononciation=next((a["forme"] for a in accord if a["source"] == "SRC-BAF2-2022"), "")))

    commun = dict(pluriel="", definition="", exemple="", exemple_francais="", synonymes=[], antonymes=[], variantes=[], prononciation="", attestations=[])
    modernes, groupes, vus = [], [], set()
    for livre in livres:
        for l in livre["lignes"]:
            if l["type"] != "M":
                continue
            r = lexique.comparer(l["soninke"], l["francais"])
            k = cle_lache(l["soninke"])
            if r["statut"] in CONNUS or r["statut"].endswith("sens_non_donne") or r["en_attente"] or k in vus:
                continue
            vus.add(k)
            traduit = bool(l["francais"])
            groupe = bool(re.match(r"(O|Yitten|Na|Nan) ", l["soninke"]) or re.search(r" (danŋa|su)$", l["soninke"]) or re.match(r"\d", l["francais"]))
            (groupes if groupe else modernes).append(socle("SRC-BLOOM-SNK", f"{livre['id']} « {livre['titre']} »", soninke=l["soninke"], francais=l["francais"], anglais=l["anglais"],
                categorie_proposee=livre["titre_fr"], confiance="moyenne" if traduit else "basse", source_url=BLOOM + livre["id"],
                attribution=f"{livre['auteur']} ; version soninké {livre['version_soninke'] or 'non précisée'} ; relecture {livre['relecture']} ; {livre['droits_origine']}",
                rapprochement=resume_rapprochement(r),
                notes=(l["remarque"] if traduit else "Sens à établir avec le référent : le livre place ce mot sous une image, sans traduction."), **commun))
    for forme, sens, phrase, remarque in psv("bloom-mots-en-contexte.psv"):
        livre, ligne = next((b, l) for b in livres for l in b["lignes"] if l["soninke"] == phrase)
        modernes.append(socle("SRC-BLOOM-SNK", f"{livre['id']} « {livre['titre']} »", soninke=forme, francais=sens, categorie_proposee="mot", confiance="moyenne", source_url=BLOOM + livre["id"],
            attribution=f"{livre['auteur']} ; version soninké {livre['version_soninke'] or 'non précisée'} ; relecture {livre['relecture']} ; {livre['droits_origine']}",
            rapprochement=resume_rapprochement(lexique.comparer(forme, sens)),
            notes="Sens lu dans la traduction de la phrase, à confirmer." + (f" {remarque}." if remarque else ""),
            **(commun | {"exemple": phrase, "exemple_francais": ligne["francais"] or ligne["anglais"]})))
    for lemme, fr, en, edition, remarque in psv("wiktionnaire-lemmes.psv"):
        r = lexique.comparer(lemme, fr)
        if r["en_attente"]:
            continue
        modernes.append(socle("SRC-WIKTIONNAIRE-SNK", f"édition {edition}", soninke=lemme, francais=fr, anglais=en, confiance="basse",
            source_url=f"https://{edition}.wiktionary.org/wiki/{lemme}", rapprochement=resume_rapprochement(r), notes=remarque, **commun))

    anciens = []
    for a in candidats:
        k = cle_lache(a["lecture"])
        r = a["comparaison"]
        if (a["source"] not in ("SRC-FAIDHERBE-1887", "SRC-DANIEL-1910") or k in deja or not a["sure"] or r["statut"] != "absent"
                or a["forme"] in HORS_LOT_A3 or r["sens_deja_couvert"] or r["en_attente"] or not mots_francais(a["francais"]) or len(re.split(r"[\s'-]+", a["lecture"])) > 2 or len(k) < 3):
            continue
        deja.add(k)
        anciens.append(socle(a["source"], a["reference"], soninke=a["forme"], francais=a["francais"], categorie_proposee="mot", forme_normalisee_proposee=a["lecture"],
            origine_normalisation="règles de graphie automatiques ; longueur des voyelles et consonnes doubles à vérifier", confiance="basse",
            rapprochement=resume_rapprochement(r), notes="Source ancienne unique ; ni la forme ni le sens français n'ont été trouvés dans le lexique." + (f" Relevé : {a['remarque']}." if a["remarque"] not in ("", "I/J") else ""),
            **(commun | {"pluriel": a["pluriel"]})))
    return {"lot-a1-mots-recoupes": numeroter(recoupes, "A1"), "lot-a2-mots-modernes": numeroter(modernes, "A2"), "lot-a3-mots-anciens": numeroter(anciens, "A3"),
            "lot-b3-groupes-de-mots": numeroter(groupes, "B3")}, confirmations


# --- Expressions ---------------------------------------------------------------

def cle_phrase(texte: str) -> str:
    return cle_lache(re.sub(r"[^\w\s'-]", "", texte))


def phrases_du_projet() -> dict[str, str]:
    index = {}
    for ligne in (RACINE / "data/source/soninke-samples.jsonl").read_text(encoding="utf-8").splitlines():
        if ligne.strip():
            d = json.loads(ligne)
            index.setdefault(cle_phrase(d["soninke"]), d["id"])
    lot = json.loads((RACINE / "data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json").read_text(encoding="utf-8"))

    def parcourt(noeud, chemin):
        if isinstance(noeud, dict):
            if isinstance(noeud.get("soninke"), str):
                index.setdefault(cle_phrase(noeud["soninke"]), chemin)
            for k, v in noeud.items():
                parcourt(v, f"{chemin}/{k}")
        elif isinstance(noeud, list):
            for i, v in enumerate(noeud):
                parcourt(v, f"{chemin}/{i}")
    parcourt(lot, "lot-2026-12-22")
    return index


ALERTES_SNK = {
    "02-03": "coquille probable de la source : m'faui", "02-04": "coquille probable de la source : faui",
    "02-12": "français et soninké semblent ne pas correspondre", "03-08": "français et soninké semblent ne pas correspondre",
    "03-14": "phrase de la source incomplète", "marche-01": "« Bonjour » n'est pas dans le soninké",
}


def lots_expressions() -> tuple[dict[str, list[dict]], list[dict]]:
    connues, doublons = phrases_du_projet(), []
    b1, b2, vues = [], [], {}
    commun = dict(sens_litteral="", sens_figure="", situation="", exemple="")
    for d in jsonl("opensnk-contributions.jsonl"):
        k = cle_phrase(d["snk"])
        if k in connues or k in vues:
            doublons.append(dict(soninke=d["snk_original"], source_id="SRC-OPENSNK", reference=d["id"], deja=connues.get(k) or vues[k]))
            continue
        vues[k] = d["id"]
        b1.append(socle("SRC-OPENSNK", d["id"], soninke=d["snk_original"], francais=d["fr"], categorie_proposee="expression_courante",
            forme_normalisee_proposee=d["snk"], origine_normalisation="fournie par la source", confiance="moyenne", parler=d["variante"],
            attribution="Birama TOGOLA et les contributeurs du projet Sooninkanxanne (2026)", notes="Traduction du contributeur ; découpage des mots de la source conservé.", **commun))
    for d in jsonl("snk-engine-locuteur.jsonl"):
        if d["id"].startswith("marche-"):
            continue
        k = cle_phrase(d["snk"])
        if k in connues or k in vues:
            doublons.append(dict(soninke=d["snk"], source_id="SRC-SNK-ENGINE", reference=d["id"], deja=connues.get(k) or vues[k]))
            continue
        vues[k] = d["id"]
        notes = ["Graphie personnelle du locuteur, conservée."]
        if re.search(r" (?:u|ou) (?:ak|o |Est|a)", d["snk"]):
            notes.append("La source donne deux formulations séparées par « ou ».")
        if d["id"] in ALERTES_SNK:
            notes.append(ALERTES_SNK[d["id"]] + ".")
        if d["origine"] != "locuteur":
            notes.append("Phrase produite par un moteur, puis validée par le locuteur selon la source.")
        b2.append(socle("SRC-SNK-ENGINE", f"{d['fichier']} {d['id']}", soninke=d["snk"], francais=d["fr"],
            categorie_proposee="recit_court" if d["id"].startswith("journee") else "phrase_courante",
            confiance="basse" if d["id"] in ALERTES_SNK else "moyenne", attribution=d["attribution"], notes=" ".join(notes), **commun))
    return {"lot-b1-expressions-opensnk": numeroter(b1, "B1"), "lot-b2-phrases-snk-engine": numeroter(b2, "B2")}, doublons


# --- Proverbes et devinettes : compléments à des fiches existantes ---------------

def lots_proverbes_devinettes() -> dict[str, list[dict]]:
    d = json.loads((T / "complements-proverbes-devinettes.json").read_text(encoding="utf-8"))
    avis = "Complément d'une fiche déjà présente, pas un nouvel élément. Droits du texte d'origine à établir avant tout ajout."
    proverbes = [socle("SRC-WIKIPEDIA-ORAL", "section Proverbs", soninke=p["soninke"], francais=p["francais"], anglais=p["anglais"],
        categorie_proposee="proverbe_complement", confiance="moyenne", notes=avis,
        rapprochement={"statut": "deja_present", "fiche_en_attente": p["fiche"], "numero_proverbe_valide": p["valide"]},
        traduction_litterale="", sens="", morale="", usage=p["usage"], variantes=[], region="") for p in d["proverbes"]]
    devinettes = [socle("SRC-WIKIPEDIA-ORAL", f"section Riddles, n° {p['numero_source']} du recueil cité", soninke=p["enonce"], francais=p["enonce_francais"],
        categorie_proposee="devinette_complement", confiance="moyenne", notes=avis,
        rapprochement={"statut": "deja_present", "fiche_en_attente": p["fiche"]},
        reponse=p["reponse"], reponse_francais=p["reponse_francais"], explication=p["explication"], indices=[], variantes=[]) for p in d["devinettes"]]
    return {"lot-c-proverbes-complements": numeroter(proverbes, "C"), "lot-d-devinettes-complements": numeroter(devinettes, "D")}


# --- Dialogues -------------------------------------------------------------------

SITUATIONS_1887 = [
    ("Le temps qu'il fait", [6, 8, 9, 30, 31, 40, 267]), ("Prendre et donner des nouvelles", [10, 11, 14, 75, 101, 145, 146]),
    ("Avoir faim, avoir soif, être rassasié", [34, 35, 36, 37, 309, 311, 312, 313, 315, 316, 317]),
    ("Se présenter et reconnaître quelqu'un", [27, 128, 143, 144, 212, 213]), ("Accepter, refuser, remercier", [16, 18, 45, 46, 47, 52, 140, 251, 344]),
    ("Fièvre et maladie", [102, 103, 104, 105, 106]), ("Le courrier", [107, 108, 109, 111]), ("Apprendre une langue", [114, 115, 116, 118, 119, 219, 220]),
    ("Famille et mariage", [74, 131, 132, 134, 148, 150]), ("Accueillir des voyageurs", [221, 223, 224, 225, 226, 227, 228, 229, 231, 232, 233]),
    ("Examiner un cheval", [156, 157, 158, 160, 161, 162, 163, 164, 166, 167]), ("Au bord du fleuve et en pirogue", [193, 194, 195, 197, 198, 199, 200, 201, 204, 206, 207, 208, 209, 210, 211]),
    ("Sur la route", [235, 236, 237, 238, 239, 240, 298]), ("Réveil et départ du matin", [268, 271, 272, 293, 294, 295, 296, 297]), ("Le soir et le coucher", [335, 336, 337, 338, 342]),
]
SITUATIONS_OPENSNK = [
    ("Se saluer et faire connaissance", "lot_001", range(1, 11)), ("Présenter sa famille", "lot_001", range(11, 19)), ("Manger et boire", "lot_001", range(19, 25)),
    ("Au marché", "lot_001", range(28, 36)), ("Se sentir malade", "lot_001", range(36, 43)), ("Poser une question", "lot_002", range(1, 10)),
    ("Demander, inviter, donner un ordre", "lot_003", range(1, 10)),
]


def lot_dialogues(livres: list[dict]) -> dict[str, list[dict]]:
    sortie = []

    def ajoute(source, reference, situation, tours, nature, confiance, notes, **plus):
        questions = [t["soninke"] for t in tours if "?" in t["soninke"] or "?" in t["francais"]]
        sortie.append(socle(source, reference, soninke=tours[0]["soninke"], francais=tours[0]["francais"], categorie_proposee="dialogue", confiance=confiance,
                            notes=notes, situation=situation, nature=nature, questions=questions, reponses_alternatives=[], tours=tours, **plus))

    livre = next(l for l in livres if l["id"] == "4nbOCcwnKI")
    scene = ""
    numero = 0
    for l in livre["lignes"]:
        if l["type"] == "I":
            scene = l["soninke"]
            continue
        numero += 1
        tours = [dict(soninke=t.strip(" -"), francais="", anglais="") for t in re.split(r"\s+-\s+|^-\s+", l["soninke"]) if t.strip(" -")]
        ajoute("SRC-BLOOM-SNK", f"{livre['id']} « {livre['titre']} », échange {numero}", "Salutations au fil de la journée", tours, "échange suivi", "moyenne",
               "Le livre ne donne aucune traduction : français et anglais à établir avec le référent.", scene_decrite=scene, source_url=BLOOM + livre["id"],
               attribution=f"{livre['auteur']} ; version soninké {livre['version_soninke']} ; relecture {livre['relecture']} ; {livre['droits_origine']}")
    marche = [d for d in jsonl("snk-engine-locuteur.jsonl") if d["id"].startswith("marche-")]
    ajoute("SRC-SNK-ENGINE", "corpus/valide/texte_marche.jsonl marche-01 à marche-26", "Aller au marché, parler de sa famille",
           [dict(soninke=d["snk"], francais=d["fr"], anglais="") for d in marche], "échange suivi", "moyenne",
           "Graphie du locuteur conservée. marche-01 : « Bonjour » n'est pas dans le soninké. marche-07 : deux formulations séparées par « ou ».", attribution=marche[0]["attribution"])
    opensnk = jsonl("opensnk-contributions.jsonl")
    for situation, lot, numeros in SITUATIONS_OPENSNK:
        choisis = [d for d in opensnk for m in [re.match(r"contrib-(lot_\d+)-(\d+)-", d["id"])] if m and m[1] == lot and int(m[2]) in numeros]
        ajoute("SRC-OPENSNK", f"{choisis[0]['id']} à {choisis[-1]['id']}", situation, [dict(soninke=d["snk_original"], francais=d["fr"], anglais="") for d in choisis],
               "phrases d'une même situation", "moyenne", "Regroupement fait pour cette recherche : la source donne des phrases séparées, aussi présentes dans le lot B1.",
               attribution="Birama TOGOLA et les contributeurs du projet Sooninkanxanne (2026)")
    phrases = {int(n): (fr, snk, rq) for n, fr, snk, rq in psv("faidherbe-1887-phrases.psv")}
    for situation, numeros in SITUATIONS_1887:
        tours = [dict(numero=n, soninke=phrases[n][1], lecture_proposee=moderniser_1887(phrases[n][1]), francais=phrases[n][0], anglais="", remarque=phrases[n][2]) for n in numeros]
        ajoute("SRC-FAIDHERBE-1887", "phrases " + ", ".join(map(str, numeros)), situation, tours, "phrases d'une même situation", "basse",
               "Regroupement fait pour cette recherche. Graphie et découpage de 1887 conservés ; relevé fait sur la reconnaissance automatique du texte.")
    return {"lot-e-dialogues": numeroter(sortie, "E")}


# --- Contes ------------------------------------------------------------------------

CONTES_BLOOM = {
    "kIc88D2TS4": (["Gundo", "ses six frères", "ses parents", "son amie"], "Les frères de Gundo cassent le pot offert par leurs parents. Elle se réfugie en haut d'un arbre et n'en redescend que pour le chant de son amie.", "conte adapté de l'anglais"),
    "kLqbSFDRLL": (["la petite grenouille", "le jeune garçon", "sa mère"], "Moquée par tous, une grenouille apprend à lire et à compter grâce aux lettres et aux chiffres qu'un garçon paresseux a négligés, puis enseigne aux autres.", "histoire vietnamienne adaptée"),
    "SltfcQarof": (["le narrateur", "son père", "les habitants du village"], "Un village sans eau ni travail se réunit sous un grand arbre et décide de résoudre ses problèmes ensemble.", "histoire adaptée de l'anglais"),
    "S65Ar64J5H": (["Karimu", "Muusa", "Asa"], "Deux garçons partent pêcher malgré les mises en garde d'une amie, se disputent un poisson et tombent à l'eau.", "histoire indienne adaptée"),
    "N9Q8hoemb6": (["la poule (selinyaxare)", "le mille-pattes (tuɲiiɲa)", "la mère du mille-pattes"], "Vexée d'avoir perdu au football, la poule avale son amie. Le mille-pattes se libère grâce à son odeur ; depuis, les deux espèces sont ennemies.", "conte adapté de l'anglais"),
    "CPLWH5RQ0U": (["l'araignée (geesimeraana)", "le lapin (kanjaane)", "le vautour (janba)", "le chef et les anciens"], "L'araignée, qui a pris le champ du lapin par la ruse, perd à son tour son panier : le vautour s'y assied et les anciens lui donnent raison.", "conte du Ghana adapté"),
    "EJbShQcqJN": (["le lion (jarinte)", "le lièvre ou lapin (kanjaane)", "laxabure (animal à identifier)"], "Laxabure accuse kanjaane auprès du lion malade. Kanjaane annonce au roi qu'un seul remède peut le guérir : la bile de laxabure. Depuis, les lions chassent les laxaburu.", "conte adapté de l'anglais"),
    "Cuz524VsQ1": (["l'araignée Anansi", "les corbeaux (leelaano)", "les crocodiles (kinu)"], "Anansi exploite les corbeaux, tombe à l'eau et se fait passer pour un parent auprès des crocodiles.", "conte du Ghana adapté"),
}


def lot_contes(livres: list[dict]) -> dict[str, list[dict]]:
    sortie = []
    for livre in livres:
        if livre["id"] not in CONTES_BLOOM:
            continue
        personnages, resume, origine = CONTES_BLOOM[livre["id"]]
        pages = [dict(soninke=l["soninke"], francais="" if "fr_decale" in l["remarque"] else l["francais"], anglais=l["anglais"], remarque=l["remarque"]) for l in livre["lignes"] if l["type"] == "T"]
        sortie.append(socle("SRC-BLOOM-SNK", livre["id"], soninke=livre["titre"], francais=livre["titre_fr"], anglais=livre["titre_origine"], categorie_proposee="conte_adapte",
            confiance="moyenne", source_url=BLOOM + livre["id"],
            attribution=f"{livre['auteur']} ; version soninké {livre['version_soninke']} ; relecture {livre['relecture']} ; illustration {livre['illustration'] or 'non précisée'} ; {livre['droits_origine']}",
            notes="Adaptation récente : ne pas présenter comme un conte traditionnel soninké. Résumé et personnages établis pour cette recherche, à relire.",
            langue_du_texte="soninké", origine_du_recit=origine, conteur="", personnages=personnages, resume=resume, morale="", origine_morale="", vocabulaire=[], expressions=[], pages=pages, avertissement=""))
    for c in json.loads((T / "contes-francais-resumes.json").read_text(encoding="utf-8")):
        sortie.append(socle(c["source"], f"p. {c['page']}", soninke="", francais=c["titre"], categorie_proposee="conte_traditionnel_francais_seul", confiance="moyenne",
            notes="Aucun texte soninké dans la source : seul un résumé est donné, en attendant une version soninké d'un locuteur.",
            langue_du_texte="français", origine_du_recit=c["origine_indiquee"], conteur=c["conteur"], personnages=c["personnages"], resume=c["resume"],
            morale=c["morale"], origine_morale=c["origine_morale"], vocabulaire=[], expressions=[], pages=[], avertissement=c["avertissement"]))
    return {"lot-f-contes": numeroter(sortie, "F")}


# --- Grammaire et variantes ----------------------------------------------------------

def lot_grammaire() -> dict[str, list[dict]]:
    sortie = [socle("SRC-FAIDHERBE-1887", f"p. {page}", soninke=snk, francais=fr, categorie_proposee="grammaire_" + sans_accents(rubrique).replace(" ", "_"),
        forme_normalisee_proposee=moderniser_1887(snk), origine_normalisation="règles de graphie automatiques", confiance="basse",
        notes="Observation de 1887, à comparer à l'usage actuel." + (f" Relevé : {rq}." if rq else ""), rubrique=rubrique)
        for rubrique, fr, snk, page, rq in psv("faidherbe-1887-grammaire.psv")]
    return {"lot-g-grammaire-1887": numeroter(sortie, "G")}


def ecarts(forme: str, reference: str) -> list[str]:
    """Écarts de prononciation entre deux formes, une fois les conventions d'écriture neutralisées."""
    def plat(s):
        s = re.sub(r"[\s'’\-]", "", sans_accents(s))
        s = re.sub(r"m(?=[pb])", "n", s.replace("ŋ", "n").replace("ñ", "n").replace("ng", "n"))
        return re.sub(r"(.)\1+", r"\1", re.sub(r"nm|mm", "m", s))
    a, b = plat(forme), plat(reference)
    if a == b:
        return []
    sortie = []
    for x, y, nom in (("h", "f", "h/f au début du mot"), ("q", "x", "q/x au début du mot"), ("l", "r", "l/r au début du mot")):
        if a[:1] != b[:1] and {a[:1], b[:1]} == {x, y}:
            sortie.append(nom)
            a, b = b[:1] + a[1:], b
    if a != b and len(a) > 2 and a[:-1] == b[:-1] and a[-1] in "aeiou" and b[-1] in "aeiou":
        sortie.append(f"voyelle finale -{a[-1]}/-{b[-1]}")
        a = b
    if a != b:
        sortie.append("autre écart, à décrire")
    return sortie


def lot_variantes(releves: list[dict]) -> dict[str, list[dict]]:
    sortie, vus = [], set()
    for a in releves:
        r = a["comparaison"]
        if r["statut"] not in CONNUS or not a["sure"]:
            continue
        entree = sorted(r["entrees"], key=lambda e: len(ecarts(a["lecture"], e["soninke"])))[0]
        formes = [entree["soninke"], *[v.strip() for v in (entree.get("variantes") or "").split(",") if v.strip()]]
        nature = min((ecarts(a["lecture"], f) for f in formes), key=len)
        # La finale -é de Faidherbe et la notation « kh » (x ou q) tiennent à la source, pas au parler.
        if a["source"] != "SRC-BAF2-2022":
            nature = [n for n in nature if n.startswith(("h/f", "l/r", "autre"))]
        if not nature or "autre écart, à décrire" in nature or (a["source"], a["forme"], entree["id"]) in vus:
            continue
        vus.add((a["source"], a["forme"], entree["id"]))
        sortie.append(socle(a["source"], a["reference"], soninke=a["forme"], francais=a["francais"], anglais=a["anglais"], categorie_proposee="variante",
            forme_normalisee_proposee=a["lecture"], origine_normalisation="règles de graphie automatiques", confiance="moyenne" if a["source"] == "SRC-BAF2-2022" else "basse",
            rapprochement={"statut": "variante_possible", "entrees_lexique": [{"id": entree["id"], "soninke": entree["soninke"], "francais": entree["francais"][:120]}], "autres_fichiers": []},
            notes="Rapprochement automatique par la forme et le sens : à confirmer. Aucune des deux formes n'est tenue pour fautive.",
            forme_du_lexique=entree["soninke"], nature_ecart=nature, region="", annee_attestation=SOURCES[a["source"]]["annee"], prononciation=a["forme"] if a["source"] == "SRC-BAF2-2022" else ""))
    return {"lot-h-variantes": numeroter(sortie, "H")}


# --- Sorties ------------------------------------------------------------------------------

def en_jsonl(lignes: list[dict]) -> str:
    return "".join(json.dumps(l, ensure_ascii=False) + "\n" for l in lignes)


def construire() -> dict[str, str]:
    lexique, livres, releves = Lexique(), livres_bloom(), attestations()
    comparer_tout(lexique, releves)
    lots: dict[str, list[dict]] = {}
    mots, confirmations = lots_mots(releves, livres, lexique)
    lots |= mots
    expressions, doublons_phrases = lots_expressions()
    lots |= expressions
    lots["lot-b3-groupes-de-mots"] = lots.pop("lot-b3-groupes-de-mots")
    lots |= lots_proverbes_devinettes()
    lots |= lot_dialogues(livres)
    lots |= lot_contes(livres)
    lots |= lot_grammaire()
    lots |= lot_variantes(releves)

    fichiers = {f"lots/{nom}.jsonl": en_jsonl(l) for nom, l in lots.items()}
    comparaison = [dict(source_id=a["source"], reference=a["reference"], forme=a["forme"], lecture=a["lecture"], francais=a["francais"], anglais=a["anglais"], lecture_sure=a["sure"],
        statut=a["comparaison"]["statut"], sens_deja_couvert=a["comparaison"].get("sens_deja_couvert"), entrees_lexique=[e["id"] for e in a["comparaison"]["entrees"][:4]],
        autres_fichiers=[f["fichier"] + " " + f["id"] for f in a["comparaison"]["en_attente"]]) for a in releves]
    fichiers["comparaison/mots-compares-au-lexique.jsonl"] = en_jsonl(comparaison)
    fichiers["comparaison/phrases-deja-presentes.jsonl"] = en_jsonl(doublons_phrases)
    fichiers["comparaison/fiches-confirmees-par-plusieurs-sources.jsonl"] = en_jsonl(confirmations)

    statuts: dict[str, Counter] = defaultdict(Counter)
    for c in comparaison:
        statuts[c["source_id"]][c["statut"]] += 1
    manifeste = {
        "lot": "recherche-2026-12-23", "date": DATE, "statut": "candidats, aucune entrée validée ni chargée par l'application",
        "script": "scripts/construire_lots_recherche_2026_12_23.py",
        "format": "JSONL et non CSV : un CSV sous data/ serait pris pour vocabulaire par scripts/generate_voice.py",
        "lots": [{"fichier": f"lots/{nom}.jsonl", "entrees": len(l), "sha256": hashlib.sha256(fichiers[f"lots/{nom}.jsonl"].encode()).hexdigest(),
                  "sources": dict(sorted(Counter(e["source_id"] for e in l).items())), "confiance": dict(sorted(Counter(e["confiance"] for e in l).items())),
                  "droits": dict(sorted(Counter(e["license_status"] for e in l).items()))} for nom, l in lots.items()],
        "lot_i_audios": {"entrees": 0, "motif": "aucun enregistrement soninké sous licence compatible trouvé ; aucun audio généré"},
        "total_entrees": sum(map(len, lots.values())),
        "comparaison": {"formes_comparees": len(comparaison), "par_source": {k: dict(sorted(v.items())) for k, v in sorted(statuts.items())}, "phrases_deja_presentes": len(doublons_phrases),
                        "fiches_du_projet_confirmees": len(confirmations)},
        "transcriptions": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(T.iterdir())},
        "sources": {k: {c: v[c] for c in ("titre", "url", "licence", "droits")} for k, v in SOURCES.items()},
    }
    fichiers["manifeste.json"] = json.dumps(manifeste, ensure_ascii=False, indent=2) + "\n"
    return fichiers


def main() -> int:
    analyse = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    analyse.add_argument("--verifier", action="store_true", help="compare aux fichiers présents sans rien écrire")
    options = analyse.parse_args()
    fichiers, differents = construire(), []
    for nom, contenu in fichiers.items():
        chemin = BASE / nom
        if options.verifier:
            if not chemin.exists() or chemin.read_text(encoding="utf-8") != contenu:
                differents.append(nom)
        else:
            chemin.parent.mkdir(parents=True, exist_ok=True)
            chemin.write_text(contenu, encoding="utf-8")
    manifeste = json.loads(fichiers["manifeste.json"])
    for lot in manifeste["lots"]:
        print(f"{lot['entrees']:5d}  {lot['fichier']}")
    print(f"{manifeste['total_entrees']:5d}  au total")
    if differents:
        print("Fichiers différents de ce que produit le script : " + ", ".join(differents))
    return 1 if differents else 0


if __name__ == "__main__":
    raise SystemExit(main())
