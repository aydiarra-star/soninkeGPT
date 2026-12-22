#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Audite les répétitions, homonymes et renvois du lexique sans détruire les sources.

Les répétitions exactes déjà documentées sont autorisées par identifiants dans
data/source/lexique-repetitions-autorisees-2026-12-22.csv. Toute nouvelle
répétition exacte non répertoriée fait échouer --strict. Les homonymes (même
forme principale, gloses distinctes) sont rapportés séparément et conservés.
Les anomalies structurelles (ID absent/dupliqué ou forme principale absente)
font également échouer --strict.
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
ALLOWLIST = Path("data/source/lexique-repetitions-autorisees-2026-12-22.csv")


def charger_cle():
    chemin = Path(__file__).with_name("import_extraction_sans_doublons.py")
    spec = importlib.util.spec_from_file_location("_imp", chemin)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Impossible de charger la normalisation : {chemin}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.cle


def normaliser_glose(texte: str) -> str:
    """Normalise une glose uniquement pour comparaison ; la source reste intacte."""
    texte = unicodedata.normalize("NFD", str(texte or "").casefold())
    caracteres = []
    accents_francais = {chr(0x0300), chr(0x0301), chr(0x0302)}
    for caractere in texte:
        # Retirer les accents français usuels, mais préserver les signes
        # distinctifs soninkés, notamment le tilde de ñ.
        if caractere in accents_francais:
            continue
        if caractere.isalnum() or unicodedata.combining(caractere):
            caracteres.append(caractere)
        else:
            caracteres.append(" ")
    normalise = unicodedata.normalize("NFC", "".join(caracteres))
    return re.sub(r"\s+", " ", normalise).strip()


def charger_autorisations():
    with ALLOWLIST.open(encoding="utf-8", newline="") as fichier:
        rows = csv.DictReader(fichier, delimiter=";")
        return {
            (row["cle_normalisee"].strip(), frozenset(
                identifiant.strip() for identifiant in row["identifiants"].split("|") if identifiant.strip()
            ))
            for row in rows
        }


def auditer(lignes, cle, autorisations):
    par_forme = defaultdict(list)
    anomalies = []
    ids = set()
    for numero, ligne in enumerate(lignes, start=2):
        identifiant = (ligne.get("id") or "").strip()
        tete = (ligne.get("soninke") or "").strip()
        if not identifiant:
            anomalies.append(f"ligne {numero}: identifiant absent")
        elif identifiant in ids:
            anomalies.append(f"ligne {numero}: identifiant dupliqué {identifiant}")
        else:
            ids.add(identifiant)
        if not tete:
            anomalies.append(f"ligne {numero}: forme principale absente")
            continue
        for forme in [tete, *(ligne.get("variantes") or "").split(",")]:
            if forme and forme.strip():
                par_forme[cle(forme)].append((identifiant, forme.strip(), tete, ligne))

    repetitions_autorisees, repetitions_non_autorisees, homonymes, renvois = [], [], [], []
    for cle_forme, occurrences in par_forme.items():
        tetes = [item for item in occurrences if cle(item[2]) == cle_forme]
        ids_tetes = {item[0] for item in tetes if item[0]}
        if len(ids_tetes) > 1:
            gloses = {normaliser_glose(item[3].get("francais", "")) for item in tetes}
            if len(gloses) > 1:
                homonymes.append((cle_forme, occurrences))
            else:
                autorisation = (cle_forme, frozenset(ids_tetes))
                groupe = (cle_forme, occurrences)
                if autorisation in autorisations:
                    repetitions_autorisees.append(groupe)
                else:
                    repetitions_non_autorisees.append(groupe)
        elif len({item[0] for item in occurrences if item[0]}) > 1:
            renvois.append((cle_forme, occurrences))
    return repetitions_autorisees, repetitions_non_autorisees, homonymes, renvois, anomalies


def main(argv: list[str]) -> int:
    cle = charger_cle()
    with LEXIQUE.open(encoding="utf-8", newline="") as fichier:
        lignes = list(csv.DictReader(fichier, delimiter=";"))
    autorisations = charger_autorisations()
    autorisees, non_autorisees, homonymes, renvois, anomalies = auditer(lignes, cle, autorisations)

    print(f"{len(lignes)} entrées analysées.")
    print(f"  répétitions identiques archivées et autorisées : {len(autorisees)}")
    print(f"  répétitions identiques non autorisées : {len(non_autorisees)}")
    print(f"  homonymes conservés (même forme, gloses distinctes) : {len(homonymes)}")
    print(f"  formes citées en variante dans une autre entrée : {len(renvois)} (renvois)")
    print(f"  anomalies structurelles : {len(anomalies)}")
    for cle_forme, occurrences in sorted(non_autorisees):
        details = " ; ".join(f"{identifiant} ({forme})" for identifiant, forme, _, _ in occurrences)
        print(f"  ERREUR répétition non autorisée : {cle_forme} → {details}")
    for anomalie in anomalies:
        print(f"  ERREUR : {anomalie}")
    if "--tout" in argv:
        for cle_forme, occurrences in sorted(homonymes):
            details = " ; ".join(f"{identifiant} ({forme})" for identifiant, forme, _, _ in occurrences)
            print(f"  ≈ {cle_forme} → {details} (homonymes conservés)")
        for cle_forme, occurrences in sorted(renvois):
            details = " ; ".join(f"{identifiant} ({forme})" for identifiant, forme, _, _ in occurrences)
            print(f"  · {cle_forme} → {details}")
    if "--csv" in argv:
        index = argv.index("--csv")
        if index + 1 >= len(argv):
            print("ERREUR : --csv exige un chemin de sortie.", file=sys.stderr)
            return 2
        sortie = Path(argv[index + 1])
        sortie.parent.mkdir(parents=True, exist_ok=True)
        with sortie.open("w", encoding="utf-8", newline="") as fichier:
            writer = csv.writer(fichier, delimiter=";")
            writer.writerow(["type", "cle_normalisee", "identifiants", "formes", "gloses"])
            for type_audit, groupes in (
                ("repetition_autorisee", autorisees),
                ("repetition_non_autorisee", non_autorisees),
                ("homonyme", homonymes),
                ("renvoi", renvois),
            ):
                for cle_forme, occurrences in sorted(groupes):
                    writer.writerow([
                        type_audit, cle_forme,
                        " | ".join(item[0] for item in occurrences),
                        " | ".join(item[1] for item in occurrences),
                        " | ".join(item[3].get("francais", "") for item in occurrences),
                    ])
        print(f"rapport : {sortie}")
    return 1 if "--strict" in argv and (non_autorisees or anomalies) else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
