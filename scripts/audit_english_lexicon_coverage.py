#!/usr/bin/env python3
"""Inventory every Soninke lexical source and its English translation evidence.

The audit is strictly non-destructive:

* it never writes to ``data/`` (no word, gloss, definition or audio is touched);
* it never invents a missing English translation and never promotes an existing
  English draft to "verified";
* an English gloss counts as *human verified* only when
  ``data/translation/english-review-status.json`` holds a matching record with
  status ``verified``, method ``human``, identical lexical identity (Soninke
  form, French gloss, variants, English), a named reviewer and an ISO date.

Everything else is reported as *present but unverified*, *missing*, or
*actually a status value* (for example ``valide_par_referent_linguistique``,
which validates the Soninke/French lexical entry — never the English
translation).
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import re
import sys
import unicodedata
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEXICON = Path("data/source/lexique-soninke-fr-base.csv")
REGISTRY = Path("data/translation/english-review-status.json")
INVENTORY_PATH = Path("reports/english-lexical-inventory.json")
REPORT_PATH = Path("reports/english-lexical-inventory.md")
QUEUE_PATH = Path("reports/english-review-queue.csv")

QUEUE_FIELDS = (
    "source", "record_key", "id", "soninke", "french", "variants",
    "existing_english", "review_status", "review_reason",
)

SOURCE_ROOTS = (Path("data/source"), Path("data/candidates"))
STRUCTURED_SUFFIXES = {".csv", ".json", ".jsonl"}

FORM_KEYS = (
    "soninke", "forme", "forme_soninke", "soninke_number_candidate",
    "full_expression_candidate", "expression_soninke", "mot_soninke", "headword",
    # `text` is the Soninke form in the cultural-audio JSON queues.
    "text",
)
FRENCH_KEYS = (
    "francais", "french", "glose_actuelle", "definition",
    "sens_francais", "meaning_fr", "traduction_francaise",
)
ENGLISH_KEYS = (
    "english", "anglais", "piste_glose_anglaise",
    "meaning_en", "traduction_anglaise", "gloss_en",
    "definition_en", "definition_anglaise", "synonymes_en", "synonyms_en",
)
STATUS_KEY_HINTS = ("statut", "status", "validation", "review", "verif")

# Values that only ever describe a *lexical* (Soninke/French) validation state.
# Only unambiguous workflow shapes are listed: plain English words such as
# "draft" or "review" may be a legitimate gloss and must stay a draft instead of
# being reclassified as a status.
APPROVAL_WORDS = frozenset({
    "valide", "validee", "valides", "validees",
    "validated", "verified", "approved", "confirmed",
})
WORKFLOW_STATUS_WORDS = frozenset({
    "a_verifier", "a_clarifier", "a_identifier", "a_documenter",
    "non_valide", "non_validee", "invalide", "rejete", "refuse", "refusee",
    "redigee_a_valider", "traduction_en_attente", "quarantaine",
})
STATUS_WORD_TOKENS = APPROVAL_WORDS | WORKFLOW_STATUS_WORDS
STATUS_PHRASES = (
    "candidat_", "fourni_par_referent", "source_externe_a_verifier",
    "atteste_source_externe", "non_retenu_par_referent", "non_resolu_a_documenter",
)
_APPROVAL_PATTERN = re.compile(r"validee?(_100)?_par_(le_|la_)?referent")


def _normalize_token(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", str(value))
    without_accents = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]+", "_", without_accents.casefold()).strip("_")


def normalize_token(value: str) -> str:
    """Public alias: accent-folded, lower-cased, separator-normalised gloss key."""
    return _normalize_token(value)


def is_status_value(value: str) -> bool:
    """True when a cell holds a workflow status instead of a translation."""
    normalized = _normalize_token(value)
    if not normalized:
        return False
    if _APPROVAL_PATTERN.search(normalized):
        return True
    if normalized in STATUS_WORD_TOKENS:
        return True
    if any(phrase in normalized for phrase in STATUS_PHRASES):
        return True
    return any(
        normalized.endswith(suffix)
        for suffix in ("_a_verifier", "_a_valider", "_a_clarifier", "_a_identifier")
    )


def is_approval_value(value: str) -> bool:
    """True when a status cell carries an approval that could be misread as review."""
    normalized = _normalize_token(value)
    if not normalized:
        return False
    return bool(_APPROVAL_PATTERN.search(normalized)) or normalized in APPROVAL_WORDS


def detect_delimiter(sample: str) -> str:
    """Return the delimiter used by the header line.

    ``csv.Sniffer`` is deliberately not trusted: on this repository it reports
    ``doublequote=False`` for ``lexique-soninke-fr-base.csv`` and then
    mis-splits quoted fields, inventing English values that do not exist.
    """
    header = sample.splitlines()[0] if sample.splitlines() else ""
    counts = {delimiter: header.count(delimiter) for delimiter in (";", "\t", ",")}
    best = max((";", "\t", ","), key=lambda delimiter: counts[delimiter])
    return best if counts[best] > 0 else ";"


def _read_csv_rows(path: Path) -> tuple[list[dict[str, str]], bool]:
    text = path.read_text(encoding="utf-8-sig", errors="replace")
    if not text.strip():
        return [], False
    delimiter = detect_delimiter(text[:8192])
    reader = csv.DictReader(io.StringIO(text), delimiter=delimiter,
                            quotechar='"', doublequote=True)
    rows = list(reader)
    irregular = any(None in row for row in rows)
    return rows, irregular


def first_populated(record: dict, keys: tuple[str, ...]) -> str:
    for key in keys:
        value = record.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return ""


def iter_json_lexical_records(value):
    if isinstance(value, dict):
        if first_populated(value, FORM_KEYS):
            yield value
        for child in value.values():
            yield from iter_json_lexical_records(child)
    elif isinstance(value, list):
        for child in value:
            yield from iter_json_lexical_records(child)


def iter_jsonl_lexical_records(path: Path):
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if not line.strip():
            continue
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            continue
        if isinstance(record, dict) and first_populated(record, FORM_KEYS):
            yield record


def source_format(path: Path) -> str:
    return path.suffix.lower().lstrip(".")


def source_classification(path: Path) -> str:
    """Where a file sits in the publication pipeline (never displayed publicly)."""
    source = path.as_posix()
    if source.startswith("data/candidates/"):
        return "candidate_or_review_only_not_published"
    if "/reports/" in source:
        return "internal_audit_report_not_published"
    return "validated_or_supplemental_source_not_promoted_by_this_audit"


def read_source_records(path: Path) -> tuple[list[dict[str, str]], bool]:
    suffix = path.suffix.lower()
    if suffix == ".csv":
        return _read_csv_rows(path)
    if suffix == ".json":
        return list(iter_json_lexical_records(
            json.loads(path.read_text(encoding="utf-8")))), False
    if suffix == ".jsonl":
        return list(iter_jsonl_lexical_records(path)), False
    raise ValueError(f"unsupported structured source: {path}")


def text_of(value: object) -> str:
    return value.strip() if isinstance(value, str) else ""


def record_key(path: str, record: dict) -> str:
    """Stable review-registry key: ``<source>::<id>`` (or a content digest)."""
    record_id = text_of(record.get("id"))
    if record_id:
        return f"{path}::{record_id}"
    digest = hashlib.sha1("\0".join([
        path,
        first_populated(record, FORM_KEYS),
        first_populated(record, FRENCH_KEYS),
        first_populated(record, ENGLISH_KEYS),
    ]).encode("utf-8")).hexdigest()[:16]
    return f"{path}::sha1:{digest}"


def english_values(record: dict) -> list[tuple[str, str]]:
    """Populated English-looking cells as ``(column, value)`` pairs."""
    found = []
    for column, value in record.items():
        if not isinstance(column, str):
            continue
        if column.strip().lower() not in ENGLISH_KEYS:
            continue
        text = text_of(value)
        if text:
            found.append((column.strip(), text))
    return found


def supplemental_review_error(record: dict, approval: object) -> str:
    """Strict English-review check for a record outside the active lexicon."""
    glosses = [value for _column, value in english_values(record)
               if not is_status_value(value)]
    if not glosses:
        return "missing_english"
    if not isinstance(approval, dict):
        return "human_review_record_missing"
    if approval.get("status") != "verified":
        return "status_not_verified"
    expected = {
        "soninke": first_populated(record, FORM_KEYS),
        "french": first_populated(record, FRENCH_KEYS),
        "variants": first_populated(record, ("variantes", "variants")),
        "english": glosses[0],
    }
    if any(text_of(approval.get(key)) != value for key, value in expected.items()):
        return "review_record_stale_or_mismatched"
    if not text_of(approval.get("reviewer")):
        return "reviewer_missing"
    if approval.get("review_method") != "human":
        return "review_method_not_human"
    reviewed_at = text_of(approval.get("reviewed_at"))
    try:
        if date.fromisoformat(reviewed_at).isoformat() != reviewed_at:
            return "review_date_invalid"
    except ValueError:
        return "review_date_invalid"
    return ""


def audit_source_file(path: Path, status_document: dict | None = None) -> dict:
    """Inventory one source file without modifying it."""
    records, irregular = read_source_records(path)
    source = path.as_posix()
    english_present = 0
    english_status_cells = 0
    english_verified = 0
    status_examples: list[str] = []
    source_entries = (status_document or {}).get("source_entries", {})
    if not isinstance(source_entries, dict):
        source_entries = {}
    for record in records:
        glosses = []
        for _column, value in english_values(record):
            if is_status_value(value):
                english_status_cells += 1
                if len(status_examples) < 5:
                    status_examples.append(value[:60])
            else:
                glosses.append(value)
        if not glosses:
            continue
        english_present += 1
        approval = source_entries.get(record_key(source, record))
        if supplemental_review_error(record, approval) == "":
            english_verified += 1
    french_column_present = any(
        isinstance(column, str) and column.strip().lower() in FRENCH_KEYS
        for record in records for column in record
    )
    return {
        "source": source,
        "format": source_format(path),
        "lexical_records": len(records),
        "french_column_present": french_column_present,
        "records_with_french": sum(
            bool(first_populated(record, FRENCH_KEYS)) for record in records),
        "records_missing_french": sum(
            not bool(first_populated(record, FRENCH_KEYS)) for record in records
        ) if french_column_present else 0,
        "english_field_present": english_present,
        "english_missing_or_not_populated": len(records) - english_present,
        "english_verified_by_human": english_verified,
        "english_values_that_are_statuses": english_status_cells,
        "english_status_examples": status_examples,
        "rows_with_irregular_shape": irregular,
        "role": "lexical_records" if records else "no_lexical_records",
        "classification": source_classification(path),
    }


def discover_supplemental_sources() -> list[Path]:
    """Every structured source/candidate file except the active lexicon."""
    excluded = {LEXICON.resolve()}
    paths = []
    for root in SOURCE_ROOTS:
        if not root.exists():
            continue
        paths.extend(
            path for path in root.rglob("*")
            if path.is_file()
            and path.suffix.lower() in STRUCTURED_SUFFIXES
            and path.resolve() not in excluded
        )
    return sorted(set(paths))


def discover_all_sources() -> list[Path]:
    """The complete inventory: the active lexicon plus every supplemental file."""
    return [LEXICON] + discover_supplemental_sources()


def review_error(row: dict[str, str], review: object) -> str:
    """Why an English gloss is not human verified (empty string means verified)."""
    english = text_of(row.get("english"))
    if not english:
        return "missing_english"
    if is_status_value(english):
        return "english_value_is_lexical_status"
    if not isinstance(review, dict):
        return "human_review_record_missing"
    if review.get("status") != "verified":
        return "status_not_verified"
    expected = {
        "soninke": text_of(row.get("soninke")),
        "french": text_of(row.get("francais")),
        "variants": text_of(row.get("variantes")),
        "english": english,
    }
    if any(text_of(review.get(key)) != value for key, value in expected.items()):
        return "review_record_stale_or_mismatched"
    if not text_of(review.get("reviewer")):
        return "reviewer_missing"
    if review.get("review_method") != "human":
        return "review_method_not_human"
    reviewed_at = text_of(review.get("reviewed_at"))
    try:
        if date.fromisoformat(reviewed_at).isoformat() != reviewed_at:
            return "review_date_invalid"
    except ValueError:
        return "review_date_invalid"
    return ""


def audit_rows(rows: list[dict[str, str]], registry: dict) -> tuple[dict, list[dict[str, str]]]:
    approvals = registry.get("entries", {})
    if not isinstance(approvals, dict):
        raise ValueError("registry.entries must be an object")
    queue = []
    verified = 0
    english_present = 0
    status_cells = 0
    reasons: dict[str, int] = {}
    seen_ids = set()
    for row in rows:
        record_id = text_of(row.get("id"))
        if not record_id:
            raise ValueError("active lexicon row has no id")
        if record_id in seen_ids:
            raise ValueError(f"duplicate active lexicon id: {record_id}")
        seen_ids.add(record_id)
        if text_of(row.get("english")):
            english_present += 1
        reason = review_error(row, approvals.get(record_id))
        if reason == "english_value_is_lexical_status":
            status_cells += 1
        if not reason:
            verified += 1
            continue
        reasons[reason] = reasons.get(reason, 0) + 1
        queue.append({
            "source": LEXICON.as_posix(),
            "record_key": record_id,
            "id": record_id,
            "soninke": text_of(row.get("soninke")),
            "french": text_of(row.get("francais")),
            "variants": text_of(row.get("variantes")),
            "existing_english": text_of(row.get("english")),
            "review_status": "needs_review",
            "review_reason": reason,
        })
    summary = {
        "lexicon_rows": len(rows),
        "english_present": english_present,
        "english_verified_by_human": verified,
        "pending_human_review": len(queue),
        "missing_english": reasons.get("missing_english", 0),
        "english_present_but_unverified": english_present - verified,
        "english_values_that_are_statuses": status_cells,
        "pending_reasons": reasons,
        "source": LEXICON.as_posix(),
        "registry": REGISTRY.as_posix(),
    }
    return summary, queue


def misleading_status_columns(sources: list[Path]) -> list[dict]:
    """Status columns holding approval-looking values instead of review evidence.

    These are the cells a reader could mistake for "this English gloss was
    verified": ``valide_par_referent_linguistique`` validates the Soninke/French
    entry, never its English translation.
    """
    findings = []
    for path in sources:
        try:
            records, _irregular = read_source_records(path)
        except (OSError, ValueError, json.JSONDecodeError):
            continue
        counters: dict[str, dict[str, int]] = {}
        for record in records:
            for column, value in record.items():
                if not isinstance(column, str):
                    continue
                lowered = column.strip().lower()
                if lowered in ENGLISH_KEYS:
                    continue
                if not any(hint in lowered for hint in STATUS_KEY_HINTS):
                    continue
                text = text_of(value)
                if not text or not is_status_value(text):
                    continue
                counters.setdefault(lowered, {})
                counters[lowered][text[:60]] = counters[lowered].get(text[:60], 0) + 1
        for column, values in sorted(counters.items()):
            if not any(is_approval_value(value) for value in values):
                continue
            findings.append({
                "source": path.as_posix(),
                "column": column,
                "status_values": sum(values.values()),
                "distinct_values": dict(sorted(values.items())),
                "english_review_evidence": "none",
                "note": ("Ces valeurs décrivent une validation lexicale (soninké/français) "
                         "ou une étape de travail ; elles ne valident jamais une traduction anglaise."),
            })
    return findings


def build_inventory(status_document: dict) -> tuple[dict, list[dict[str, str]]]:
    """Full multi-source inventory plus the English review queue."""
    rows, _irregular = _read_csv_rows(LEXICON)
    active_summary, queue = audit_rows(rows, status_document)
    supplemental = discover_supplemental_sources()
    inventory = [audit_source_file(path, status_document) for path in supplemental]
    for entry in inventory:
        path = Path(entry["source"])
        entry_queue = source_queue(path, entry, status_document)
        queue.extend(entry_queue)
        entry["pending_human_review"] = len(entry_queue)
    queue.sort(key=lambda item: (item["source"], item["record_key"]))
    totals = {
        "structured_files_scanned": 1 + len(supplemental),
        "active_lexicon_rows": active_summary["lexicon_rows"],
        "supplemental_files": len(supplemental),
        "supplemental_lexical_records": sum(entry["lexical_records"] for entry in inventory),
        "english_values_present": active_summary["english_present"] + sum(
            entry["english_field_present"] for entry in inventory),
        "english_verified_by_human": active_summary["english_verified_by_human"] + sum(
            entry["english_verified_by_human"] for entry in inventory),
        "english_values_that_are_statuses": active_summary["english_values_that_are_statuses"]
        + sum(entry["english_values_that_are_statuses"] for entry in inventory),
        "english_missing": active_summary["missing_english"] + sum(
            entry["english_missing_or_not_populated"] for entry in inventory),
        "english_missing_in_lexical_sources": active_summary["missing_english"] + sum(
            entry["english_missing_or_not_populated"] for entry in inventory
            if entry["classification"] != "internal_audit_report_not_published"),
        "english_missing_in_internal_reports": sum(
            entry["english_missing_or_not_populated"] for entry in inventory
            if entry["classification"] == "internal_audit_report_not_published"),
        "files_without_french_column": sum(
            1 for entry in inventory if not entry["french_column_present"]),
        "queue_rows": len(queue),
        "queue_reasons": _count_reasons(queue),
    }
    document = {
        "schema_version": 2,
        "generator": "scripts/audit_english_lexicon_coverage.py",
        "policy": ("Un champ anglais n'est vérifié que par une fiche humaine concordante de "
                   "data/translation/english-review-status.json (status=verified, "
                   "review_method=human, reviewer, reviewed_at ISO, identité lexicale identique). "
                   "Aucune traduction n'est inventée ni promue automatiquement."),
        "registry": REGISTRY.as_posix(),
        "active_lexicon": active_summary,
        "totals": totals,
        "misleading_status_columns": misleading_status_columns(supplemental),
        "sources": inventory,
    }
    return document, queue


def _count_reasons(queue: list[dict[str, str]]) -> dict[str, int]:
    reasons: dict[str, int] = {}
    for item in queue:
        reasons[item["review_reason"]] = reasons.get(item["review_reason"], 0) + 1
    return dict(sorted(reasons.items()))


def source_queue(path: Path, entry: dict, status_document: dict) -> list[dict[str, str]]:
    """Rows of a supplemental source that need an English decision.

    Aggregated row counts are already reported for rows with no English at all;
    the queue therefore lists the records that actually carry an English cell so
    that a reviewer can accept, correct or reject it. Nothing is proposed.
    """
    try:
        records, _irregular = read_source_records(path)
    except (OSError, ValueError, json.JSONDecodeError):
        return []
    source_entries = status_document.get("source_entries", {})
    if not isinstance(source_entries, dict):
        source_entries = {}
    queued = []
    for record in records:
        cells = english_values(record)
        if not cells:
            continue
        key = record_key(path.as_posix(), record)
        approval = source_entries.get(key)
        for column, value in cells:
            if is_status_value(value):
                reason = "english_value_is_lexical_status"
            elif supplemental_review_error(record, approval) == "" and \
                    text_of(approval.get("english")) == value:
                continue
            else:
                reason = "human_review_record_missing"
            queued.append({
                "source": path.as_posix(),
                "record_key": key,
                "id": text_of(record.get("id")),
                "soninke": first_populated(record, FORM_KEYS),
                "french": first_populated(record, FRENCH_KEYS),
                "variants": first_populated(record, ("variantes", "variants")),
                "existing_english": value,
                "review_status": "needs_review",
                "review_reason": f"{reason}:{column}",
            })
    return queued


def render_report(document: dict) -> str:
    totals = document["totals"]
    active = document["active_lexicon"]
    lines = [
        "# Inventaire anglais — sources lexicales soninké",
        "",
        "> Rapport interne généré par `scripts/audit_english_lexicon_coverage.py`.",
        "> Aucune traduction n'est créée, validée ni publiée par cet audit.",
        "> Les sources et licences ne doivent pas être affichées dans l'interface publique.",
        "",
        "## Règle de vérification",
        "",
        "Une traduction anglaise n'est *vérifiée* que si `data/translation/english-review-status.json`",
        "contient une fiche avec `status: verified`, `review_method: human`, un réviseur nommé,",
        "une date ISO valide et une identité lexicale identique (soninké, français, variantes, anglais).",
        "Un statut lexical comme `valide_par_referent_linguistique` ne vaut **jamais** validation anglaise.",
        "",
        "## Synthèse",
        "",
        "| Mesure | Valeur |",
        "| --- | --- |",
        f"| Fichiers structurés inventoriés | {totals['structured_files_scanned']} |",
        f"| Lignes du lexique actif | {totals['active_lexicon_rows']} |",
        f"| Fichiers supplémentaires (CSV/JSON/JSONL) | {totals['supplemental_files']} |",
        f"| Enregistrements lexicaux supplémentaires | {totals['supplemental_lexical_records']} |",
        f"| Traductions anglaises présentes (toutes sources) | {totals['english_values_present']} |",
        f"| Traductions anglaises vérifiées par un humain | {totals['english_verified_by_human']} |",
        f"| Valeurs anglaises qui sont en réalité des statuts | {totals['english_values_that_are_statuses']} |",
        f"| Enregistrements sans traduction anglaise (total) | {totals['english_missing']} |",
        f"| dont sources lexicales | {totals['english_missing_in_lexical_sources']} |",
        f"| dont rapports internes (hors périmètre anglais) | {totals['english_missing_in_internal_reports']} |",
        f"| Fichiers sans colonne française | {totals['files_without_french_column']} |",
        f"| Lignes dans la file de révision | {totals['queue_rows']} |",
        "",
        "### Lexique actif",
        "",
        f"- lignes : {active['lexicon_rows']}",
        f"- anglais présent : {active['english_present']}",
        f"- anglais vérifié : {active['english_verified_by_human']}",
        f"- anglais manquant : {active['missing_english']}",
        f"- motifs : {json.dumps(active['pending_reasons'], ensure_ascii=False)}",
        "",
        "## Fichiers",
        "",
        "| Fichier | Format | Enregistrements | Glose FR | Anglais présent | Anglais vérifié | Anglais manquant | Statuts en colonne anglaise |",
        "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    for entry in document["sources"]:
        lines.append(
            f"| `{entry['source']}` | {entry['format']} | {entry['lexical_records']} | "
            f"{entry['records_with_french']} | {entry['english_field_present']} | "
            f"{entry['english_verified_by_human']} | {entry['english_missing_or_not_populated']} | "
            f"{entry['english_values_that_are_statuses']} |"
        )
    findings = document["misleading_status_columns"]
    lines.extend(["", "## Colonnes de statut à ne pas confondre avec une revue anglaise", ""])
    if not findings:
        lines.append("Aucune colonne de statut ne contient de valeur d'approbation.")
    else:
        lines.extend([
            "| Fichier | Colonne | Valeurs de statut | Exemples |",
            "| --- | --- | --- | --- |",
        ])
        for finding in findings:
            examples = ", ".join(f"`{value}`" for value in list(finding["distinct_values"])[:4])
            lines.append(
                f"| `{finding['source']}` | `{finding['column']}` | "
                f"{finding['status_values']} | {examples} |"
            )
    lines.extend([
        "",
        "## File de révision",
        "",
        f"`{QUEUE_PATH.as_posix()}` contient une ligne par décision anglaise à prendre",
        "(valeur existante à accepter, corriger ou rejeter). Les enregistrements sans",
        "anglais sont comptés par fichier ci-dessus : ils restent à traduire par un humain,",
        "l'audit ne propose aucune traduction.",
        "",
    ])
    return "\n".join(lines)


def write_artifacts(document: dict, queue: list[dict[str, str]]) -> None:
    INVENTORY_PATH.parent.mkdir(parents=True, exist_ok=True)
    INVENTORY_PATH.write_text(
        json.dumps(document, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    REPORT_PATH.write_text(render_report(document) + "\n", encoding="utf-8")
    with QUEUE_PATH.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=QUEUE_FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(queue)


def artifacts_are_current(document: dict, queue: list[dict[str, str]]) -> list[str]:
    """Which committed artifacts no longer match the data (drift guard)."""
    expected = {
        INVENTORY_PATH: json.dumps(document, ensure_ascii=False, indent=2) + "\n",
        REPORT_PATH: render_report(document) + "\n",
        QUEUE_PATH: _render_queue(queue),
    }
    stale = []
    for path, content in expected.items():
        if not path.exists() or path.read_text(encoding="utf-8") != content:
            stale.append(path.as_posix())
    return stale


def _render_queue(queue: list[dict[str, str]]) -> str:
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=QUEUE_FIELDS, lineterminator="\n")
    writer.writeheader()
    writer.writerows(queue)
    return buffer.getvalue()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--lexicon", type=Path, default=LEXICON)
    parser.add_argument("--registry", type=Path, default=REGISTRY)
    parser.add_argument("--queue-output", type=Path)
    parser.add_argument("--inventory-output", type=Path)
    parser.add_argument("--report-output", type=Path)
    parser.add_argument("--check", action="store_true",
                        help="Échoue si les artefacts versionnés ne correspondent plus aux données.")
    args = parser.parse_args(argv)

    with args.lexicon.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream, delimiter=";"))
    registry = json.loads(args.registry.read_text(encoding="utf-8"))
    summary, queue = audit_rows(rows, registry)
    document, full_queue = build_inventory(registry)
    document["active_lexicon"] = summary
    document["totals"]["queue_rows"] = len(full_queue)
    document["totals"]["queue_reasons"] = _count_reasons(full_queue)

    if args.queue_output:
        args.queue_output.parent.mkdir(parents=True, exist_ok=True)
        with args.queue_output.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=QUEUE_FIELDS, lineterminator="\n")
            writer.writeheader()
            writer.writerows(full_queue)
    if args.inventory_output:
        args.inventory_output.parent.mkdir(parents=True, exist_ok=True)
        args.inventory_output.write_text(
            json.dumps(document, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.report_output:
        args.report_output.parent.mkdir(parents=True, exist_ok=True)
        args.report_output.write_text(render_report(document) + "\n", encoding="utf-8")

    if args.check:
        stale = artifacts_are_current(document, full_queue)
        if stale:
            print("ÉCHEC — inventaire anglais obsolète, relancer l'audit :", file=sys.stderr)
            for path in stale:
                print(f" - {path}", file=sys.stderr)
            return 1

    if not (args.queue_output or args.inventory_output or args.report_output):
        if args.check:
            print("PASS — inventaire anglais à jour.")
            return 0
        print(json.dumps(document, ensure_ascii=False, indent=2))
        return 0

    print(json.dumps({
        "structured_files_scanned": document["totals"]["structured_files_scanned"],
        "english_values_present": document["totals"]["english_values_present"],
        "english_verified_by_human": document["totals"]["english_verified_by_human"],
        "english_missing": document["totals"]["english_missing"],
        "queue_rows": document["totals"]["queue_rows"],
        "queue_reasons": document["totals"]["queue_reasons"],
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
