#!/usr/bin/env python3
"""Safely import the 199 user-confirmed lot-22 WAVs from a workflow artifact."""
import argparse
import csv
import hashlib
import json
import shutil
import wave
from pathlib import Path
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
QUEUE = ROOT / "data/source/audio-lot-22-validated-queue.csv"
MANIFEST = ROOT / "data/voice-memory.json"
BATCH = "audio-lot-22-2026-12-25"
VALIDATOR = "référent linguistique SoninkeGPT — validation confirmée par l’utilisateur"


def norm(value):
    return " ".join(unicodedata.normalize("NFC", str(value or "")).lower().split())


def read_queue(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        sample = stream.read(4096)
        stream.seek(0)
        delimiter = ";" if sample.splitlines() and sample.splitlines()[0].count(";") >= sample.splitlines()[0].count(",") else ","
        rows = list(csv.DictReader(stream, delimiter=delimiter))
    approved = {}
    for row in rows:
        status = (row.get("validation_status") or row.get("statut") or row.get("status") or "").strip().casefold()
        word = next(((row.get(k) or "").strip() for k in ("soninke", "text", "lemme_corrige", "lemme") if (row.get(k) or "").strip()), "")
        if word and status in {"valide_par_referent", "valide_par_referent_linguistique", "validated_by_referent"}:
            approved[norm(word)] = row
    return approved


def wav_ok(path):
    with wave.open(str(path), "rb") as wav:
        if wav.getnframes() < 1 or wav.getframerate() < 1 or wav.getcomptype() != "NONE":
            return False
        raw = wav.readframes(wav.getnframes())
        return bool(raw) and any(raw)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--artifact-dir", type=Path, required=True)
    args = parser.parse_args()
    artifact = args.artifact_dir
    source_manifest = artifact / "voice-memory.json"
    if not source_manifest.is_file():
        raise SystemExit("Artifact missing voice-memory.json")
    source = json.loads(source_manifest.read_text(encoding="utf-8"))
    approved = read_queue(QUEUE)
    candidates = [x for x in source.get("audio", []) if x.get("kind") == "voice_clone_unreviewed" and norm(x.get("text")) in approved]
    if len(approved) != 200:
        raise SystemExit(f"Expected 200 owner-approved queue entries, found {len(approved)}")
    if len(candidates) != 199:
        raise SystemExit(f"Expected exactly 199 generated WAVs (ra excluded), found {len(candidates)}")
    if len({norm(x.get("text")) for x in candidates}) != 199:
        raise SystemExit("Duplicate Soninke identities in lot-22 artifact")
    if any(norm(x.get("text")) == "ra" for x in candidates):
        raise SystemExit("Failed entry ra must remain excluded")

    current = json.loads(MANIFEST.read_text(encoding="utf-8"))
    existing = {norm(x.get("text")): x for x in current.get("audio", []) if x.get("text")}
    paths = {x.get("url") for x in current.get("audio", [])}
    imported = []
    already_present = []
    hashes = set()
    for item in candidates:
        word = item["text"]
        row = approved[norm(word)]
        rel = Path(item.get("url", ""))
        if rel.is_absolute() or ".." in rel.parts or rel.parts[:2] != ("audio", "generated"):
            raise SystemExit(f"Unsafe or unexpected WAV path for {word}: {rel}")
        src = artifact / rel
        if not src.is_file() or not wav_ok(src):
            raise SystemExit(f"Missing or technically invalid WAV: {word} ({rel})")
        digest = hashlib.sha256(src.read_bytes()).hexdigest()
        if digest in hashes:
            raise SystemExit(f"Duplicate WAV content detected for {word}")
        hashes.add(digest)
        target = ROOT / rel
        if norm(word) in existing:
            prior = existing[norm(word)]
            if prior.get("url") != str(rel) or not target.is_file():
                raise SystemExit(f"Conflicting existing audio identity: {word}")
            if hashlib.sha256(target.read_bytes()).hexdigest() != digest:
                raise SystemExit(f"Existing audio differs from lot-22 artifact: {word}")
            if prior.get("kind") != "voice_clone_validated":
                raise SystemExit(f"Existing identity is not already validated: {word}")
            already_present.append({"text": word, "url": str(rel), "sha256": digest})
            continue
        if str(rel) in paths:
            raise SystemExit(f"Audio path already exists in main manifest: {rel}")
        if target.exists():
            if hashlib.sha256(target.read_bytes()).hexdigest() != digest:
                raise SystemExit(f"Refusing to overwrite existing audio: {rel}")
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, target)
        entry = dict(item)
        entry["url"] = str(rel)
        entry["source"] = (row.get("source") or "").strip() or entry.get("source", "")
        entry["francais"] = (row.get("francais") or row.get("français") or "").strip() or entry.get("francais", "")
        entry["generation_queue"] = "data/source/audio-lot-22-validated-queue.csv"
        entry["kind"] = "voice_clone_validated"
        entry["linguistic_validation"] = "validated_by_referent"
        entry["pronunciation_validation"] = "validated_by_linguistic_referent"
        entry["validation_prononciation"] = "validee_par_referent_linguistique"
        entry["validation_batch"] = BATCH
        entry["validation_date"] = "2026-12-25"
        entry["validated_by"] = VALIDATOR
        entry["sha256"] = digest
        imported.append(entry)

    current["audio"].extend(imported)
    MANIFEST.write_text(json.dumps(current, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    report = ROOT / "data/reports/lot-22-audio-integration-2026-12-25.json"
    report.parent.mkdir(parents=True, exist_ok=True)
    report.write_text(json.dumps({
        "batch": BATCH,
        "user_confirmation": "199 audios explicitly listened to and validated by the user",
        "imported": len(imported) + len(already_present),
        "newly_added": len(imported),
        "already_present_identical_and_validated": already_present,
        "excluded": ["ra"],
        "status": "voice_clone_validated",
        "sha256_unique": len(hashes),
        "newly_added_sha256_unique": len(imported),
        "queue": "data/source/audio-lot-22-validated-queue.csv"
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Imported {len(imported)} user-validated lot-22 WAVs; ra excluded.")


if __name__ == "__main__":
    main()
