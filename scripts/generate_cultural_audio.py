#!/usr/bin/env python3
"""Generate review-only Soninke cultural audio; never validate or publish recordings."""
import argparse
import json
import hashlib
import math
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUEUE = ROOT / "data/source/cultural-audio-review-queue-2026-12-22.json"
EXPECTED = {"proverb": 36, "expression": 2, "riddle": 3}


def load_queue(path=QUEUE):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    items = data.get("items", [])
    counts = {category: sum(x.get("category") == category for x in items) for category in EXPECTED}
    if counts != EXPECTED or len(items) != sum(EXPECTED.values()):
        raise ValueError(f"Unexpected queue counts: {counts}")
    seen = set()
    for item in items:
        if not item.get("id") or not item.get("text", "").strip():
            raise ValueError("Every audio item needs a stable id and exact non-empty text")
        if item["id"] in seen:
            raise ValueError(f"Duplicate queue id: {item['id']}")
        seen.add(item["id"])
        if item["category"] in {"proverb", "expression"}:
            if item.get("source_status") != "validated_by_corpus_owner":
                raise ValueError(f"Approved source status missing: {item['id']}")
        elif item["category"] == "riddle":
            if item.get("source_status") != "candidat_document_a_verifier":
                raise ValueError(f"Riddle candidate status changed: {item['id']}")
        if item.get("audio_status") not in {"generated_unreviewed", "candidate_audio_unreviewed"}:
            raise ValueError(f"Unsafe audio status: {item['id']}")
    return data


def valid_wav(path):
    try:
        with wave.open(str(path), "rb") as wav:
            if wav.getnframes() < 1 or wav.getframerate() < 1 or wav.getnchannels() != 1:
                return False
            if wav.getcomptype() != "NONE" or wav.getsampwidth() != 2:
                return False
            raw = wav.readframes(wav.getnframes())
            return bool(raw) and any(raw)
    except (wave.Error, OSError, EOFError):
        return False


def generate(output_dir):
    import numpy as np
    import soundfile as sf
    import torch
    from omnivoice import OmniVoice

    queue = load_queue()
    ref_a, ref_b = ROOT / "audio/snk-00054.wav", ROOT / "audio/snk-00258.wav"
    for ref in (ref_a, ref_b):
        if not ref.is_file():
            raise FileNotFoundError(f"Authentic reference missing: {ref}")
    a, sr_a = sf.read(ref_a)
    b, sr_b = sf.read(ref_b)
    if sr_a != sr_b:
        raise ValueError("Authentic voice reference sample rates differ")
    if a.ndim > 1:
        a = a.mean(axis=1)
    if b.ndim > 1:
        b = b.mean(axis=1)

    device = "cuda:0" if torch.cuda.is_available() else "cpu"
    dtype = torch.float16 if device.startswith("cuda") else torch.float32
    model = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map=device, dtype=dtype)
    names = {str(x).casefold() for x in model.supported_language_names()}
    ids = {str(x).casefold() for x in model.supported_language_ids()}
    if not (any("sonink" in x for x in names) or "snk" in ids):
        raise RuntimeError("OmniVoice does not confirm Soninke (snk) support; generation stopped")

    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    ref_path = output_dir / "reference-temporary.wav"
    sf.write(ref_path, np.concatenate([a, np.zeros(int(0.4 * sr_a)), b]), sr_a)
    manifest = []
    failures = []
    try:
        for index, item in enumerate(queue["items"], 1):
            target = output_dir / f"{item['id']}.wav"
            try:
                result = model.generate(text=item["text"], language="snk", ref_audio=str(ref_path),
                                        ref_text="Daga goli. Li taxu.", num_step=32)
                samples = np.asarray(result[0]).squeeze()
                if samples.ndim != 1 or not samples.size or not np.isfinite(samples).all():
                    raise ValueError("Empty or invalid generated samples")
                sf.write(target, samples, int(model.sampling_rate), subtype="PCM_16")
                if not valid_wav(target):
                    target.unlink(missing_ok=True)
                    raise ValueError("Generated WAV failed PCM/mono/non-silence checks")
                record = {**item, "audio_file": f"audio/{target.name}",
                          "generation_status": "generated_technical_check_passed",
                          "human_pronunciation_validation": "pending_user_listening"}
                print(f"[{index}/{len(queue['items'])}] generated: {item['id']}")
            except Exception as exc:
                failures.append({"id": item["id"], "error": str(exc)})
                record = {**item, "audio_file": None, "generation_status": "generation_failed",
                          "error": str(exc)}
                print(f"[{index}/{len(queue['items'])}] FAILED: {item['id']}: {exc}")
            manifest.append(record)
    finally:
        ref_path.unlink(missing_ok=True)

    report = {"queue_version": queue["version"], "model": "k2-fsa/OmniVoice",
              "references": ["audio/snk-00054.wav", "audio/snk-00258.wav"],
              "counts": {c: sum(x["category"] == c for x in manifest) for c in EXPECTED},
              "generated": sum(x["generation_status"] == "generated_technical_check_passed" for x in manifest),
              "failed": failures, "audio_validation": "human listening required",
              "items": manifest}
    (output_dir / "manifest.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    if failures:
        raise RuntimeError(f"{len(failures)} audio generations failed; see manifest.json")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", default="review-bundle/audio")
    parser.add_argument("--plan-only", action="store_true")
    args = parser.parse_args()
    queue = load_queue()
    print("Queue:", {c: sum(x["category"] == c for x in queue["items"]) for c in EXPECTED})
    if args.plan_only:
        raise SystemExit(0)
    generate(ROOT / args.output_dir)
