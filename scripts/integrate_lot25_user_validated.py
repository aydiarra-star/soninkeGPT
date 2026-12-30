#!/usr/bin/env python3
"""Safely integrate the 200 explicitly user-validated Lot 25 WAVs."""
from __future__ import annotations
import argparse, csv, hashlib, io, json, shutil, unicodedata, wave, zipfile
from pathlib import Path

QUEUE_REL = "data/source/audio-lot-25-validated-queue.csv"
RUN_ID = 51935786991
ARTIFACT_ID = 17913259941
BATCH = "audio-lot-25-2026-12-27"
VALIDATION_DATE = "2026-12-27"
VALIDATION_SOURCE = "Confirmation explicite de l’utilisateur après écoute : les 200 prononciations sont sa voix authentique et sont validées."

def norm(value):
    value = unicodedata.normalize("NFC", str(value or ""))
    return " ".join(value.replace("’", "'").replace("‘", "'").casefold().split())

def digest_bytes(data):
    return hashlib.sha256(data).hexdigest()

def wav_is_valid(data):
    import tempfile, os
    fd, name = tempfile.mkstemp(suffix=".wav")
    try:
        with os.fdopen(fd, "wb") as f: f.write(data)
        with wave.open(name, "rb") as wav:
            if wav.getnframes() < 1 or wav.getframerate() < 1 or wav.getcomptype() != "NONE":
                return False
            raw = wav.readframes(wav.getnframes())
            if not raw: return False
            if wav.getsampwidth() == 2:
                from array import array
                import sys
                samples = array("h"); samples.frombytes(raw)
                if sys.byteorder != "little": samples.byteswap()
                return any(samples)
            if wav.getsampwidth() == 1: return any(x != 128 for x in raw)
            return any(raw)
    except (OSError, EOFError, ValueError, wave.Error):
        return False
    finally:
        try: os.unlink(name)
        except FileNotFoundError: pass

def read_csv_bytes(data):
    return list(csv.DictReader(io.StringIO(data.decode("utf-8-sig")), delimiter=";"))

