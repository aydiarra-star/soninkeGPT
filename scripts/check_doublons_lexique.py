#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Vérifie qu'aucune forme du lexique principal n'est en double.

Deux entrées sont considérées comme le MÊME mot si leur forme coïncide après
normalisation de la casse, des accents vocaliques, des traits d'union, des
apostrophes et des numéros d'homonyme (`baabo1` → `baabo`). Les lettres
propres au soninké (ñ, ŋ, ɲ, ɓ, ɗ, ƴ, ɛ, ɔ) restent distinctes : *segeñe*
« ongle » et *segene* « monter » ne sont pas des doublons.

Usage :
    python3 scripts/check_doublons_lexique.py            # sortie lisible
    python3 scripts/check_doublons_lexique.py --csv R    # export CSV
    python3 scripts/check_doublons_lexique.py --strict   # code retour 1 si doublon

Le contrôle porte à la fois sur la colonne `soninke` et sur la colonne
`variantes` : une forme déjà listée comme variante ne doit pas être réintroduite
comme entrée principale.
"""

from __future__ import annotations

import csv
import importlib.util
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

LEXIQUE = Path("data/source/lexique-soninke-fr-base.csv")
LOT_TW_SOURCE = "Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22"
LOT_TW_STATUS = "valide_par_referent_linguistique"

# Homonymies explicitement confirmées par le référent le 27-12-2026.
# Les identifiants sont précis : aucune nouvelle collision homographe n'est
# autorisée par simple ressemblance de forme ou de sens.
DIRECT_REFERENT_HOMONYM_GROUPS = {
    "xude": {"SNK-LEX-5337", "SNK-RES-0735"},
    "bante": {"SNK-LEX-0129", "SNK-RES-0737"},
    "bala": {"SNK-LEX-0327", "SNK-RES-0738"},
    "balaaxu": {"SNK-LEX-0330", "SNK-RES-0739"},
}


def charger_cle():
    """Réutilise la normalisation du script d'import (une seule définition)."""
    chemin = Path(__file__).with_name("import_extraction_sans_doublons.py")
    spec = importlib.util.spec_from_file_location("_imp", chemin)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.cle


