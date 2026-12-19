#!/usr/bin/env python3
"""Validate the audio intake queue for the referent-approved L57-L70 lexical lot."""
import csv
import wave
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
    assert row["soninke"] == source["soninke"], f"Forme différente de la file principale: {row['queue_id']}"
    assert row["francais"] == source["francais"], f"Glose différente de la file principale: {row['queue_id']}"
    assert row["categorie"] == source["categorie"], f"Catégorie différente de la file principale: {row['queue_id']}"
    assert row["audio_file_a_livrer"] == f"audio/l57-l70/{row['queue_id']}.wav", f"Chemin de livraison inattendu: {row['audio_file_a_livrer']}"
print(f"OK: premier lot de {len(batch)} enregistrements relié à la file principale.")

BATCH2_PATH = ROOT / "data/source/audio-recording-batch-02-l57-l70.csv"
with BATCH2_PATH.open(encoding="utf-8-sig", newline="") as handle:
    batch = list(csv.DictReader(handle))
assert len(batch) == 20, f"Le deuxième lot doit contenir 20 formes, reçu: {len(batch)}"
queue_by_id = {r["queue_id"]: r for r in rows}
assert len({r["queue_id"] for r in batch}) == 20, "Identifiants dupliqués dans le deuxième lot"
for row in batch:
    source = queue_by_id.get(row["queue_id"])
    assert source, f"Forme absente de la file principale: {row['queue_id']}"
    assert source["statut_audio"] == "a_enregistrer_par_referent", f"Audio déjà indexé ou statut inattendu: {row['soninke']}"
    assert row["soninke"] == source["soninke"], f"Forme différente de la file principale: {row['queue_id']}"
    assert row["francais"] == source["francais"], f"Glose différente de la file principale: {row['queue_id']}"
    assert row["categorie"] == source["categorie"], f"Catégorie différente de la file principale: {row['queue_id']}"
    assert row["audio_file_a_livrer"] == f"audio/l57-l70/{row['queue_id']}.wav", f"Chemin de livraison inattendu: {row['audio_file_a_livrer']}"
assert not ({r["queue_id"] for r in batch} & {r["queue_id"] for r in list(csv.DictReader((ROOT / "data/source/audio-recording-batch-01-l57-l70.csv").open(encoding="utf-8-sig", newline=""))) }), "Un identifiant est présent dans les deux lots"
print(f"OK: deuxième lot de {len(batch)} enregistrements relié à la file principale, sans doublon avec le premier.")


# Confirm that all indexed audio paths exist and are valid PCM WAV files.
for row in rows:
    if row["statut_audio"] == "audio_exact_indexe_a_controler":
        audio_path = ROOT / row["audio_file_exact"]
        assert audio_path.is_file(), f"Fichier audio indexé introuvable: {row['audio_file_exact']}"
        assert audio_path.stat().st_size > 44, f"Fichier WAV vide ou trop court: {row['audio_file_exact']}"
        try:
            with wave.open(str(audio_path), "rb") as wav:
                assert wav.getcomptype() == "NONE", f"Codec WAV non PCM: {row['audio_file_exact']}"
                assert wav.getnchannels() >= 1, f"Aucun canal audio: {row['audio_file_exact']}"
                assert wav.getframerate() > 0, f"Fréquence d'échantillonnage invalide: {row['audio_file_exact']}"
                assert wav.getsampwidth() in (1, 2, 3, 4), f"Profondeur PCM invalide: {row['audio_file_exact']}"
                assert wav.getnframes() > 0, f"Aucune trame audio: {row['audio_file_exact']}"
        except (wave.Error, EOFError) as exc:
            raise AssertionError(f"WAV illisible ou en-tête invalide: {row['audio_file_exact']}: {exc}") from exc
print("OK: les 32 WAV indexés existent, sont décodables en PCM et contiennent des trames audio.")
