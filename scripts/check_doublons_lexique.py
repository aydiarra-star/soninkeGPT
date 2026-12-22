#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Contrôle les doublons lexicaux sans confondre homonymes et confirmations.

Les formes sont comparées sans tenir compte de la casse, des tirets, des
apostrophes typographiques ni des numéros d'homonyme. Les lettres soninkées
et les diacritiques sont conservés.

Une entrée T–W explicitement validée peut confirmer une entrée antérieure
non validée de même forme et de même glose : le chargeur fusionne alors les
deux enregistrements à l'exécution. Les sens distincts restent séparés.
Deux enregistrements non validés identiques, deux enregistrements validés
identiques, ou plusieurs doublons du même sens restent bloquants.

Usage :
    python3 scripts/check_doublons_lexique.py
    python3 scripts/check_doublons_lexique.py --strict
    python3 scripts/check_doublons_lexique.py --csv data/reports/doublons.csv
"""

from __future__ import annotations

import csv
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

LEXIQUE = Path("data/source/lexique-soninke-fr-base.csv")
BATCH_SOURCE = (
    "Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22"
)
VALIDATED_STATUSES = {
    "valide_par_referent_linguistique",
    "valide_par_referent",
    "validation_referent_utilisateur",
}


def cle(mot: str) -> str:
    """Normalise la forme sans effacer les lettres ni les tons soninkés."""
    mot = unicodedata.normalize("NFC", str(mot or "").strip().lower())
    mot = re.sub(r"-", " ", mot)
    mot = re.sub(r"[’`]", "'", mot)
    mot = re.sub(r"\s*\d+$", "", mot)
    mot = "".join(
        c for c in mot
        if c.isalnum() or unicodedata.combining(c) or c in "' "
    )
    return re.sub(r"\s+", " ", mot).strip()


def cle_sens(glosse: str) -> str:
    """Normalise seulement la casse et la ponctuation pour comparer les gloses."""
    texte = unicodedata.normalize("NFC", str(glosse or "")).casefold()
    texte = "".join(
        c for c in texte
        if c.isalnum() or unicodedata.combining(c) or c.isspace()
    )
    return re.sub(r"\s+", " ", texte).strip()


def statut_valide(statut: str) -> bool:
    valeurs = {
        item.strip().casefold()
        for item in re.split(r"[;|,]", str(statut or ""))
        if item.strip()
    }
    return bool(valeurs & VALIDATED_STATUSES)


def confirmation_ou_homonymie_validee(occurrences: list[dict]) -> bool:
    """Autorise seulement les collisions explicitement couvertes par le lot T–W.

    Pour un même sens, un couple (une ligne T–W validée + une ligne antérieure
    non validée) est une confirmation que le chargeur sait fusionner. Toute
    autre répétition du même sens reste bloquante. Les sens distincts du lot
    validé sont conservés comme homonymes. Une même ligne peut apparaître deux
    fois si sa variante répète sa propre forme : elle n'est comptée qu'une fois.
    """
    occurrences = list({row["id"]: row for row in occurrences}.values())
    if not any(
        row.get("source", "").strip() == BATCH_SOURCE
        and statut_valide(row.get("statut", ""))
        for row in occurrences
    ):
        return False

    par_sens: dict[str, list[dict]] = defaultdict(list)
    for row in occurrences:
        par_sens[cle_sens(row.get("francais", ""))].append(row)

    for same_sense in par_sens.values():
        if len(same_sense) <= 1:
            continue
        validated = [row for row in same_sense if statut_valide(row.get("statut", ""))]
        unvalidated = [row for row in same_sense if not statut_valide(row.get("statut", ""))]
        if len(same_sense) != 2 or len(validated) != 1 or len(unvalidated) != 1:
            return False
    return True


def analyser_lignes(lignes: list[dict]) -> tuple[list, list, int]:
    par_forme: dict[str, list[dict]] = defaultdict(list)
    for ligne in lignes:
        formes = [ligne.get("soninke", ""), *(ligne.get("variantes") or "").split(",")]
        for forme in formes:
            if forme and forme.strip():
                par_forme[cle(forme)].append({
                    "id": ligne.get("id", ""),
                    "forme": forme.strip(),
                    "principale": ligne.get("soninke", ""),
                    "francais": ligne.get("francais", ""),
                    "statut": ligne.get("statut", ""),
                    "source": ligne.get("source", ""),
                })

    doublons, renvois = [], []
    confirmations = 0
    for key, occurrences in par_forme.items():
        tete = [row for row in occurrences if cle(row["principale"]) == key]
        if len({row["id"] for row in tete}) > 1:
            if confirmation_ou_homonymie_validee(tete):
                confirmations += 1
            else:
                doublons.append((key, occurrences))
        elif len({row["id"] for row in occurrences}) > 1:
            renvois.append((key, occurrences))
    return doublons, renvois, confirmations


def main(argv: list[str]) -> int:
    with LEXIQUE.open(encoding="utf-8", newline="") as stream:
        lignes = [row for row in csv.DictReader(stream, delimiter=";") if row.get("id")]

    doublons, renvois, confirmations = analyser_lignes(lignes)
    print(f"{len(lignes)} entrées.")
    print(f"  doublons non résolus (même forme et même sens) : {len(doublons)}")
    print(f"  confirmations/homonymies explicitement validées T–W : {confirmations}")
    print(f"  formes citées en variante dans une autre entrée : {len(renvois)} (renvois)")

    for key, occurrences in sorted(doublons):
        details = " ; ".join(
            f"{row['id']} ({row['forme']} → {row['francais']})"
            for row in occurrences
        )
        print(f"  ⚠ {key} → {details}")

    if "--tout" in argv:
        for key, occurrences in sorted(renvois):
            details = " ; ".join(
                f"{row['id']} ({row['forme']})" for row in occurrences
            )
            print(f"  · {key} → {details}")

    if "--csv" in argv:
        index = argv.index("--csv")
        if index + 1 >= len(argv):
            raise SystemExit("--csv exige un chemin de sortie")
        sortie = Path(argv[index + 1])
        sortie.parent.mkdir(parents=True, exist_ok=True)
        with sortie.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream, delimiter=";")
            writer.writerow(["cle_normalisee", "identifiants", "formes"])
            for key, occurrences in sorted(doublons + renvois):
                writer.writerow([
                    key,
                    " | ".join(row["id"] for row in occurrences),
                    " | ".join(row["forme"] for row in occurrences),
                ])
        print(f"rapport : {sortie}")

    if "--strict" in argv and doublons:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
