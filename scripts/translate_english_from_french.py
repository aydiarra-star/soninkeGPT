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
# French inflections the glossary does not need to duplicate: a plural or a
# feminine adjective resolves to the same curated English.
INFLECTION_SUFFIXES = ("es", "s", "x", "e")
# Reasons a machine provider may address; everything else is a linguistic
# question that a translation engine cannot settle.
PROVIDER_ELIGIBLE = {"no_glossary_match", "multi_sense_partial"}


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


def sense_variants(key: str) -> list[str]:
    """Inflected forms that must resolve to the same curated English."""
    variants = []
    for suffix in INFLECTION_SUFFIXES:
        if key.endswith(suffix) and len(key) > len(suffix) + 3:
            variants.append(key[: -len(suffix)])
    return variants


def _pos_matches(entry: dict, expected_pos: str | None) -> bool:
    return entry.get("pos") == "any" or entry.get("pos") == expected_pos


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
        key = normalize_token(sense)
        entry = glossary["entries"].get(key)
        if entry is None:
            # Inflection fallback: only an exact stem with a compatible part of
            # speech is accepted, never a fuzzy or semantic guess.
            for variant in sense_variants(key):
                candidate = glossary["entries"].get(variant)
                if candidate and _pos_matches(candidate, expected_pos):
                    entry = candidate
                    break
            if entry is None:
                return failure("no_glossary_match")
        if entry.get("pos") == "any":
            rendered.append(text_of(entry["en"]))
            continue
        if expected_pos is None:
            return failure("category_unknown")
        if entry.get("pos") != expected_pos:
            return failure("part_of_speech_mismatch")
        rendered.append(text_of(entry["en"]))
    return " / ".join(rendered), ""


def verified_ids(registry: dict) -> set[str]:
    entries = registry.get("entries")
    return set(entries) if isinstance(entries, dict) else set()


def build_drafts(rows: list[dict[str, str]], glossary: dict,
                 registry: dict, cache=None) -> dict:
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
        "provider_suggested": 0,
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
            expected_pos = pos_classes.get(normalize_token(text_of(row.get("categorie"))))
            proposal = None
            if cache is not None and reason in PROVIDER_ELIGIBLE:
                proposal = cache.propose(record_id, french, expected_pos)
            if proposal:
                drafts[record_id] = {
                    "soninke": text_of(row.get("soninke")),
                    "french": french,
                    "french_sha1": sha1(french),
                    "english": text_of(proposal["english"]),
                    "status": "machine_translated",
                    "engine": f"provider:{text_of(proposal.get('provider')) or 'unknown'}",
                    "source_field": "francais",
                    "review_reason": "provider_unreviewed",
                }
                counts["machine_translated"] += 1
                counts["provider_suggested"] += 1
                continue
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


def read_rows(lexicon: Path = LEXICON) -> list[dict[str, str]]:
    import csv

    with lexicon.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream, delimiter=";"))


def build(lexicon: Path = LEXICON, glossary_path: Path = GLOSSARY,
          registry_path: Path = REGISTRY, cache=None) -> dict:
    rows = read_rows(lexicon)
    glossary = load_glossary(glossary_path)
    registry = json.loads(registry_path.read_text(encoding="utf-8"))
    return build_drafts(rows, glossary, registry, cache=cache)


PENDING = Path("reports/english-pending-translation.csv")
SENSE_COVERAGE = Path("reports/english-sense-coverage.csv")


def pending_rows(rows: list[dict[str, str]], glossary: dict, translated_ids: set[str]) -> list[dict]:
    """One line per row that still has no English, with its blocking reason."""
    pos_classes = category_pos_classes(glossary)
    pending = []
    for row in rows:
        record_id = text_of(row.get("id"))
        if record_id in translated_ids:
            continue
        french = text_of(row.get("francais"))
        _, reason = translate_gloss(french, text_of(row.get("categorie")), glossary, pos_classes)
        pending.append({
            "id": record_id,
            "soninke": text_of(row.get("soninke")),
            "francais": french,
            "categorie": text_of(row.get("categorie")),
            "reason": reason,
        })
    return pending


def render_pending(pending: list[dict]) -> str:
    import csv
    import io

    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=["id", "soninke", "francais", "categorie", "reason"],
                            delimiter=";", lineterminator="\n")
    writer.writeheader()
    for record in pending:
        writer.writerow(record)
    return buffer.getvalue()


