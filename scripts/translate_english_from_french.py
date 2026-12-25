#!/usr/bin/env python3
"""Generate English drafts from validated French, and never pretend they are human.

The French gloss of the active lexicon is the pivot: it already carries the
referent's work (word, spelling, audio, French meaning). This tool turns that
pivot into English *drafts* and records, for every row, why a draft exists or why
it does not.

Hard rules enforced here
------------------------
* A human-verified translation can only come from
  ``data/translation/english-review-status.json``; this tool never writes there.
* An existing English value is never overwritten.
* A draft is only produced when **every** French sense is covered by the curated
  glossary with a compatible part of speech. A partially covered gloss produces
  no English at all (``multi_sense_partial``): no invented meaning, no coverage
  theatre.
* The active lexicon, the audio manifest and every validated source stay
  byte-identical; the drafts live in their own file.

Usage
-----
    python3 scripts/translate_english_from_french.py            # regenerate
    python3 scripts/translate_english_from_french.py --check    # fail on drift
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from scripts.audit_english_lexicon_coverage import (  # noqa: E402
    is_status_value,
    normalize_token,
    text_of,
)

LEXICON = Path("data/source/lexique-soninke-fr-base.csv")
GLOSSARY = Path("data/translation/pivot-english-glossary.json")
REGISTRY = Path("data/translation/english-review-status.json")
DRAFTS = Path("data/translation/english-machine-drafts.json")

ENGINE = "pivot-glossary@1"
SENSE_SPLIT = re.compile(r"\s*/\s*|\s*;\s*")


def sha1(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()


def load_glossary(path: Path = GLOSSARY) -> dict:
    """Load the glossary and index it with the same key function as the data.

    Keys are accent-folded and punctuation-normalised (``variete d'arbre`` →
    ``variete_d_arbre``), otherwise every gloss with an apostrophe or a comma
    would silently miss its translation.
    """
    document = json.loads(path.read_text(encoding="utf-8"))
    raw_entries = document.get("entries")
    if not isinstance(raw_entries, dict) or not raw_entries:
        raise ValueError("glossary must contain a non-empty object named entries")
    indexed: dict[str, dict] = {}
    for key, value in raw_entries.items():
        if not isinstance(value, dict) or not text_of(value.get("en")):
            raise ValueError(f"glossary entry without English: {key}")
        if value.get("pos") not in {"verb", "noun", "adj", "adv", "any"}:
            raise ValueError(f"glossary entry with invalid pos: {key}")
        normalized = normalize_token(key)
        if normalized in indexed:
            raise ValueError(f"duplicate glossary key after normalisation: {key}")
        indexed[normalized] = dict(value, key=key)
    document["entries"] = indexed
    return document


def category_pos_classes(glossary: dict) -> dict[str, str]:
    """Map a lexicon category to the part of speech a gloss may use."""
    classes: dict[str, str] = {}
    for pos_class, categories in (glossary.get("pos_classes") or {}).items():
        if pos_class == "any":
            continue
        for category in categories:
            classes[normalize_token(category)] = pos_class
    return classes


def is_blocked(gloss: str, markers: list[str]) -> bool:
    lowered = gloss.casefold()
    return any(marker.casefold() in lowered for marker in markers)


def translate_gloss(french: str, category: str, glossary: dict,
                    pos_classes: dict[str, str]) -> tuple[str, str]:
    """Return ``(english, reason)``; an empty English always comes with a reason."""
    french = text_of(french)
    if not french:
        return "", "no_french"
    if is_status_value(french):
        return "", "french_is_a_status"
    markers = glossary.get("blocked_markers") or []
    expected_pos = pos_classes.get(normalize_token(category))
    senses = [sense for sense in SENSE_SPLIT.split(french) if sense.strip()]
    if not senses:
        return "", "no_french"
    rendered = []

    def failure(reason: str) -> tuple[str, str]:
        # A partially covered gloss must produce nothing at all: a half
        # translation would silently invent the missing meaning.
        if rendered and reason in {"no_glossary_match", "ambiguous_gloss",
                                   "category_unknown", "part_of_speech_mismatch"}:
            return "", "multi_sense_partial"
        return "", reason

    for sense in senses:
        if is_blocked(sense, markers) or is_status_value(sense):
            return failure("ambiguous_gloss")
        entry = glossary["entries"].get(normalize_token(sense))
        if not entry:
            return failure("no_glossary_match")
        entry_pos = entry.get("pos")
        if entry_pos == "any":
            rendered.append(text_of(entry["en"]))
            continue
        if expected_pos is None:
            return failure("category_unknown")
        if entry_pos != expected_pos:
            return failure("part_of_speech_mismatch")
        rendered.append(text_of(entry["en"]))
    return " / ".join(rendered), ""


def verified_ids(registry: dict) -> set[str]:
    entries = registry.get("entries")
    return set(entries) if isinstance(entries, dict) else set()


def build_drafts(rows: list[dict[str, str]], glossary: dict,
                 registry: dict) -> dict:
    pos_classes = category_pos_classes(glossary)
    approvals = registry.get("entries") if isinstance(registry.get("entries"), dict) else {}
    drafts: dict[str, dict] = {}
    reasons: dict[str, int] = {}
    counts = {
        "lexicon_rows": len(rows),
        "rows_with_french": 0,
        "human_verified": 0,
        "machine_translated": 0,
        "existing_english_preserved": 0,
        "untranslated": 0,
    }
    for row in rows:
        record_id = text_of(row.get("id"))
        if not record_id:
            raise ValueError("active lexicon row without id")
        french = text_of(row.get("francais"))
        english = text_of(row.get("english"))
        if french:
            counts["rows_with_french"] += 1
        approval = approvals.get(record_id)
        if isinstance(approval, dict) and approval.get("status") == "verified" \
                and approval.get("review_method") == "human" \
                and text_of(approval.get("english")) == english \
                and text_of(approval.get("soninke")) == text_of(row.get("soninke")) \
                and text_of(approval.get("french")) == french:
            counts["human_verified"] += 1
            continue
        if english:
            # Preservation: an existing English value is never replaced by a draft.
            drafts[record_id] = {
                "soninke": text_of(row.get("soninke")),
                "french": french,
                "french_sha1": sha1(french),
                "english": english,
                "status": "needs_review",
                "engine": "existing_lexicon_value",
                "source_field": "english",
                "review_reason": "existing_unverified_english",
            }
            counts["existing_english_preserved"] += 1
            continue
        translated, reason = translate_gloss(french, text_of(row.get("categorie")),
                                             glossary, pos_classes)
        if translated:
            drafts[record_id] = {
                "soninke": text_of(row.get("soninke")),
                "french": french,
                "french_sha1": sha1(french),
                "english": translated,
                "status": "machine_translated",
                "engine": ENGINE,
                "source_field": "francais",
                "review_reason": "",
            }
            counts["machine_translated"] += 1
        else:
            reasons[reason] = reasons.get(reason, 0) + 1
            counts["untranslated"] += 1
    counts["untranslated_reasons"] = dict(sorted(reasons.items()))
    return {
        "schema_version": 1,
        "generator": "scripts/translate_english_from_french.py",
        "engine": ENGINE,
        "pivot": "francais valide du lexique actif -> anglais",
        "policy": (
            "machine_translated n'est jamais une validation humaine. Une glose "
            "n'est human_verified que par une fiche signee de "
            "data/translation/english-review-status.json. Aucune traduction n'est "
            "inventee : une glose partiellement couverte ne produit rien."
        ),
        "counts": counts,
        "entries": dict(sorted(drafts.items())),
    }


def build(lexicon: Path = LEXICON, glossary_path: Path = GLOSSARY,
          registry_path: Path = REGISTRY) -> dict:
    import csv

    with lexicon.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream, delimiter=";"))
    glossary = load_glossary(glossary_path)
    registry = json.loads(registry_path.read_text(encoding="utf-8"))
    return build_drafts(rows, glossary, registry)


def render(document: dict) -> str:
    return json.dumps(document, ensure_ascii=False, indent=2) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=DRAFTS)
    parser.add_argument("--lexicon", type=Path, default=LEXICON)
    parser.add_argument("--glossary", type=Path, default=GLOSSARY)
    parser.add_argument("--registry", type=Path, default=REGISTRY)
    parser.add_argument("--check", action="store_true",
                        help="Échoue si les brouillons versionnés ne correspondent plus au lexique.")
    args = parser.parse_args(argv)

    try:
        document = build(lexicon=args.lexicon, glossary_path=args.glossary,
                         registry_path=args.registry)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"ERREUR: génération des brouillons anglais impossible: {exc}", file=sys.stderr)
        return 2
    payload = render(document)

    if args.check:
        current = args.output.read_text(encoding="utf-8") if args.output.exists() else ""
        if current != payload:
            print("ÉCHEC — brouillons anglais obsolètes, relancer le pivot :", file=sys.stderr)
            print(f" - {args.output.as_posix()}", file=sys.stderr)
            return 1
        print("PASS — brouillons anglais à jour.")
        return 0

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(payload, encoding="utf-8")
    print(json.dumps(document["counts"], ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
