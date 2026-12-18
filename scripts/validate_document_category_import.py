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
TRIAGE = Path("data/reports/triage-collisions-mots-document-2026-12-18.csv")
ARBITRATION = Path("data/reports/arbitrage-manuel-collisions-mots-document-2026-12-18.csv")
RETRY_QUEUE = Path("data/source/audio-retry-queue-next-100.csv")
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
    for path in (LEXICON, AUDIO_QUEUE, COLLISIONS, TRIAGE, ARBITRATION, RETRY_QUEUE):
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

    triage = read_csv(TRIAGE)
    if len(triage) != len(collisions):
        fail(f"le prétri doit couvrir toutes les collisions : {len(triage)} / {len(collisions)}")
    allowed_triage = {
        "distinction_explicite_a_preserver", "fonction_grammaticale_a_verifier",
        "source_incomplete_a_documenter", "repere_temporel_ou_calendrier",
        "gloses_proches_a_confirmer", "polysemie_ou_homonymie_possible",
        "divergence_semantique_a_arbitrer",
    }
    if any(row.get("classe_triage") not in allowed_triage for row in triage):
        fail("classe de prétri absente ou inconnue")
    if any(not row.get("action_recommandee", "").strip() for row in triage):
        fail("action recommandée absente du prétri")

    arbitration = read_csv(ARBITRATION)
    sensitive = [row for row in triage if row.get("classe_triage") in {
        "fonction_grammaticale_a_verifier", "polysemie_ou_homonymie_possible"
    }]
    if len(arbitration) != len(sensitive):
        fail(f"registre d'arbitrage incomplet : {len(arbitration)} / {len(sensitive)}")
    expected = {(row.get("soninke"), row.get("id_lexique"), row.get("classe_triage")) for row in sensitive}
    actual = {(row.get("soninke"), row.get("id_lexique"), row.get("classe_triage")) for row in arbitration}
    if actual != expected:
        fail("le registre ne correspond pas exactement aux collisions ciblees")
    required_arbitration = ("decision", "motif_provisoire", "preuve_requise", "traitement_suggere", "risque_si_fusion")
    if any(not row.get(field, "").strip() for row in arbitration for field in required_arbitration):
        fail("champ d'arbitrage manquant")
    if any(row.get("decision") != "a_arbitrer" for row in arbitration):
        fail("une collision a ete tranchee sans validation explicite")

    retry = read_csv(RETRY_QUEUE, ",")
    doc_batch = [row for row in retry if row.get("batch_cible") == "DOC-2026-12-18-LOT-001"]
    retry_keys = [key(row.get("soninke", "")) for row in doc_batch]
    if len(doc_batch) != 100:
        fail(f"le premier lot audio doit contenir 100 formes, trouvé {len(doc_batch)}")
    if len(retry_keys) != len(set(retry_keys)):
        fail("forme dupliquée dans le premier lot audio")
    if any(row.get("statut") != "a_regenerer_lot_suivant" for row in doc_batch):
        fail("statut inattendu dans le premier lot audio")

    print(f"Lexique : {len(lexicon)} entrées, {len(imported)} issues du document.")
    print(f"File audio : {len(queue)} formes à associer/enregistrer.")
    print(f"Collisions : {len(collisions)} sens/gloses à arbitrer ({len(triage)} prétriées).")
    print(f"Registre d’arbitrage : {len(arbitration)} collisions sensibles documentées, toutes laissées à arbitrer.")
    print(f"Premier lot audio : {len(doc_batch)} formes prêtes pour génération/revue.")
    print("Validation structurelle réussie.")

if __name__ == "__main__":
    main()