def main(argv: list[str]) -> int:
    cle = charger_cle()
    with LEXIQUE.open(encoding="utf-8", newline="") as fh:
        lignes = [l for l in csv.DictReader(fh, delimiter=";") if l.get("id")]

    par_forme = defaultdict(list)      # clé -> entrées qui portent cette forme
    for ligne in lignes:
        for forme in [ligne["soninke"], *(ligne.get("variantes") or "").split(",")]:
            if forme and forme.strip():
                par_forme[cle(forme)].append({
                    "id": ligne["id"],
                    "forme": forme.strip(),
                    "soninke": ligne["soninke"],
                    "francais": ligne.get("francais", "").strip(),
                    "source": ligne.get("source", ""),
                    "statut": ligne.get("statut", ""),
                    "variantes": ligne.get("variantes", ""),
                })

    doublons, renvois = [], []
    for k, occurrences in par_forme.items():
        tete = [o for o in occurrences if cle(o["soninke"]) == k]   # forme principale
        if len({o["id"] for o in tete}) > 1:
            # Le lot T–W a été validé explicitement et contient plusieurs
            # homonymes/sens distincts. Autoriser ces groupes uniquement si
            # chaque entrée du lot porte la provenance et le statut attendus,
            # qu'il n'existe au plus qu'une entrée antérieure, et que les
            # gloses du lot ne sont pas dupliquées entre elles.
            tete_uniques = list({o["id"]: o for o in tete}.values())

            def glose_cle(texte: str) -> str:
                texte = unicodedata.normalize("NFD", texte.casefold())
                texte = "".join(c for c in texte if not unicodedata.combining(c))
                texte = re.sub(r"[^a-z0-9ñŋɓɗƴɛɔ ]", " ", texte)
                return re.sub(r"\s+", " ", texte).strip()

            def est_recherche(o: dict) -> bool:
                return (
                    re.fullmatch(r"SNK-(?:ETH|RES)-\d+", o["id"]) is not None
                    and re.search(r"(?:RES|ETHNO)-\d{3,4}", o["source"]) is not None
                    and re.search(r"(?:a_verifier|a_clarifier|valide_par_referent)", o["statut"]) is not None
                )

            recherches = [o for o in tete_uniques if est_recherche(o)]
            centrales = [o for o in tete_uniques if not est_recherche(o)]

            # Les entrées T–W peuvent porter des sources complémentaires
            # (ex. Girier/Creissels) sans perdre leur statut de lot validé.
            lot = [o for o in centrales if LOT_TW_SOURCE in o["source"]]
            anciennes = [o for o in centrales if o not in lot]
            gloses_lot = [glose_cle(o["francais"]) for o in lot]
            lot_t_w_valide = (
                bool(lot)
                and len(anciennes) <= 1
                and all(o["statut"] == LOT_TW_STATUS for o in lot)
                and (
                    (all(gloses_lot) and len(gloses_lot) == len(set(gloses_lot)))
                    # Une forme validée sans glose reste un enregistrement
                    # distinct à compléter : ne pas l'effacer ni lui inventer
                    # le sens d'une entrée externe homographe.
                    or (
                        len(lot) == 1
                        and len(anciennes) == 1
                        and not glose_cle(lot[0]["francais"])
                        and bool(lot[0]["variantes"].strip())
                        and bool(glose_cle(anciennes[0]["francais"]))
                    )
                )
            )

            gloses_recherche = [glose_cle(o["francais"]) for o in recherches]
            # Deux sources peuvent attester la même expression avec une
            # graphie typographique différente (espaces/traits d'union).
            # On les conserve toutes si les formes et provenances restent distinctes.
            attestations_meme_sens_distinctes = (
                len(set(gloses_recherche)) == 1
                and len({o["forme"] for o in recherches}) == len(recherches)
                and len({o["source"] for o in recherches}) == len(recherches)
            )
            integration_documentaire_valide = (
                bool(recherches)
                and len(centrales) <= 1
                and all(gloses_recherche)
                and (
                    len(gloses_recherche) == len(set(gloses_recherche))
                    or attestations_meme_sens_distinctes
                )
                and not any(
                    glose_cle(o["francais"]) in gloses_recherche
                    for o in centrales
                )
            )
            # Le lot L57–L70 contient des sens homonymes explicitement validés
            # par le référent. Autoriser uniquement les fiches portant cette
            # provenance exacte, avec au plus une entrée centrale antérieure,
            # des gloses françaises toutes distinctes et aucune collision de sens
            # avec une attestation documentaire conservée.
            lot_l57_l70 = [
                o for o in centrales
                if "Lot lexical L57–L70 fourni par le référent — 2026-12-19" in o["source"]
            ]
            anciennes_l57 = [o for o in centrales if o not in lot_l57_l70]
            gloses_l57 = [glose_cle(o["francais"]) for o in lot_l57_l70]
            gloses_centrales = [glose_cle(o["francais"]) for o in centrales]
            l57_l70_homonymes_valides = (
                bool(lot_l57_l70)
                and len(anciennes_l57) <= 1
                and all("valide_par_referent" in o["statut"] for o in lot_l57_l70)
                and all(gloses_centrales)
                and len(gloses_centrales) == len(set(gloses_centrales))
                and not any(glose_cle(o["francais"]) in gloses_l57 for o in recherches)
            )
            # Le lot externe Soninkara/CNRS a été confirmé par le référent.
            # Les 73 sens complémentaires restent des attestations SNK-RES,
            # avec provenance/ID source, droits documentaires à vérifier et
            # gloses distinctes. Ils ne créent pas de nouvelles têtes lexicales.
            external_confirmed = [
                o for o in recherches
                if any(marker in o["source"] for marker in ("candidate_id=EXT-", "candidate_id=MERGED-", "candidate_id=RECH23-"))
                and any(marker in o["source"] for marker in ("source_license=rights_to_verify", "source_license=domaine_public"))
            ]
            gloses_external = [glose_cle(o["francais"]) for o in external_confirmed]
            external_referent_attestations = (
                bool(external_confirmed)
                and all("valide_par_referent" in o["statut"] for o in external_confirmed)
                and all(gloses_external)
                and len(gloses_external) == len(set(gloses_external))
                and not any(
                    glose_cle(o["francais"]) in gloses_external
                    for o in centrales
                )
            )
            direct_referent_homonyms = (
                k in DIRECT_REFERENT_HOMONYM_GROUPS
                and {o["id"] for o in tete_uniques} == DIRECT_REFERENT_HOMONYM_GROUPS[k]
                and all("valide_par_referent" in o["statut"] for o in recherches)
                and all(glose_cle(o["francais"]) for o in tete_uniques)
                and len({glose_cle(o["francais"]) for o in tete_uniques}) == len(tete_uniques)
            )
            if (
                not lot_t_w_valide
                and not integration_documentaire_valide
                and not l57_l70_homonymes_valides
                and not external_referent_attestations
                and not direct_referent_homonyms
            ):
                doublons.append((k, occurrences))          # vraie duplication
        elif len({o["id"] for o in occurrences}) > 1:
            renvois.append((k, occurrences))               # mot en variante ailleurs

    print(f"{len(lignes)} entrées, {len(par_forme)} formes distinctes.")
    print(f"  doublons d'entrée (même mot principal) : {len(doublons)}")
    print(f"  formes citées en variante dans une autre entrée : {len(renvois)} "
          f"(renvois, pas des doublons)")
    for k, occ in sorted(doublons):
        details = " ; ".join(f'{o["id"]} ({o["forme"]})' for o in occ)
        print(f"  ⚠ {k} → {details}")
    if "--tout" in argv:
        for k, occ in sorted(renvois):
            details = " ; ".join(f'{o["id"]} ({o["forme"]})' for o in occ)
            print(f"  · {k} → {details}")

    if "--csv" in argv:
        sortie = Path(argv[argv.index("--csv") + 1])
        sortie.parent.mkdir(parents=True, exist_ok=True)
        with sortie.open("w", encoding="utf-8", newline="") as fh:
            w = csv.writer(fh, delimiter=";")
            w.writerow(["cle_normalisee", "identifiants", "formes"])
            for k, occ in sorted(doublons + renvois):
                w.writerow([k, " | ".join(o["id"] for o in occ),
                            " | ".join(o["forme"] for o in occ)])
        print(f"rapport : {sortie}")

    if "--strict" in argv and doublons:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
