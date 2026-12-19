#!/usr/bin/env python3
"""Stage only new WAVs from a referent-approved GitHub Actions artifact."""
from __future__ import annotations

import argparse
import csv
import json
import shutil
import wave
from pathlib import Path, PurePosixPath


def import_artifact(root: Path, artifact_dir: Path, expected_new_files: int) -> dict:
    source_manifest_path = artifact_dir / "voice-memory.json"
    if not source_manifest_path.is_file():
        raise SystemExit("voice-memory.json absent de l'artefact.")
    source_manifest = json.loads(source_manifest_path.read_text(encoding="utf-8"))
    main_manifest_path = root / "data/voice-memory.json"
    main_manifest = json.loads(main_manifest_path.read_text(encoding="utf-8"))
    current_urls = {
        str(x.get("url")) for x in main_manifest.get("audio", [])
        if isinstance(x, dict) and x.get("url")
    }

    new_items, seen = [], set()
    for item in source_manifest.get("audio", []):
        if not isinstance(item, dict):
            continue
        url = str(item.get("url", "")).replace("\\", "/")
        if not url.startswith("audio/generated/") or url in current_urls:
            continue
        rel = PurePosixPath(url)
        if rel.is_absolute() or ".." in rel.parts or url in seen:
            raise SystemExit(f"Chemin/URL audio non sûr ou dupliqué : {url}")
        seen.add(url)
        new_items.append((url, item))

    if len(new_items) != expected_new_files:
        raise SystemExit(
            f"Arrêt de sécurité : {expected_new_files} nouveaux WAV attendus, "
            f"{len(new_items)} trouvés."
        )

    wav_by_name = {p.name: p for p in artifact_dir.rglob("*.wav")}
    validation_csv = root / "data/source/audio-validation-referent-2026-12-19.csv"
    validation_csv.parent.mkdir(parents=True, exist_ok=True)
    existing_validated = set()
    if validation_csv.exists():
        with validation_csv.open(encoding="utf-8-sig", newline="") as f:
            existing_validated = {
                row.get("url", "").strip() for row in csv.DictReader(f)
                if row.get("url", "").strip()
            }

    copied, words, urls = 0, [], []
    for url, item in new_items:
        filename = PurePosixPath(url).name
        src = wav_by_name.get(filename)
        if src is None:
            raise SystemExit(f"WAV absent de l'artefact : {filename}")
        target = root / url
        if target.exists():
            raise SystemExit(f"Refus d'écraser un audio existant : {url}")
        try:
            with wave.open(str(src), "rb") as wav:
                if wav.getnframes() < 1 or wav.getframerate() < 1 or wav.getnchannels() < 1:
                    raise ValueError("WAV vide ou paramètres audio invalides")
        except Exception as exc:
            raise SystemExit(f"WAV invalide {filename}: {exc}") from exc
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, target)
        copied += 1
        urls.append(url)
        text = str(item.get("text", "")).strip()
        if text:
            words.append(text)

    if len(set(words)) != expected_new_files:
        raise SystemExit(
            f"Arrêt de sécurité : {expected_new_files} formes distinctes attendues, "
            f"{len(set(words))} trouvées."
        )

    all_urls = sorted(existing_validated | set(urls))
    with validation_csv.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["url"], lineterminator="\\n")
        writer.writeheader()
        writer.writerows({"url": url} for url in all_urls)

    return {"copied": copied, "distinct_words": len(set(words)), "urls": urls}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--artifact-dir", type=Path, required=True)
    parser.add_argument("--expected-new-files", type=int, default=99)
    args = parser.parse_args()
    result = import_artifact(args.root, args.artifact_dir, args.expected_new_files)
    print(f"Import prêt : {result['copied']} nouveaux WAV ; {result['distinct_words']} formes validables.")


if __name__ == "__main__":
    main()
