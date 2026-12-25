#!/usr/bin/env python3
"""Prove that the English-translation tests really catch regressions.

Each scenario copies the tracked tree into a temporary directory (the repository
itself is never modified), injects one deliberate defect, and asserts that the
targeted suite fails. A mutation that stays green means the test is decorative.
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

MUTATIONS = (
    {
        "name": "draft_overrides_human_registry",
        "file": "app.js",
        "old": """  const review = verifiedEnglishReview(entry);
  if (review) return { english: String(review.english), status: "human_verified", source: "registry" };
  const draft = englishDraftFor(entry);""",
        "new": """  const draft = englishDraftFor(entry);
  if (draft) return { english: String(draft.english), status: "machine_translated", source: "draft" };
  const review = verifiedEnglishReview(entry);
  if (review) return { english: String(review.english), status: "human_verified", source: "registry" };""",
        "tests": (["node", "tests/ui.test.cjs"],),
    },
    {
        "name": "stale_draft_accepted",
        "file": "app.js",
        "old": """  if (String(draft.french || "").trim() !== String(entry.francais || "").trim()) return null;""",
        "new": """  // mutation: stale draft accepted""",
        "tests": (["node", "tests/ui.test.cjs"],),
    },
    {
        "name": "machine_draft_labelled_human",
        "file": "app.js",
        "old": """    const label = candidate.status === "human_verified"
      ? " (human-verified)\"""",
        "new": """    const label = candidate.status === "human_verified" || candidate.status === "machine_translated"
      ? " (human-verified)\"""",
        "tests": (["node", "tests/ui.test.cjs"], ["node", "tests/i18n-runtime.test.cjs"]),
    },
    {
        "name": "partial_gloss_composed",
        "file": "scripts/translate_english_from_french.py",
        "old": """        if rendered and reason in {"no_glossary_match", "ambiguous_gloss",
                                   "category_unknown", "part_of_speech_mismatch"}:
            return "", "multi_sense_partial\"""",
        "new": """        if rendered:
            return " / ".join(rendered), \"\"""",
        "tests": (["python3", "-m", "unittest", "tests/test_english_pivot_translation.py"],),
    },
    {
        "name": "existing_english_overwritten",
        "file": "scripts/translate_english_from_french.py",
        "old": """        if english:
            # Preservation: an existing English value is never replaced by a draft.""",
        "new": """        if False:
            # mutation: existing English overwritten by a draft""",
        "tests": (["python3", "-m", "unittest", "tests/test_english_pivot_translation.py"],),
    },
    {
        "name": "lexical_status_verifies_english",
        "file": "scripts/audit_english_lexicon_coverage.py",
        "old": """    if review.get("status") != "verified":
        return "status_not_verified\"""",
        "new": """    if review.get("status") not in ("verified", "valide_par_referent_linguistique"):
        return "status_not_verified\"""",
        "tests": (["python3", "-m", "unittest", "tests/test_english_lexicon_coverage.py"],),
    },
    {
        "name": "provider_result_labelled_human",
        "file": "scripts/translate_english_from_french.py",
        "old": """                    "status": "machine_translated",
                    "engine": f"provider:{text_of(proposal.get('provider')) or 'unknown'}\",""",
        "new": """                    "status": "human_verified",
                    "engine": f"provider:{text_of(proposal.get('provider')) or 'unknown'}\",""",
        "tests": (["python3", "-m", "unittest", "tests/test_english_pivot_translation.py"],),
    },
    {
        "name": "provider_bypasses_the_glossary",
        "file": "scripts/translate_english_from_french.py",
        "old": """        translated, reason = translate_gloss(french, text_of(row.get("categorie")),
                                             glossary, pos_classes)""",
        "new": """        translated, reason = "", "no_glossary_match\"""",
        "tests": (["python3", "-m", "unittest", "tests/test_english_pivot_translation.py"],),
    },
    {
        "name": "inflection_crosses_part_of_speech",
        "file": "scripts/translate_english_from_french.py",
        "old": """                if candidate and _pos_matches(candidate, expected_pos):""",
        "new": """                if candidate:""",
        "tests": (["python3", "-m", "unittest", "tests/test_english_pivot_translation.py"],),
    },
)


def copy_tracked_tree(destination: Path) -> None:
    listing = subprocess.run(["git", "ls-files", "-z", "--cached", "--others",
                              "--exclude-standard"], cwd=ROOT, check=True,
                             capture_output=True).stdout
    files = [name for name in listing.decode("utf-8").split("\0")
             if name and not name.startswith("audio/") and not name.startswith("node_modules/")]
    tar_create = subprocess.run(["tar", "--null", "--files-from=-", "-cf", "-"],
                                cwd=ROOT, input="\0".join(files).encode("utf-8"),
                                check=True, capture_output=True)
    subprocess.run(["tar", "-xf", "-", "-C", str(destination)],
                   input=tar_create.stdout, check=True, capture_output=True)
    modules = ROOT / "node_modules"
    if modules.is_dir():
        (destination / "node_modules").symlink_to(modules, target_is_directory=True)


def run(command: list[str], cwd: Path) -> subprocess.CompletedProcess:
    return subprocess.run(command, cwd=cwd, capture_output=True, text=True, timeout=900)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", help="run a single mutation by name")
    args = parser.parse_args(argv)

    scenarios = [m for m in MUTATIONS if not args.only or m["name"] == args.only]
    if not scenarios:
        print(f"mutation inconnue: {args.only}", file=sys.stderr)
        return 2

    failures = []
    with tempfile.TemporaryDirectory(prefix="soninkegpt-mutation-") as directory:
        for scenario in scenarios:
            workspace = Path(directory) / scenario["name"]
            workspace.mkdir()
            copy_tracked_tree(workspace)
            target = workspace / scenario["file"]
            source = target.read_text(encoding="utf-8")
            if source.count(scenario["old"]) != 1:
                failures.append((scenario["name"], "ancre introuvable ou ambiguë"))
                shutil.rmtree(workspace)
                continue
            target.write_text(source.replace(scenario["old"], scenario["new"]), encoding="utf-8")
            caught = False
            details = []
            for command in scenario["tests"]:
                result = run(command, workspace)
                if result.returncode != 0:
                    caught = True
                else:
                    details.append(" ".join(command))
            status = "DÉTECTÉE" if caught else "NON DÉTECTÉE"
            print(f"[{status}] {scenario['name']}")
            if not caught:
                failures.append((scenario["name"], "suites restées vertes: " + ", ".join(details)))
            shutil.rmtree(workspace)

    if failures:
        print("\nÉCHEC — mutations non détectées:", file=sys.stderr)
        for name, reason in failures:
            print(f" - {name}: {reason}", file=sys.stderr)
        return 1
    print(f"\nPASS — {len(scenarios)} mutation(s) détectée(s) par les tests.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
