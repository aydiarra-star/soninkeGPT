#!/usr/bin/env python3
"""Strict audit for the 800-form SoninkeGPT lot 29 queue."""
from __future__ import annotations
import csv, json, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUEUE = ROOT / "data/candidates/lot29-800-2026-12-31.csv"
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
MANIFEST = ROOT / "data/voice-memory.json"
APPROVED = {"valide_par_referent", "valide_par_referent_linguistique", "validated_by_referent"}
PENDING = {
    "a_verifier", "a_clarifier", "candidat_dictionnaire_a_verifier",
    "source_externe_a_verifier", "source_historique_ocr_a_verifier",
    "hypothese_lexicale_a_valider", "non_resolu_a_documenter",
    "variante_probable_non_validee",
}
PENDING_AUTH = "audio_generation_authorized_lexical_review_pending"

def key(value: str) -> str:
    value = unicodedata.normalize("NFC", str(value or ""))
    return " ".join(value.replace("’", "'").replace("‘", "'").lower().split())

def read_csv(path: Path):
    with path.open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle, delimiter=";"))

def audit():
    queue = read_csv(QUEUE)
    lexicon = read_csv(LEXICON)
    if len(queue) != 800:
        raise ValueError(f"Lot 29 doit contenir exactement 800 lignes, trouvé: {len(queue)}")
    forms = [key(row.get("soninke", "")) for row in queue]
    if any(not form for form in forms) or len(set(forms)) != 800:
        raise ValueError("Forme vide ou doublon Soninké après normalisation stricte.")
    if len({row.get("candidate_id", "") for row in queue}) != 800:
        raise ValueError("Identifiants candidats manquants ou dupliqués.")

    lex_by_id = {row.get("id", ""): row for row in lexicon}
    approved_count = pending_count = 0
    for row in queue:
        auth = row.get("validation_status", "").strip().casefold()
        lexical = row.get("lexical_status", "").strip().casefold()
        tokens = {part.strip() for part in lexical.split(";") if part.strip()}
        source_row = lex_by_id.get(row.get("lexical_id", ""))
        if not source_row or key(source_row.get("soninke", "")) != key(row.get("soninke", "")):
            raise ValueError(f"Entrée absente ou incohérente dans le lexique: {row.get('soninke')}")
        if source_row.get("statut", "").strip() != row.get("lexical_status", "").strip():
            raise ValueError(f"Statut lexical modifié pour {row.get('soninke')}")
        if auth in APPROVED:
            if not (tokens & APPROVED):
                raise ValueError(f"Autorisation validée sans statut référent: {row.get('soninke')}")
            approved_count += 1
        elif auth == PENDING_AUTH:
            if tokens & APPROVED or not (tokens & PENDING):
                raise ValueError(f"Statut lexical non conforme à la file de revue: {row.get('soninke')}")
            pending_count += 1
        else:
            raise ValueError(f"Autorisation de génération inconnue: {auth}")

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    audio = {key(item.get("text", "")) for item in manifest.get("audio", [])}
    already = sorted(form for form in forms if form in audio)
    if already:
        raise ValueError(f"{len(already)} formes ont déjà un audio indexé: {already[:10]}")
    if approved_count != 117 or pending_count != 683:
        raise ValueError(f"Répartition incorrecte: {approved_count} validées, {pending_count} à vérifier.")
    return {"rows": len(queue), "distinct": len(set(forms)), "approved": approved_count, "lexical_review_pending": pending_count, "existing_audio": 0}

if __name__ == "__main__":
    result = audit()
    print("OK — " + json.dumps(result, ensure_ascii=False))
