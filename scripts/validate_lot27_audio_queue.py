#!/usr/bin/env python3
"""Fail-closed checks for the 800 referent-approved entries in audio lot 27."""
from __future__ import annotations
import argparse, csv, hashlib, json, unicodedata, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUEUE = ROOT / "data/source/audio-lot-27-validated-queue.csv"
REVIEW = ROOT / "data/review/lot27-candidates-800-validation-queue.csv"
MEMORY = ROOT / "data/voice-memory.json"
QUEUE_REL = "data/source/audio-lot-27-validated-queue.csv"
VALID = {"validated_by_referent"}

def key(value: str) -> str:
    value = unicodedata.normalize("NFC", str(value or ""))
    return " ".join(value.replace("’", "'").replace("‘", "'").casefold().split())

def read_csv(path: Path):
    with path.open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle, delimiter=";"))

def valid_wav(path: Path) -> bool:
    try:
        with wave.open(str(path), "rb") as wav:
            if wav.getnframes() < 1 or wav.getframerate() < 1 or wav.getcomptype() != "NONE":
                return False
            raw = wav.readframes(wav.getnframes())
            if not raw:
                return False
            if wav.getsampwidth() == 2:
                from array import array
                import sys
                samples = array("h")
                samples.frombytes(raw)
                if sys.byteorder != "little":
                    samples.byteswap()
                return any(samples)
            if wav.getsampwidth() == 1:
                return any(sample != 128 for sample in raw)
            return any(raw)
    except (OSError, EOFError, ValueError, wave.Error):
        return False

def validate(post_generation: bool = False):
    queue = read_csv(QUEUE)
    review = read_csv(REVIEW)
    memory = json.loads(MEMORY.read_text(encoding="utf-8"))
    if len(queue) != 800 or len(review) != 800:
        raise ValueError(f"Il faut exactement 800 lignes dans les deux fichiers (file={len(queue)}, revue={len(review)}).")
    review_by_id = {row.get("candidate_id", ""): row for row in review}
    if len(review_by_id) != 800:
        raise ValueError("Identifiants de candidats manquants ou dupliqués.")
    identities = [key(row.get("soninke", "")) for row in queue]
    if any(not value for value in identities):
        raise ValueError("Une forme soninké est vide.")
    unique = set(identities)
    if len(unique) != 799:
        raise ValueError(f"Nombre de formes distinctes inattendu: {len(unique)} (attendu 799).")
    audio_by_key = {key(item.get("text", "")): item for item in memory.get("audio", [])}
    existing = {word: audio_by_key[word] for word in unique if word in audio_by_key}
    if not post_generation:
        if set(existing) != {"maro"}:
            raise ValueError(f"Chevauchement audio inattendu avant génération: {sorted(existing)}")
        maro = existing["maro"]
        if maro.get("kind") != "recorded" or key(maro.get("francais", "")) != "riz":
            raise ValueError("L'audio enregistré existant de Maro (riz) ne correspond pas à l'attestation validée.")
    else:
        if set(existing) != unique:
            raise ValueError(f"Audios absents après génération: {sorted(unique - set(existing))[:20]}")
    for row in queue:
        word = row.get("soninke", "").strip()
        cid = row.get("candidate_id", "")
        source = review_by_id.get(cid)
        if not source or source.get("review_status", "").strip() != "validated_by_referent":
            raise ValueError(f"Validation référent absente pour {cid}: {word}")
        expected_word = (source.get("correction_soninke") or source.get("soninke") or "").strip()
        if key(expected_word) != key(word):
            raise ValueError(f"Forme différente du registre de validation: {cid} / {word}")
        expected_fr = (source.get("correction_francais") or source.get("francais") or "").strip()
        if expected_fr and row.get("francais", "").strip() != expected_fr:
            raise ValueError(f"Glose française différente du registre validé: {cid} / {word}")
        if row.get("validation_status", "").strip().casefold() not in VALID:
            raise ValueError(f"Validation audio linguistique absente: {word}")
    # ñambi est une même prononciation pour deux sens validés distincts: conserver les deux lignes.
    homonyms = [row for row in queue if key(row.get("soninke", "")) == "ñambi"]
    if len(homonyms) != 2 or len({row.get("francais", "").strip() for row in homonyms}) != 2:
        raise ValueError("Les deux sens distincts de ñambi doivent rester présents dans la file.")
    blank_glosses = [row.get("soninke", "") for row in queue if not row.get("francais", "").strip()]
    if blank_glosses != ["Tinte"]:
        raise ValueError(f"Les gloses françaises absentes ont changé: {blank_glosses}")
    if post_generation:
        generated = 0
        for word in unique:
            item = audio_by_key[word]
            if word == "maro":
                if item.get("kind") != "recorded" or item.get("url") != "audio/snk-00265.wav":
                    raise ValueError("L'audio enregistré de Maro a été modifié.")
                continue
            if item.get("kind") != "voice_clone_unreviewed":
                raise ValueError(f"Statut inattendu pour {word}: {item.get('kind')}")
            if item.get("generation_queue") != QUEUE_REL:
                raise ValueError(f"Provenance incorrecte pour {word}")
            path = ROOT / item.get("url", "")
            if not str(path).startswith(str(ROOT / "audio/generated")) or not path.is_file() or not valid_wav(path):
                raise ValueError(f"WAV absent, silencieux ou invalide: {word}")
            generated += 1
        if generated != 798:
            raise ValueError(f"Nombre de nouveaux audios inattendu: {generated}/798.")
        if (ROOT / "data/voice-generation-errors.csv").exists():
            errors = read_csv(ROOT / "data/voice-generation-errors.csv")
            relevant = [row for row in errors if key(row.get("soninke", "")) in unique]
            if relevant:
                raise ValueError(f"{len(relevant)} échec(s) de génération consignés pour le lot 27.")
        print("Contrôle post-génération réussi: 798 nouveaux WAV valides et non validés; Maro conservé; les deux sens de ñambi préservés.")
    else:
        expected_paths = set()
        resumable = 0
        for word in unique - {"maro"}:
            original = next(row["soninke"] for row in queue if key(row["soninke"]) == word)
            digest = hashlib.sha256(original.encode("utf-8")).hexdigest()[:24]
            path = ROOT / f"audio/generated/{digest}.wav"
            expected_paths.add(path.resolve())
            if path.exists():
                if not valid_wav(path):
                    raise ValueError(f"WAV de reprise invalide, à examiner avant relance: {word}")
                resumable += 1
        # Les WAV valides laissés par une exécution interrompue sont des points
        # de reprise autorisés; aucun fichier étranger ne doit être repris.
        generated_dir = ROOT / "audio/generated"
        if generated_dir.exists():
            for path in generated_dir.glob("*.wav"):
                if path.name == "reference.wav":
                    continue
                if path.resolve() not in expected_paths:
                    raise ValueError(f"WAV généré hors file du lot 27: {path.name}")
                if not valid_wav(path):
                    raise ValueError(f"WAV de reprise invalide: {path.name}")
        print(f"Contrôle pré-génération réussi: 800 lignes validées, 799 formes distinctes, {resumable} WAV valides à reprendre, {798-resumable} à générer; Maro déjà enregistré.")
        print("Note: Tinte n'a pas de glose française; ñambi conserve ses deux sens séparés.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--post-generation", action="store_true")
    args = parser.parse_args()
    validate(args.post_generation)