def sense_coverage(rows: list[dict[str, str]], glossary: dict) -> list[dict]:
    """Every distinct French sense with its coverage status, most frequent first."""
    pos_classes = category_pos_classes(glossary)
    import collections

    occurrences: dict[str, int] = collections.Counter()
    categories: dict[str, collections.Counter] = collections.defaultdict(collections.Counter)
    for row in rows:
        french = text_of(row.get("francais"))
        if not french:
            continue
        for sense in SENSE_SPLIT.split(french):
            sense = sense.strip()
            if not sense:
                continue
            key = normalize_token(sense)
            occurrences[key] += 1
            categories[key][text_of(row.get("categorie"))] += 1

    entries = glossary["entries"]
    coverage = []
    for key, count in occurrences.items():
        category = categories[key].most_common(1)[0][0]
        expected_pos = pos_classes.get(normalize_token(category))
        english, reason = translate_gloss(key, category, glossary, pos_classes)
        if english:
            status = "covered"
        elif key in entries or any(variant in entries for variant in sense_variants(key)):
            status = "variant_or_pos_conflict"
        else:
            status = "missing"
        coverage.append({
            "sens": key,
            "occurrences": count,
            "categorie": category,
            "statut": status or reason,
            "anglais": english,
        })
    coverage.sort(key=lambda item: (-item["occurrences"], item["sens"]))
    return coverage


def render_sense_coverage(coverage: list[dict]) -> str:
    import csv
    import io

    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=["sens", "occurrences", "categorie", "statut", "anglais"],
                            delimiter=";", lineterminator="\n")
    writer.writeheader()
    for record in coverage:
        writer.writerow(record)
    return buffer.getvalue()


def render(document: dict) -> str:
    return json.dumps(document, ensure_ascii=False, indent=2) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=DRAFTS)
    parser.add_argument("--lexicon", type=Path, default=LEXICON)
    parser.add_argument("--glossary", type=Path, default=GLOSSARY)
    parser.add_argument("--registry", type=Path, default=REGISTRY)
    parser.add_argument("--cache", type=Path, default=None,
                        help="Cache permanent des propositions machines.")
    parser.add_argument("--provider", action="store_true",
                        help="Autorise le fournisseur externe configuré par l'environnement.")
    parser.add_argument("--queue-output", type=Path, default=None,
                        help="CSV des entrées encore sans anglais et de leur motif.")
    parser.add_argument("--sense-output", type=Path, default=None,
                        help="CSV de couverture de chaque sens français.")
    parser.add_argument("--check", action="store_true",
                        help="Échoue si les brouillons versionnés ne correspondent plus au lexique.")
    args = parser.parse_args(argv)

    cache = None
    if args.cache is not None:
        from scripts.translation_providers import TranslationCache, provider_from_env

        try:
            provider = provider_from_env() if args.provider else None
        except Exception as exc:  # pragma: no cover - configuration guard
            print(f"ERREUR: fournisseur de traduction mal configuré: {exc}", file=sys.stderr)
            return 2
        cache = TranslationCache(args.cache, provider=provider)

    try:
        document = build(lexicon=args.lexicon, glossary_path=args.glossary,
                         registry_path=args.registry, cache=cache)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"ERREUR: génération des brouillons anglais impossible: {exc}", file=sys.stderr)
        return 2
    payload = render(document)
    outputs: dict[Path, str] = {args.output: payload}
    if args.queue_output is not None or args.sense_output is not None:
        rows = read_rows(args.lexicon)
        glossary = load_glossary(args.glossary)
        if args.queue_output is not None:
            outputs[args.queue_output] = render_pending(
                pending_rows(rows, glossary, set(document["entries"])))
        if args.sense_output is not None:
            outputs[args.sense_output] = render_sense_coverage(sense_coverage(rows, glossary))

    if args.check:
        stale = [path for path, text in outputs.items()
                 if (path.read_text(encoding="utf-8") if path.exists() else "") != text]
        if stale:
            print("ÉCHEC — artefacts anglais obsolètes, relancer le pivot :", file=sys.stderr)
            for path in stale:
                print(f" - {path.as_posix()}", file=sys.stderr)
            return 1
        print("PASS — brouillons anglais à jour.")
        return 0

    for path, text in outputs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    if cache is not None:
        cache.save()
    print(json.dumps(document["counts"], ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
