#!/usr/bin/env python3
"""Regression test: voice-memory rebuilds must retain distinct senses sharing one WAV."""
import importlib.util
import json
import struct
import tempfile
import wave
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "generate_voice_under_test", REPO / "scripts/generate_voice.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def main():
    with tempfile.TemporaryDirectory() as temporary:
        root = Path(temporary)
        (root / "data").mkdir()
        audio_path = root / "audio/generated/shared.wav"
        audio_path.parent.mkdir(parents=True)
        with wave.open(str(audio_path), "wb") as output:
            output.setnchannels(1)
            output.setsampwidth(2)
            output.setframerate(16000)
            output.writeframes(struct.pack("<hh", 1200, -1200))

        shared_url = "audio/generated/shared.wav"
        records = []
        for gloss in ("igname", "manioc"):
            records.append({
                "text": "ñambi",
                "source": "data/source/audio-lot-27-validated-queue.csv",
                "francais": gloss,
                "url": shared_url,
                "kind": "voice_clone_validated",
                "pronunciation_validation": "validated_by_linguistic_referent",
                "validation_date": "2026-12-28",
                "validated_by": "test fixture",
                "validation_prononciation": "validee_par_referent_linguistique",
            })

        (root / "data/voice-memory.json").write_text(
            json.dumps({"audio": records}, ensure_ascii=False),
            encoding="utf-8",
        )
        (root / "app.js").write_text("", encoding="utf-8")
        MODULE.ROOT = root

        rebuilt = MODULE.build(generate=False, limit=20, device="cpu")
        matching = [
            item for item in rebuilt["audio"]
            if item.get("text") == "ñambi" and item.get("url") == shared_url
        ]
        glosses = {item.get("francais") for item in matching}
        assert len(matching) == 2, (
            f"Expected two ñambi audio references after rebuild, got {len(matching)}"
        )
        assert glosses == {"igname", "manioc"}, (
            f"Distinct ñambi senses were not preserved: {glosses}"
        )
        print("PASS: both ñambi senses retain their shared validated WAV after rebuild.")


if __name__ == "__main__":
    main()
