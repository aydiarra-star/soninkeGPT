#!/usr/bin/env python3
"""Verify the user-confirmed lot 22 report against the checked-out repository."""
import hashlib
import json
import re
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "data/reports/lot-22-audio-integration-2026-12-25.json"
MANIFEST = ROOT / "data/voice-memory.json"
EXPECTED = 200


def fail(message):
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)


def main():
    report = json.loads(REPORT.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))

    if report.get("batch") != "audio-lot-22-2026-12-25":
        fail("unexpected batch identifier")
    if report.get("imported") != EXPECTED:
        fail(f"expected imported={EXPECTED}, got {report.get('imported')!r}")
    if report.get("newly_added") != 0:
        fail("lot 22 report must not claim new audio additions")
    if report.get("status") != "voice_clone_validated":
        fail("report status is not voice_clone_validated")
    if report.get("excluded") != []:
        fail("no user-validated lot 22 entry may be excluded")

    entries = report.get("already_present_identical_and_validated")
    if not isinstance(entries, list) or len(entries) != EXPECTED:
        fail(f"expected exactly {EXPECTED} report entries")
    ra_entries = [item for item in entries if item.get("text") == "ra"]
    if len(ra_entries) != 1:
        fail("expected exactly one user-validated ra entry in lot 22")
    ra = ra_entries[0]
    if ra.get("queue") != "data/source/audio-lot-23-single-audio-queue.csv":
        fail("ra supplemental queue provenance is missing or incorrect")
    if report.get("supplemental_queue_entries") != [{
        "text": "ra",
        "queue": "data/source/audio-lot-23-single-audio-queue.csv",
        "validation_status": "valide_par_referent_linguistique",
        "validation_date": "2026-12-25",
        "validation_source": "Confirmation explicite de l’utilisateur après écoute",
    }]:
        fail("ra explicit user-validation provenance is missing")

    urls = [item.get("url") for item in entries]
    hashes = [item.get("sha256") for item in entries]
    if len(set(urls)) != EXPECTED:
        fail("report contains duplicate or missing audio URLs")
    if len(set(hashes)) != EXPECTED:
        fail("report does not contain 200 unique SHA-256 values")

    manifest_audio = manifest.get("audio")
    if not isinstance(manifest_audio, list):
        fail("manifest.audio is not a list")
    by_url = {}
    seen_word_url = set()
    for item in manifest_audio:
        url = item.get("url")
        text = " ".join((item.get("text") or "").split()).casefold()
        gloss = " ".join((item.get("francais") or "").split()).casefold()
        key = (text, url, gloss)
        if key in seen_word_url:
            fail(f"manifest contains duplicate word/audio/sense: {text}, {url}, {gloss}")
        seen_word_url.add(key)
        by_url.setdefault(url, []).append(item)

    case_differences = []
    for item in entries:
        url = item["url"]
        expected_hash = item["sha256"]
        if not re.fullmatch(r"audio/generated/[A-Za-z0-9._-]+\.wav", url or ""):
            fail(f"unsafe or unexpected audio path: {url!r}")
        manifest_matches = by_url.get(url, [])
        if not manifest_matches:
            fail(f"audio URL missing from manifest: {url}")
        report_text = " ".join((item.get("text") or "").split()).casefold()
        matching = [
            candidate for candidate in manifest_matches
            if " ".join((candidate.get("text") or "").split()).casefold() == report_text
        ]
        if len(matching) != 1:
            fail(f"expected exactly one manifest entry matching {item.get('text')!r} at {url}; found {len(matching)}")
        manifest_item = matching[0]
        if manifest_item.get("kind") != "voice_clone_validated":
            fail(f"audio is not marked validated in manifest: {url} ({item.get('text')})")
        if item.get("text") != manifest_item.get("text"):
            case_differences.append((item.get("text"), manifest_item.get("text"), url))

        audio_path = ROOT / url
        if not audio_path.is_file():
            fail(f"WAV file missing from repository: {url}")
        digest = hashlib.sha256(audio_path.read_bytes()).hexdigest()
        if digest != expected_hash:
            fail(f"SHA-256 mismatch for {url}: report={expected_hash}, repository={digest}")
        try:
            with wave.open(str(audio_path), "rb") as wav:
                if wav.getnframes() <= 0 or wav.getframerate() <= 0:
                    fail(f"empty or invalid WAV stream: {url}")
        except (wave.Error, EOFError) as exc:
            fail(f"invalid WAV file {url}: {exc}")

    print(f"PASS: {EXPECTED} unique lot 22 WAV files exist and are readable.")
    print(f"PASS: {EXPECTED} report hashes match the exact repository file bytes.")
    print(f"PASS: {EXPECTED} manifest entries are voice_clone_validated.")
    print("PASS: user-validated entry 'ra' is included; no lot 22 entry is excluded.")
    if case_differences:
        print(f"INFO: {len(case_differences)} case-only text spelling differences retained without mutation:")
        for report_text, manifest_text, url in case_differences:
            print(f"  {report_text!r} / {manifest_text!r}: {url}")
    else:
        print("PASS: report and manifest spellings match exactly.")


if __name__ == "__main__":
    main()
