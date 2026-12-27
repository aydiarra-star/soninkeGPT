import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_lot25_is_complete_and_user_validated():
    memory = json.loads((ROOT / "data/voice-memory.json").read_text(encoding="utf-8"))
    batch = [item for item in memory["audio"] if item.get("validation_batch") == "audio-lot-25-2026-12-27"]

    assert len(batch) == 200
    assert len({item["url"] for item in batch}) == 200
    assert len({item["sha256"] for item in batch}) == 200
    assert all(item.get("kind") == "voice_clone_validated" for item in batch)
    assert all(item.get("validation_date") == "2026-12-27" for item in batch)
    assert all((ROOT / item["url"]).is_file() for item in batch)


def test_audio_explorer_prioritizes_newest_validated_batches():
    app = (ROOT / "app.js").read_text(encoding="utf-8")
    index = (ROOT / "index.html").read_text(encoding="utf-8")

    assert 'Date.parse(a.validation_date || a.date_validation_prononciation || "")' in app
    assert 'Date.parse(b.validation_date || b.date_validation_prononciation || "")' in app
    assert 'if (!key) continue;' in app
    assert 'if (!state.audioList.some((audio) => audio.url === info.url)) state.audioList.push(info);' in app
    assert "app.js?v=20261227-audio-recency-1" in index
    assert "data/voice-memory.json?v=20261227-audio-recency-1" in app
