#!/usr/bin/env python3
"""Validate the categorized lexical import and its audio review queue."""
from __future__ import annotations
import csv
import re
import sys
import unicodedata
from pathlib import Path

LEXICON = Path("data/source/lexique-soninke-fr-base.csv")
AUDIO_QUEUE = Path("data/source/audio-queue-mots-document-2026-12-18.csv")
COLLISIONS = Path("data/reports/collisions-mots-document-2026-12-18.csv")
SOURCE_PREFIX = "Mots soninké.docx — "

def key(value: str) -> str:
    value = unicodedata.normalize("NFD", (value or "").strip().lower())
    value = "".join(c for c in value if not (unicodedata.combining(c) and c in "\u0300\u0301\u0302\u0304\u030c"))
    value = re.sub(r"[-‐‑–—]", " ", value)
    value = re.sub(r"[’`]", "'", value)
    value = re.sub(r"\s+", " ", value)
    return value.strip()

def read_csv(path: Path, delimiter: str = ";") -> list[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream, delimiter=delimiter))

def fail(message: str) -> None:
    print(f"ERREUR: {message}", file=sys.stderr)
    raise SystemExit(1)

def main() -> None:
    for path in (LEXICON, AUDIO_QUEUE, COLLISIONS):
        if not path.is_file() or path.stat().st_size == 0:
            fail(f"fichier absent ou vide : {path}")

    lexicon = read_csv(LEXICON)
    ids = [row.get("id", "").strip() for row in lexicon]
    if any(not value for value in ids):
        fail("identifiant lexical vide")
    if len(ids) != len(set(ids)):
        fail("identifiants lexicaux dupliqués")

    imported = [row for row in lexicon if row.get("source", "").startswith(SOURCE_PREFIX)]
    if not imported:
        fail("aucune entrée importée depuis le document")
    for row in imported:
        for field in ("soninke", "francais", "categorie", "source", "statut"):
            if not row.get(field, "").strip():
                fail(f"champ {field} vide pour {row.get('id')}")
        if "a_verifier" not in row.get("statut", ""):
            fail(f"statut non prudent pour {row.get('id')}: {row.get('statut')}")
        if re.search(r"valide_par_referent|fourni_par_referent", row.get("statut", "")):
            fail(f"entrée candidate présentée comme validée : {row.get('id')}")

    queue = read_csv(AUDIO_QUEUE)
    queue_keys = [key(row.get("soninke", "")) for row in queue]
    if any(not value for value in queue_keys):
        fail("forme soninké vide dans la file audio")
    if len(queue_keys) != len(set(queue_keys)):
        fail("forme dupliquée dans la file audio")
    for row in queue:
        if row.get("audio_path", "").strip():
            fail(f"audio pré-associé sans contrôle : {row.get('soninke')}")
        if row.get("validation_audio") != "non_valide":
            fail(f"audio marqué validé sans écoute : {row.get('soninke')}")

    collisions = read_csv(COLLISIONS)
    for row in collisions:
        if not row.get("soninke") or not row.get("francais_document") or not row.get("id_lexique"):
            fail("ligne de collision incomplète")

    print(f"Lexique : {len(lexicon)} entrées, {len(imported)} issues du document.")
    print(f"File audio : {len(queue)} formes à associer/enregistrer.")
    print(f"Collisions : {len(collisions)} sens/gloses à arbitrer.")
    print("Validation structurelle réussie.")

if __name__ == "__main__":
    main()
