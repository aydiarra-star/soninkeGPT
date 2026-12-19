#!/usr/bin/env python3
"""Validate the audio intake queue for the referent-approved L57-L70 lexical lot."""
import csv
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATH = ROOT / "data/source/audio-enrichment-queue-l57-l70-2026-12-19.csv"
EXPECTED_ROWS = 134
EXPECTED_STATUS = {
    "audio_exact_indexe_a_controler": 32,
    "a_enregistrer_par_referent": 102,
}

with PATH.open(encoding="utf-8-sig", newline="") as handle:
    rows = list(csv.DictReader(handle))

assert len(rows) == EXPECTED_ROWS, f"{len(rows)} lignes au lieu de {EXPECTED_ROWS}"
assert len({r["queue_id"] for r in rows}) == len(rows), "Identifiants audio dupliqués"
assert len({r["soninke"] for r in rows}) == len(rows), "Formes soninké dupliquées"
assert all(r["validation_status"] == "valide_par_referent" for r in rows), "Forme non validée dans la file audio"
counts = Counter(r["statut_audio"] for r in rows)
assert dict(counts) == EXPECTED_STATUS, f"Répartition audio inattendue: {dict(counts)}"
for row in rows:
    if row["statut_audio"] == "a_enregistrer_par_referent":
        assert not row["audio_file_exact"], f"Faux chemin audio pour {row['soninke']}"
    elif row["statut_audio"] == "audio_exact_indexe_a_controler":
        assert row["audio_file_exact"], f"Chemin indexé absent pour {row['soninke']}"
        assert row["kind_audio"], f"Type audio absent pour {row['soninke']}"
print(f"OK: {len(rows)} formes lexicales uniques; {counts['audio_exact_indexe_a_controler']} clips exacts à contrôler; {counts['a_enregistrer_par_referent']} enregistrements référent à réaliser.")
print("Aucun WAV n'est généré, modifié ou validé par ce contrôle.")

BATCH_PATH = ROOT / "data/source/audio-recording-batch-01-l57-l70.csv"
with BATCH_PATH.open(encoding="utf-8-sig", newline="") as handle:
    batch = list(csv.DictReader(handle))
assert len(batch) == 20, f"Le premier lot doit contenir 20 formes, reçu: {len(batch)}"
queue_by_id = {r["queue_id"]: r for r in rows}
assert len({r["queue_id"] for r in batch}) == 20, "Identifiants dupliqués dans le premier lot"
for row in batch:
    source = queue_by_id.get(row["queue_id"])
    assert source, f"Forme absente de la file principale: {row['queue_id']}"
    assert source["statut_audio"] == "a_enregistrer_par_referent", f"Audio déjà indexé ou statut inattendu: {row['soninke']}"
    assert row["audio_file_a_livrer"].startswith("audio/l57-l70/"), f"Chemin de livraison inattendu: {row['audio_file_a_livrer']}"
print(f"OK: premier lot de {len(batch)} enregistrements relié à la file principale.")

# Confirm that all indexed audio paths exist in the checked-out repository.
for row in rows:
    if row["statut_audio"] == "audio_exact_indexe_a_controler":
        audio_path = ROOT / row["audio_file_exact"]
        assert audio_path.is_file(), f"Fichier audio indexé introuvable: {row['audio_file_exact']}"
        assert audio_path.stat().st_size > 44, f"Fichier WAV vide ou trop court: {row['audio_file_exact']}"
print("OK: tous les chemins audio indexés existent et ont une taille supérieure à l'en-tête WAV.")