def integrate(artifact_zip: Path, root: Path):
    root = root.resolve()
    queue_path = root / QUEUE_REL
    manifest_path = root / "data/voice-memory.json"
    if not queue_path.is_file() or not manifest_path.is_file():
        raise ValueError("File du lot 25 ou manifeste courant absent.")
    queue_bytes = queue_path.read_bytes()
    queue = read_csv_bytes(queue_bytes)
    if len(queue) != 200: raise ValueError(f"200 lignes attendues dans la file, trouvé : {len(queue)}.")
    qmap = {norm(r.get("soninke")): r for r in queue}
    if "" in qmap or len(qmap) != 200: raise ValueError("Identités vides ou doublons dans la file.")
    statuses = {"valide_par_referent", "valide_par_referent_linguistique", "validated_by_referent"}
    if any(norm(r.get("validation_status")) not in statuses or not (r.get("francais") or "").strip() for r in queue):
        raise ValueError("Une entrée de la file n’a pas de validation référent ou de glose française.")

    with zipfile.ZipFile(artifact_zip) as z:
        names = set(z.namelist())
        required = {"voice-memory.json", "audio-lot-25-validated-queue.csv"}
        if not required.issubset(names): raise ValueError("Manifeste ou file source absent de l’artefact.")
        artifact_queue = read_csv_bytes(z.read("audio-lot-25-validated-queue.csv"))
        if artifact_queue != queue: raise ValueError("La file de l’artefact diffère de la file courante du dépôt.")
        source = json.loads(z.read("voice-memory.json"))
        candidates = [x for x in source.get("audio", []) if x.get("generation_queue") == QUEUE_REL]
        if len(candidates) != 200: raise ValueError(f"200 entrées audio lot 25 attendues, trouvé : {len(candidates)}.")
        if any(x.get("kind") != "voice_clone_unreviewed" for x in candidates):
            raise ValueError("Statut source inattendu : l’artefact doit contenir les audios non revus d’origine.")
        ckeys = [norm(x.get("text")) for x in candidates]
        if len(set(ckeys)) != 200 or set(ckeys) != set(qmap):
            raise ValueError("Les 200 identités de l’artefact ne correspondent pas exactement à la file validée.")
        wav_names = {n for n in names if n.startswith("audio/generated/") and n.endswith(".wav")}
        expected_paths = {x.get("url") for x in candidates}
        if len(expected_paths) != 200 or wav_names != expected_paths:
            raise ValueError("Les chemins WAV de l’artefact ne correspondent pas exactement aux 200 entrées.")
        current = json.loads(manifest_path.read_text(encoding="utf-8"))
        audio = current.setdefault("audio", [])
        pending = current.setdefault("pending", [])
        by_key = {}
        for item in audio:
            k = norm(item.get("text"))
            if k: by_key.setdefault(k, []).append(item)
        added, upgraded, already, file_records, gloss_mismatches = [], [], [], [], []
        for source_item in candidates:
            word = source_item["text"]; k = norm(word); row = qmap[k]
            if norm(source_item.get("francais")) != norm(row.get("francais")):
                gloss_mismatches.append({"text": word, "approved_queue_gloss": row.get("francais", ""), "artifact_audio_gloss": source_item.get("francais", "")})
            rel = source_item.get("url", "")
            p = Path(rel)
            if p.is_absolute() or ".." in p.parts or p.parts[:2] != ("audio", "generated") or p.suffix != ".wav":
                raise ValueError(f"Chemin WAV non autorisé pour {word}: {rel}")
            payload = z.read(rel)
            if not wav_is_valid(payload): raise ValueError(f"WAV absent, vide, silencieux ou invalide: {word}")
            sha = digest_bytes(payload)
            target = root / p
            existing_matches = by_key.get(k, [])
            if len(existing_matches) > 1: raise ValueError(f"Plusieurs entrées audio existantes pour {word}; revue manuelle nécessaire.")
            if target.exists() and digest_bytes(target.read_bytes()) != sha:
                raise ValueError(f"Refus d’écraser un fichier WAV existant: {rel}")
            if not target.exists():
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(payload)
            if existing_matches:
                existing = existing_matches[0]
                if existing.get("url") != rel:
                    raise ValueError(f"Identité déjà liée à un autre audio; refus d’écrasement: {word}")
                if existing.get("kind") == "voice_clone_validated":
                    already.append(word)
                elif existing.get("kind") == "voice_clone_unreviewed" and existing.get("generation_queue") == QUEUE_REL:
                    existing.update({
                        "kind": "voice_clone_validated",
                        "validation_prononciation": "validee_par_referent_linguistique",
                        "date_validation_prononciation": VALIDATION_DATE,
                        "validation_prononciation_source": VALIDATION_SOURCE,
                        "pronunciation_validation": "validated_by_linguistic_referent",
                        "validation_date": VALIDATION_DATE,
                        "validated_by": "référent du projet (confirmation explicite de l’utilisateur)",
                        "validation_batch": BATCH,
                        "sha256": sha,
                    })
                    upgraded.append(word)
                else:
                    raise ValueError(f"Entrée audio préexistante incompatible: {word}")
            else:
                item = dict(source_item)
                item.update({
                    "kind": "voice_clone_validated",
                    "validation_prononciation": "validee_par_referent_linguistique",
                    "date_validation_prononciation": VALIDATION_DATE,
                    "validation_prononciation_source": VALIDATION_SOURCE,
                    "pronunciation_validation": "validated_by_linguistic_referent",
                    "validation_date": VALIDATION_DATE,
                    "validated_by": "référent du projet (confirmation explicite de l’utilisateur)",
                    "validation_batch": BATCH,
                    "sha256": sha,
                    "publication_status": "ready_for_main_integration",
                })
                audio.append(item); by_key[k] = [item]; added.append(word)
            file_records.append({"text": word, "url": rel, "sha256": sha})
        before_pending = len(pending)
        pending = [x for x in pending if norm(x.get("text")) not in set(qmap)]
        removed = before_pending - len(pending)
        current["pending"] = pending
        manifest_path.write_text(json.dumps(current, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        report = {
            "batch": BATCH, "source_workflow_run_id": RUN_ID, "source_artifact_id": ARTIFACT_ID,
            "validated_by_user": True, "validation_date": VALIDATION_DATE,
            "validation_source": VALIDATION_SOURCE, "generated": 200,
            "integrated_or_already_integrated": len(added)+len(upgraded)+len(already),
            "newly_added": len(added), "upgraded_from_unreviewed": len(upgraded),
            "already_present_identically": len(already), "pending_removed": removed,
            "gloss_mismatches_for_separate_review": gloss_mismatches,
            "files": file_records, "lexicon_modified": False, "english_glosses_modified": False,
        }
        report_path = root / "data/reports/lot25-integration-report.json"
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Lot 25 : {len(added)} nouveaux, {len(upgraded)} validés dans le manifeste, {len(already)} déjà validés; total 200/200.")
        return report

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--artifact", type=Path, required=True)
    ap.add_argument("--repo-root", type=Path, default=Path.cwd())
    a = ap.parse_args()
    result = integrate(a.artifact, a.repo_root)
    print(json.dumps({k:v for k,v in result.items() if k != "files"}, ensure_ascii=False))
