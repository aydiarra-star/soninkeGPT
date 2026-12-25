#!/usr/bin/env python3
"""Validate the isolated, referent-approved 200-word audio queue for lot 24."""
from __future__ import annotations
import argparse, csv, json, unicodedata, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUEUE = ROOT / "data/source/audio-lot-24-validated-queue.csv"
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
MEMORY = ROOT / "data/voice-memory.json"
QUEUE_REL = "data/source/audio-lot-24-validated-queue.csv"
VALID = {"valide_par_referent", "valide_par_referent_linguistique", "validated_by_referent"}

def key(value: str) -> str:
    return " ".join(unicodedata.normalize("NFC", str(value or "")).replace("’", "'").replace("‘", "'").casefold().split())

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

def validate_queue(post_generation: bool = False):
    queue = read_csv(QUEUE)
    lexicon = read_csv(LEXICON)
    memory = json.loads(MEMORY.read_text(encoding="utf-8"))
    if len(queue) != 200:
        raise ValueError(f"Lot 24 doit contenir exactement 200 lignes, trouvé: {len(queue)}")
    identities = [key(row.get("soninke", "")) for row in queue]
    if any(not value for value in identities) or len(set(identities)) != 200:
        raise ValueError("Identité Soninké vide ou doublon dans la file.")
    by_id = {row.get("id", ""): row for row in lexicon}
    audio_by_key = {key(item.get("text", "")): item for item in memory.get("audio", [])}
    for row in queue:
        word = row.get("soninke", "").strip()
        if not row.get("francais", "").strip():
            raise ValueError(f"Traduction française absente: {word}")
        if row.get("validation_status", "").strip().casefold() not in VALID:
            raise ValueError(f"Validation référent absente: {word}")
        source = by_id.get(row.get("lexicon_id", ""))
        if not source or key(source.get("soninke", "")) != key(word):
            raise ValueError(f"Référence lexicale non concordante: {word} / {row.get('lexicon_id')}")
        source_status = {part.strip().casefold() for part in source.get("statut", "").split(";")}
        if not source_status.intersection(VALID):
            raise ValueError(f"Statut source non validé par le référent: {word}")
        if not source.get("francais", "").strip():
            raise ValueError(f"Glose française source absente: {word}")
        item = audio_by_key.get(key(word))
        if not post_generation and item:
            raise ValueError(f"Un audio existe déjà pour {word}; lot à recalculer avant génération.")
        if post_generation:
            if not item or item.get("kind") != "voice_clone_unreviewed":
                raise ValueError(f"Audio généré manquant ou statut inattendu: {word}")
            if item.get("generation_queue") != QUEUE_REL:
                raise ValueError(f"Provenance de génération incorrecte: {word}")
            path = ROOT / item.get("url", "")
            if not path.is_file() or not valid_wav(path):
                raise ValueError(f"WAV absent, vide, silencieux ou invalide: {word}")
    if not post_generation:
        existing = {key(item.get("text", "")) for item in memory.get("audio", [])}
        overlap = existing.intersection(identities)
        if overlap:
            raise ValueError("Des mots de la file ont déjà un audio: " + ", ".join(sorted(overlap)))
    print(f"Lot 24: {len(queue)}/200 identités uniques; validations lexicales et gloses françaises présentes.")
    print("Traductions anglaises: à contrôler pour les 200 entrées; aucune intégration lexicale ne doit précéder ce contrôle.")
    if post_generation:
        print("Contrôle post-génération réussi: 200 WAV lisibles, non silencieux, non validés et associés à la file lot 24.")
    else:
        print("Contrôle pré-génération réussi: aucun audio exact préexistant; aucun fichier validé ne sera remplacé.")
    return queue

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--post-generation", action="store_true")
    args = parser.parse_args()
    validate_queue(args.post_generation)
