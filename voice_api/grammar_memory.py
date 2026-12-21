"""Query-focused retrieval from the attested Soninke grammar YAML."""
from __future__ import annotations

import re
import unicodedata
from functools import lru_cache
from pathlib import Path
from typing import Any

import yaml
from yaml.constructor import ConstructorError

GRAMMAR_PATH = Path(__file__).resolve().parents[1] / "data" / "grammaire" / "soninke.yaml"
INTENT = re.compile(
    r"\b(grammaire|grammatical|conjugaison|conjuguer|conjugue|pronom|pronoms|"
    r"particule|particules|temps verbal|passe|accompli|futur|present|inaccompli|"
    r"gerondif|negation|negatif|forme verbale|ordre des mots)\b",
    re.IGNORECASE,
)
TOKEN = re.compile(r"[a-z0-9ŋñɲ']+", re.IGNORECASE)


class UniqueKeyLoader(yaml.SafeLoader):
    """Reject duplicate YAML keys instead of silently overwriting them."""

    def construct_mapping(self, node: yaml.MappingNode, deep: bool = False) -> dict:
        self.flatten_mapping(node)
        result: dict = {}
        for key_node, value_node in node.value:
            key = self.construct_object(key_node, deep=deep)
            try:
                duplicate = key in result
            except TypeError as exc:
                raise ConstructorError(
                    "while constructing a mapping", node.start_mark,
                    "found an unhashable key", key_node.start_mark,
                ) from exc
            if duplicate:
                raise ConstructorError(
                    "while constructing a mapping", node.start_mark,
                    f"duplicate key {key!r}", key_node.start_mark,
                )
            result[key] = self.construct_object(value_node, deep=deep)
        return result


@lru_cache(maxsize=1)
def _load_grammar() -> dict[str, Any]:
    with GRAMMAR_PATH.open("r", encoding="utf-8") as handle:
        data = yaml.load(handle, Loader=UniqueKeyLoader)
    required = {"pronoms", "temps", "particules", "classes", "verbes"}
    if not isinstance(data, dict) or not required.issubset(data):
        raise ValueError("Invalid grammar catalogue structure.")
    return data


def _fold(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", str(value or "").casefold())
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def _tokens(value: str) -> set[str]:
    return set(TOKEN.findall(_fold(value)))


def _matches(query: set[str], values: list[str]) -> bool:
    for value in values:
        for token in _tokens(value):
            if token in query:
                return True
            if len(token) >= 4 and any(
                len(item) >= 4 and (token.startswith(item) or item.startswith(token))
                for item in query
            ):
                return True
    return False


def _fields(record: dict[str, Any], names: tuple[str, ...]) -> str:
    return "; ".join(
        f"{name}={record[name]}"
        for name in names
        if name in record and record[name] not in (None, "", [], {})
    )


def retrieve_grammar_context(query: str, max_chars: int = 4800) -> str:
    """Select attested rules only; never derive or conjugate a new form."""
    raw = str(query or "").strip()
    if not raw or not INTENT.search(_fold(raw)):
        return ""
    try:
        data = _load_grammar()
    except (OSError, ValueError, yaml.YAMLError):
        return ""

    words = _tokens(raw)
    lines = [
        "MÉMOIRE GRAMMATICALE ATTESTÉE — données structurées, aucune forme générée.",
        "N'utiliser que les éléments explicitement présents ci-dessous. Une combinaison absente reste inconnue.",
    ]

    pronouns = []
    for item in data.get("pronoms", []):
        if isinstance(item, dict) and _matches(
            words, [str(item.get("forme", "")), str(item.get("fr", "")), str(item.get("personne", ""))]
        ):
            pronouns.append(_fields(item, ("forme", "personne", "fr", "serie")))
    if pronouns:
        lines.append("PRONOMS : " + " | ".join(pronouns[:6]))

    aliases = {
        "past": {"passe", "accompli", "hier"},
        "past_object": {"passe", "objet", "accompli"},
        "past_object_da": {"passe", "objet", "da"},
        "future": {"futur", "proche", "demain"},
        "future_lointain": {"futur", "lointain", "tard"},
        "imminent": {"imminent", "sur", "point"},
        "en_cours": {"present", "inaccompli", "cours", "habituel"},
        "en_cours_wa": {"wa", "inaccompli", "cours"},
        "en_cours_fayi": {"fayi", "inaccompli", "cours"},
        "en_cours_do": {"do", "inaccompli", "cours"},
        "imperatif": {"imperatif"},
        "imperatif_negatif": {"imperatif", "negation"},
        "future_negative": {"futur", "negation"},
        "future_negative_ntaxa": {"futur", "negation"},
        "past_negative": {"passe", "negation"},
    }
    tense_hits = []
    for key, record in data.get("temps", {}).items():
        if not isinstance(record, dict):
            continue
        if key in words or _matches(words, [key, str(record.get("nom", ""))]) or aliases.get(key, set()).intersection(words):
            tense_hits.append((key, record))
    if not tense_hits and words.intersection({"grammaire", "grammatical", "conjugaison", "conjuguer"}):
        for key in ("en_cours", "past", "future", "future_lointain", "imperatif"):
            record = data.get("temps", {}).get(key)
            if isinstance(record, dict):
                tense_hits.append((key, record))

    for key, record in tense_hits[:6]:
        detail = _fields(record, ("nom", "marqueur", "suffixe", "objet", "particule", "particule_verbe", "sans_sujet"))
        conjugation = data.get("classes", {}).get("regulier", {}).get("conjugaison", {}).get(key, {})
        if isinstance(conjugation, dict):
            class_detail = _fields(conjugation, ("forme", "personnes", "formes"))
            if class_detail:
                detail = (detail + "; classe régulière : " + class_detail).strip("; ")
        lines.append(f"TEMPS {key} : {detail or 'aucun détail structuré supplémentaire'}")

    verbs = []
    for key, record in data.get("verbes", {}).items():
        if not isinstance(record, dict):
            continue
        forms = [str(record.get(name, "")) for name in (
            "forme", "nom_action", "gerondif", "forme_objet", "gerondif_objet"
        )]
        if _matches(words, [str(record.get("fr", "")), key, *forms]):
            detail = _fields(record, (
                "fr", "forme", "nom_action", "gerondif", "forme_objet",
                "gerondif_objet", "classe", "transitif"
            ))
            overrides = record.get("conjugaison", {})
            exceptions = []
            if isinstance(overrides, dict):
                for tense_key, _ in tense_hits:
                    override = overrides.get(tense_key)
                    if isinstance(override, dict):
                        exceptions.append(tense_key + ": " + _fields(override, ("forme", "personnes", "formes")))
            if exceptions:
                detail += "; exceptions attestées : " + " | ".join(exceptions)
            verbs.append(f"{key} ({detail})")
    if verbs:
        lines.append("VERBES CORRESPONDANTS : " + " | ".join(verbs[:5]))

    if words.intersection({"particule", "particules", "nasale", "nasal", "pronoms"}):
        particles = data.get("particules", {})
        if isinstance(particles, dict):
            lines.append(
                "PARTICULES : personnes=" + str(particles.get("personnes", []))
                + "; par_initiale=" + str(particles.get("par_initiale", {}))
                + "; defaut=" + str(particles.get("defaut", ""))
                + "; à confirmer=" + str(particles.get("a_confirmer", []))
            )

    return "\n".join(lines)[:max_chars] if len(lines) > 2 else ""
