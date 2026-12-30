#!/usr/bin/env python3
"""Safely integrate the 199 user-confirmed WAVs from SoninkeGPT lot 24."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import shutil
import unicodedata
import wave
import zipfile
from pathlib import Path

QUEUE_REL = "data/source/audio-lot-24-validated-queue.csv"
ARTIFACT_RUN_ID = 51818262018
ARTIFACT_ID = 17868759514
VALIDATION_DATE = "2026-12-26"
VALIDATION_SOURCE = (
    "Confirmation explicite de l’utilisateur après écoute du lot 24 "
    "(199 fichiers WAV disponibles; Taafiya absent)"
)


def key(value: str) -> str:
    value = unicodedata.normalize("NFC", str(value or ""))
    return " ".join(value.replace("’", "'").replace("‘", "'").casefold().split())


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def valid_wav(path: Path) -> bool:
    try:
        with wave.open(str(path), "rb") as wav:
            if wav.getnframes() < 1 or wav.getframerate() < 1:
                return False
            if wav.getcomptype() != "NONE":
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


def integrate(artifact_zip: Path, repo_root: Path) -> dict:
    repo_root = repo_root.resolve()
    queue_path = repo_root / QUEUE_REL
    manifest_path = repo_root / "data/voice-memory.json"
    if not queue_path.is_file() or not manifest_path.is_file():
        raise ValueError("File de lot 24 ou manifeste courant absent.")

    with queue_path.open(encoding="utf-8-sig", newline="") as stream:
        queue = list(csv.DictReader(stream, delimiter=";"))
    if len(queue) != 200:
        raise ValueError(f"File lot 24 attendue: 200 lignes; trouvé: {len(queue)}.")
    queue_by_key = {key(row.get("soninke", "")): row for row in queue}
    if "" in queue_by_key or len(queue_by_key) != 200:
        raise ValueError("Identités vides ou doublons dans la file lot 24.")
    valid_statuses = {"valide_par_referent", "valide_par_referent_linguistique", "validated_by_referent"}
    if any(key(row.get("validation_status", "")) not in valid_statuses or not row.get("francais", "").strip() for row in queue):
        raise ValueError("Une entrée de la file n’a pas de validation référent ou de glose française.")

    with zipfile.ZipFile(artifact_zip) as archive:
        names = set(archive.namelist())
        if "voice-memory.json" not in names:
            raise ValueError("Le manifeste de l'artefact est absent.")
        artifact_memory = json.loads(archive.read("voice-memory.json"))
        candidates = [
            item for item in artifact_memory.get("audio", [])
            if item.get("generation_queue") == QUEUE_REL
        ]
        if len(candidates) != 199:
            raise ValueError(f"199 entrées lot 24 attendues dans l'artefact; trouvé: {len(candidates)}.")
        if any(item.get("kind") != "voice_clone_unreviewed" for item in candidates):
            raise ValueError("Statut source inattendu dans les audios lot 24.")

        candidate_keys = [key(item.get("text", "")) for item in candidates]
        if len(set(candidate_keys)) != 199 or any(k not in queue_by_key for k in candidate_keys):
            raise ValueError("Identités de l'artefact différentes de la file approuvée.")
        missing = set(queue_by_key) - set(candidate_keys)
        if len(missing) != 1 or key("Taafiya") not in missing:
            raise ValueError("La seule entrée absente attendue est Taafiya.")

        errors_name = "voice-generation-errors.csv"
        if errors_name not in names:
            raise ValueError("Le journal d'erreur de génération est absent.")
        errors = archive.read(errors_name).decode("utf-8-sig")
        if "taafiya" not in errors.casefold():
            raise ValueError("Le journal ne confirme pas l'échec isolé de Taafiya.")

        current = json.loads(manifest_path.read_text(encoding="utf-8"))
        current_audio = current.setdefault("audio", [])
        current_pending = current.setdefault("pending", [])
        audio_by_key = {key(item.get("text", "")): item for item in current_audio}
        pending_by_key = {key(item.get("text", "")) for item in current_pending}

        added, already = [], []
        file_records = []
        gloss_mismatches = []
        for source_item in candidates:
            word_key = key(source_item["text"])
            row = queue_by_key[word_key]
            # Pronunciation approval does not authorize rewriting lexical glosses.
            # Keep the artifact metadata untouched and report any discrepancy
            # against the already-approved queue for separate linguistic review.
            if key(row.get("francais", "")) != key(source_item.get("francais", "")):
                gloss_mismatches.append({
                    "text": source_item["text"],
                    "approved_queue_gloss": row.get("francais", ""),
                    "audio_artifact_gloss": source_item.get("francais", ""),
                })
            rel = source_item.get("url", "")
            if not rel.startswith("audio/generated/") or not rel.endswith(".wav"):
                raise ValueError(f"Chemin WAV inattendu pour {source_item['text']}: {rel}")
            archive_path = rel
            if archive_path not in names:
                raise ValueError(f"WAV absent de l'artefact: {rel}")
            target = repo_root / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            # Extract one file at a time; never overwrite a pre-existing WAV.
            payload = archive.read(archive_path)
            staged = artifact_zip.parent / (target.name + ".lot24-check")
            staged.write_bytes(payload)
            try:
                if not valid_wav(staged):
                    raise ValueError(f"WAV vide, silencieux ou invalide: {source_item['text']}")
                file_hash = sha256(staged)
                if target.exists():
                    if sha256(target) != file_hash:
                        raise ValueError(f"Collision de fichier: {rel}")
                else:
                    target.write_bytes(payload)
            finally:
                staged.unlink(missing_ok=True)

            existing = audio_by_key.get(word_key)
            if existing:
                if existing.get("url") != rel or existing.get("kind") != "voice_clone_validated":
                    raise ValueError(f"Entrée audio préexistante incompatible: {source_item['text']}")
                already.append(source_item["text"])
                continue

            item = dict(source_item)
            item.update({
                "kind": "voice_clone_validated",
                "validation_prononciation": "validee_par_referent_linguistique",
                "date_validation_prononciation": VALIDATION_DATE,
                "validation_prononciation_source": VALIDATION_SOURCE,
                "pronunciation_validation": "validated_by_linguistic_referent",
                "validation_date": VALIDATION_DATE,
                "validated_by": "référent linguistique du projet (confirmation explicite de l’utilisateur)",
                "publication_status": "ready_for_main_integration",
            })
            current_audio.append(item)
            audio_by_key[word_key] = item
            added.append(source_item["text"])
            file_records.append({"text": source_item["text"], "url": rel, "sha256": file_hash})

        # Remove only the 199 exact lot-24 words from pending. Keep Taafiya pending.
        before_pending = len(current_pending)
        current["pending"] = [
            item for item in current_pending
            if key(item.get("text", "")) not in set(candidate_keys)
        ]
        removed_pending = before_pending - len(current["pending"])
        if removed_pending not in (0, 199):
            raise ValueError(f"Retrait inattendu de la file pending: {removed_pending}.")

        manifest_path.write_text(
            json.dumps(current, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        report = {
            "batch": "audio-lot-24-2026-12-25",
            "source_workflow_run_id": ARTIFACT_RUN_ID,
            "source_artifact_id": ARTIFACT_ID,
            "validated_by_user": True,
            "validation_date": VALIDATION_DATE,
            "generated": 200,
            "integrated_or_already_integrated": len(added) + len(already),
            "newly_added": len(added),
            "already_present_identically": len(already),
            "failed_generation": ["Taafiya"],
            "pending_kept": ["Taafiya"],
            "pending_removed": removed_pending,
            "gloss_mismatches_for_separate_review": gloss_mismatches,
            "files": file_records,
        }
        report_path = repo_root / "data/reports/lot24-integration-report.json"
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(
            f"Lot 24: {len(added)} nouveaux WAV intégrés au manifeste; "
            f"{len(already)} déjà présents sans modification; Taafiya conservé en attente."
        )
        return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--artifact", type=Path, required=True)
    parser.add_argument("--repo-root", type=Path, default=Path.cwd())
    args = parser.parse_args()
    result = integrate(args.artifact, args.repo_root)
    print(json.dumps({k: v for k, v in result.items() if k != "files"}, ensure_ascii=False))
