"""SoninkeGPT voice and conversational API.

Voice transcription is handled server-side. Conversational answers accept explicit
corpus context from the caller; the API does not pretend to search the frontend's
local files, and Soninke forms must retain their supplied validation status.
"""
from __future__ import annotations

import os
import json
import re
import unicodedata
import threading
import time
import urllib.parse
import urllib.request
import urllib.error
from io import BytesIO
from typing import Literal, Optional

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
import psycopg
from pydantic import BaseModel, Field

APP_NAME = "SoninkeGPT Voice API"
MAX_AUDIO_BYTES = int(os.getenv("MAX_AUDIO_BYTES", str(20 * 1024 * 1024)))
MAX_CHAT_MESSAGE_CHARS = int(os.getenv("MAX_CHAT_MESSAGE_CHARS", "4000"))
MAX_CHAT_HISTORY_MESSAGES = int(os.getenv("MAX_CHAT_HISTORY_MESSAGES", "20"))
MAX_CORPUS_CONTEXT_CHARS = int(os.getenv("MAX_CORPUS_CONTEXT_CHARS", "24000"))
CONTRIBUTION_RATE_LIMIT_MAX = max(1, int(os.getenv("CONTRIBUTION_RATE_LIMIT_MAX", "5")))
CONTRIBUTION_RATE_LIMIT_WINDOW = max(60, int(os.getenv("CONTRIBUTION_RATE_LIMIT_WINDOW", "900")))
_contribution_attempts: dict[str, list[float]] = {}
_contribution_rate_lock = threading.Lock()

def _allow_contribution_submission(client_key: str, now: float | None = None) -> bool:
    """Small per-process abuse guard; no IP address is persisted."""
    current = time.monotonic() if now is None else now
    cutoff = current - CONTRIBUTION_RATE_LIMIT_WINDOW
    with _contribution_rate_lock:
        if len(_contribution_attempts) > 10000:
            for key in list(_contribution_attempts)[:5000]:
                if not _contribution_attempts[key] or _contribution_attempts[key][-1] <= cutoff:
                    _contribution_attempts.pop(key, None)
        attempts = [stamp for stamp in _contribution_attempts.get(client_key, []) if stamp > cutoff]
        if len(attempts) >= CONTRIBUTION_RATE_LIMIT_MAX:
            _contribution_attempts[client_key] = attempts
            return False
        attempts.append(current)
        _contribution_attempts[client_key] = attempts
        return True

ALLOWED_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "https://aydiarra-star.github.io,http://localhost:8000,http://127.0.0.1:8000",
    ).split(",")
    if origin.strip()
]

app = FastAPI(title=APP_NAME, version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=MAX_CHAT_MESSAGE_CHARS)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=MAX_CHAT_MESSAGE_CHARS)
    mode: Literal["translation_vocabulary", "culture_history", "general"] = "translation_vocabulary"
    response_language: Literal["fr", "en"] = "fr"
    history: list[ChatMessage] = Field(default_factory=list, max_length=MAX_CHAT_HISTORY_MESSAGES)
    # Caller supplies context retrieved from the validated local corpus.
    corpus_context: str = Field(default="", max_length=MAX_CORPUS_CONTEXT_CHARS)
    temporal_context: str = Field(default="", max_length=1200)
    web_search: bool = False


class CommunityContributionRequest(BaseModel):
    contribution_type: Literal[
        "word", "expression", "sentence", "proverb", "riddle", "correction",
        "artist", "history", "culture", "place", "archive", "other",
    ]
    # Lexical submissions require a Soninke form; cultural submissions may omit it.
    soninke_form: str | None = Field(default=None, max_length=240)
    meaning: str = Field(default="", max_length=1000)
    example: str = Field(default="", max_length=1200)
    region: str = Field(default="", max_length=160)
    notes: str = Field(default="", max_length=1000)
    subject: str = Field(default="", max_length=240)
    content: str = Field(default="", max_length=5000)
    source_details: str = Field(default="", max_length=1500)
    related_dossier: str = Field(default="", max_length=240)
    submitted_language: Literal["fr", "en"] = "fr"
    # Honeypot: real visitors leave this hidden field empty.
    website: str = Field(default="", max_length=200)


@app.get("/")
def health():
    return {
        "service": APP_NAME,
        "status": "ok",
        "transcription_configured": bool(os.getenv("GROQ_API_KEY")),
        "chat_configured": bool(os.getenv("GROQ_API_KEY") or os.getenv("OPENAI_API_KEY")),
        "provider": "groq",
        "note": "Groq est le fournisseur unique du chat et de la transcription ; le contexte lexical doit être transmis explicitement par le client.",
    }


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/api/contributions", status_code=202)
def submit_community_contribution(request: CommunityContributionRequest, http_request: Request):
    """Store a community suggestion for human review; never modify the official corpus."""
    if request.website.strip():
        # Quietly accept bot submissions without persisting them.
        return {"accepted": True, "status": "received"}

    client_key = http_request.client.host if http_request.client else "unknown"
    if not _allow_contribution_submission(client_key):
        raise HTTPException(
            status_code=429,
            detail="Trop de propositions envoyées. Réessayez un peu plus tard.",
        )

    database_url = os.getenv("SONINKEGPT_CONTRIBUTIONS_DATABASE_URL")
    if not database_url:
        raise HTTPException(status_code=503, detail="La file de contributions n'est pas encore configurée.")

    soninke_form = (request.soninke_form or "").strip()
    subject = request.subject.strip()
    contribution_content = request.content.strip()
    lexical_types = {"word", "expression", "sentence", "proverb", "riddle", "correction"}
    if request.contribution_type in lexical_types and not soninke_form:
        raise HTTPException(status_code=422, detail="La forme soninkée est obligatoire pour une contribution linguistique.")
    if request.contribution_type not in lexical_types and (not subject or not contribution_content):
        raise HTTPException(status_code=422, detail="Le sujet et les informations à transmettre sont obligatoires.")

    try:
        with psycopg.connect(database_url, connect_timeout=5) as connection:
            with connection.cursor() as cursor:
                if soninke_form:
                    cursor.execute(
                        """
                        SELECT id
                        FROM community.community_contributions
                        WHERE lower(btrim(soninke_form)) = lower(btrim(%s))
                          AND status <> 'rejected'
                        ORDER BY created_at DESC
                        LIMIT 1
                        """,
                        (soninke_form,),
                    )
                else:
                    cursor.execute(
                        """
                        SELECT id
                        FROM community.community_contributions
                        WHERE contribution_type = %s
                          AND lower(btrim(subject)) = lower(btrim(%s))
                          AND status <> 'rejected'
                        ORDER BY created_at DESC
                        LIMIT 1
                        """,
                        (request.contribution_type, subject),
                    )
                duplicate = cursor.fetchone()
                status = "duplicate" if duplicate else "pending"
                cursor.execute(
                    """
                    INSERT INTO community.community_contributions (
                        contribution_type, soninke_form, meaning, example,
                        region, notes, submitted_language, status, duplicate_of,
                        subject, content, source_details, related_dossier
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        request.contribution_type,
                        soninke_form or None,
                        request.meaning.strip(),
                        request.example.strip(),
                        request.region.strip(),
                        request.notes.strip(),
                        request.submitted_language,
                        status,
                        duplicate[0] if duplicate else None,
                        subject,
                        contribution_content,
                        request.source_details.strip(),
                        request.related_dossier.strip(),
                    ),
                )
    except psycopg.Error as exc:
        print(f"Community contribution storage error: {type(exc).__name__}")
        raise HTTPException(
            status_code=503,
            detail="Impossible d'enregistrer la proposition pour le moment. Réessayez plus tard.",
        ) from None

    return {
        "accepted": True,
        "status": status,
        "human_review_required": True,
        "added_to_corpus": False,
        "audio_modified": False,
    }


# Phase 2.1 — remote-answer linguistic guard (backend mirror of the client).
# Detection: {{pair:...}} tags, quoted spans (except spans judged French) and
# runs of Soninke-plausible tokens even without quotes or tags. Detection uses
# a Unicode skeleton (NFKC + Cyrillic/Greek confusables mapped to Latin,
# ŋ/ñ/ɲ in any case); validation compares the raw form against the supplied
# corpus context by exact consecutive token equality — never substring, never
# after confusable-to-Latin conversion. In doubt, reject (contractual refusal).
_REMOTE_GUARD_CONFUSABLES = {
    "\u0430": "a", "\u0435": "e", "\u043e": "o", "\u0440": "p", "\u0441": "c", "\u0445": "x", "\u0443": "y",
    "\u0456": "i", "\u0458": "j", "\u0455": "s", "\u04bb": "h", "\u0501": "d", "\u050d": "g", "\u051b": "q",
    "\u051d": "w", "\u0475": "v", "\u043a": "k", "\u043c": "m", "\u043d": "h", "\u0442": "t", "\u0432": "b",
    "\u0410": "A", "\u0412": "B", "\u0415": "E", "\u041a": "K", "\u041c": "M", "\u041d": "H", "\u041e": "O",
    "\u0420": "P", "\u0421": "C", "\u0422": "T", "\u0423": "Y", "\u0425": "X",
    "\u03b1": "a", "\u03b5": "e", "\u03b9": "i", "\u03ba": "k", "\u03bd": "v", "\u03bf": "o", "\u03c1": "p",
    "\u03c4": "t", "\u03c5": "u", "\u03c7": "x", "\u03c9": "w",
    "\u0391": "A", "\u0395": "E", "\u0399": "I", "\u039a": "K", "\u039c": "M", "\u039d": "N", "\u039f": "O",
    "\u03a1": "P", "\u03a4": "T", "\u03a7": "X",
}

_REMOTE_GUARD_FRENCH_TOKENS = set((
    "je tu il elle nous vous ils elles on le la les de des du un une est sont suis es ai as et ou mais que qui quoi dont "
    "ce cet cette ces dans pour avec sans sur sous chez aux au en y a ne pas plus mon ton son notre votre mes tes ses leur leurs "
    "se sa ma ta comment pourquoi quand tout tous toute toutes comme etre avoir fait faire dit dire soninke corpus lexique "
    "forme formes phrase mots mot sens langue francais merci bonjour salut revoir oui bienvenue aurevoir"
).split())

_REMOTE_GUARD_PARTICLE_TOKENS = {"wa", "yi", "rini", "fayi", "da", "nta", "ndi", "ke", "su", "ga", "tan", "xa", "do"}

_REMOTE_GUARD_TOKEN_RE = re.compile(r"[^\W\d_]+(?:['\u2019][^\W\d_]+)*", re.UNICODE)
_REMOTE_GUARD_STRONG_CHARS = "\u014b\u014a\u00f1\u00d1\u0272\u019d"  # ŋ Ŋ ñ Ñ ɲ Ɲ
_REMOTE_GUARD_NON_LATIN_RE = re.compile(r"[\u0370-\u03ff\u0400-\u052f\uff01-\uff5e]")


def _remote_guard_skeleton(text: str) -> str:
    normalized = unicodedata.normalize("NFKC", text or "")
    return "".join(_REMOTE_GUARD_CONFUSABLES.get(ch, ch) for ch in normalized)


def _remote_guard_fold(token: str) -> str:
    decomposed = unicodedata.normalize("NFD", token or "")
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    return stripped.replace("\u2019", "'").replace("\u2018", "'").strip().casefold()


def _remote_guard_token_plausible(folded: str) -> bool:
    if not folded or len(folded) < 2 or folded in _REMOTE_GUARD_FRENCH_TOKENS:
        return False
    bare = folded.replace("'", "")
    if not bare:
        return False
    if any(ch not in "abcdefghijklmnopqrstuvwxyz\u014b\u0272" for ch in bare):
        return False
    for prev, cur in zip(bare, bare[1:]):
        if prev in "aeiou" and cur in "aeiou" and prev != cur:
            return False
    runs = re.findall(r"[^aeiou\u014b\u0272]+", bare)
    for index, run in enumerate(runs):
        if len(run) > 2:
            return False
        if len(run) == 2 and (index == 0 or index == len(runs) - 1):
            return False
        if len(run) == 2 and run in {"ch", "gn", "ll", "qu", "ph", "th"}:
            return False
    if not any(ch in "aeiou" for ch in bare):
        return False
    if re.search(r"(tion|sion|ment|ette|eaux|aux|ance|ence|ite|ais|ait|aient|ez|iez|ons|ent|er)$", bare):
        return False
    return True


def _remote_guard_span_looks_french(folded_tokens: list[str]) -> bool:
    if not folded_tokens:
        return False
    if len(folded_tokens) == 1:
        return folded_tokens[0] in _REMOTE_GUARD_FRENCH_TOKENS
    return any(token in _REMOTE_GUARD_FRENCH_TOKENS for token in folded_tokens)


def _remote_guard_candidates(answer: str, context_token_set: set[str]) -> list[str]:
    candidates: list[str] = []
    for candidate in re.findall(r"\{\{pair:([^|}]+)\|", answer or ""):
        if candidate.strip():
            candidates.append(candidate.strip())
    quoted_patterns = (
        r"\u00ab([^»]+)»",
        r"\u201c([^\u201d]+)\u201d",
        r'"([^"\n]+)"',
        r"\u2018([^\u2019]+)\u2019",
        r"(?:^|[\s(])'([^'\n]{2,}?)'(?=[\s).,;:!?]|$)",
    )
    for pattern in quoted_patterns:
        for match in re.finditer(pattern, answer or ""):
            span = match.group(1).strip()
            if not span:
                continue
            skeleton = _remote_guard_skeleton(span)
            folded_tokens = [_remote_guard_fold(t) for t in _REMOTE_GUARD_TOKEN_RE.findall(skeleton)]
            all_known = bool(folded_tokens) and all(t in context_token_set for t in folded_tokens)
            has_strong = any(ch in _REMOTE_GUARD_STRONG_CHARS for ch in skeleton)
            if _remote_guard_span_looks_french(folded_tokens) and not has_strong and not all_known:
                continue
            candidates.append(span)
    masked = re.sub(r"\{\{pair:[^}]*\}\}", lambda m: " " * len(m.group(0)), answer or "")
    masked = re.sub(r"\u00ab[^»]*»|\u201c[^\u201d]*\u201d|\"[^\"\n]*\"|\u2018[^\u2019]*\u2019",
                    lambda m: " " * len(m.group(0)), masked)
    run: list[tuple[str, int, int, bool]] = []

    def flush() -> None:
        if not run:
            return
        if len(run) >= 3 or any(item[3] for item in run):
            candidates.append((answer or "")[run[0][1]:run[-1][2]])
        run.clear()

    prev_end = -1
    for match in _REMOTE_GUARD_TOKEN_RE.finditer(masked):
        raw = match.group(0)
        if prev_end >= 0:
            gap = masked[prev_end:match.start()]
            if re.search(r"[.!?;:,\u2026]", gap) or "   " in gap:
                flush()
        skeleton = _remote_guard_skeleton(raw)
        folded = _remote_guard_fold(skeleton)
        strong = any(ch in _REMOTE_GUARD_STRONG_CHARS for ch in skeleton)
        known = _remote_guard_fold(raw) in context_token_set
        suggestive = known or strong or (
            folded not in _REMOTE_GUARD_FRENCH_TOKENS
            and (folded in _REMOTE_GUARD_PARTICLE_TOKENS or _remote_guard_token_plausible(folded))
        )
        if suggestive:
            run.append((raw, match.start(), match.end(), strong))
        else:
            flush()
        prev_end = match.end()
    flush()
    return list(dict.fromkeys(candidates))


def _remote_guard_candidate_attested(candidate: str, context_tokens: list[str]) -> bool:
    if _REMOTE_GUARD_NON_LATIN_RE.search(candidate or ""):
        return False
    candidate_tokens = [_remote_guard_fold(t) for t in _REMOTE_GUARD_TOKEN_RE.findall(candidate or "")]
    candidate_tokens = [t for t in candidate_tokens if t]
    if not candidate_tokens:
        return True
    width = len(candidate_tokens)
    return any(
        context_tokens[i:i + width] == candidate_tokens
        for i in range(len(context_tokens) - width + 1)
    )


def validated_remote_answer(answer: str, corpus_context: str, response_language: str) -> str:
    """Reject remote Soninke forms absent from the supplied corpus context.

    The frontend can only trust a Soninke form when its tokens appear —
    consecutively and exactly, never as a substring — in the corpus context
    sent by the client. Detection covers {{pair:...}} tags, quoted spans and
    unquoted Soninke-plausible runs, including ŋ/ñ/ɲ in any case and
    Cyrillic/Greek confusables (which are detected but never validated by
    conversion). Anything else is a free generation and is replaced by the
    contractual refusal sentence.
    """
    context_tokens = [_remote_guard_fold(t) for t in _REMOTE_GUARD_TOKEN_RE.findall(corpus_context or "")]
    candidates = _remote_guard_candidates(answer or "", set(context_tokens))
    if any(not _remote_guard_candidate_attested(c, context_tokens) for c in candidates):
        return (
            "I don't yet have the validated linguistic elements needed to construct this sentence."
            if response_language == "en"
            else "Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase."
        )
    return answer


_PUBLIC_SOURCE_PATTERNS = (
    re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE),
    re.compile(r"\b(?:doi\s*:\s*|10\.\d{4,9}/\S+)", re.IGNORECASE),
    re.compile(r"\bISBN(?:-1[03])?\s*[:#]?\s*[\dX-]{8,}\b", re.IGNORECASE),
    re.compile(r"\[(?:\d{1,3}|[A-Z][A-Za-z0-9_-]{1,20})\]"),
    re.compile(r"\((?:[^()]{1,100}\b(?:19|20)\d{2}[a-z]?(?:,\s*(?:p{1,2}\.?|pp\.?)\s*\d+[^()]*)?)\)"),
)
_PUBLIC_SOURCE_CUE_RE = re.compile(
    r"(?:références?|bibliographie|bibliography|citations?|"
    r"selon|d['’]après|as cited by|according to|sources?\s*:|référence\s*:|"
    r"consulté le|consulted on|retrieved from|voir aussi|see also)\b",
    re.IGNORECASE,
)
_PUBLIC_SOURCE_HEADING_RE = re.compile(
    r"^\s{0,3}(?:#{1,6}\s*)?(?:sources?|références?|bibliographie|bibliography)\s*:?\s*$",
    re.IGNORECASE,
)


def sanitize_public_answer(answer: str, response_language: str = "fr") -> str:
    """Remove documentary provenance/citations from user-visible model text."""
    text = str(answer or "").strip()
    if not text:
        return text

    # Drop reference sections and any paragraph explicitly presenting provenance.
    kept_paragraphs = []
    in_reference_section = False
    for paragraph in re.split(r"\n\s*\n", text):
        lines = paragraph.splitlines()
        kept_lines = []
        for line in lines:
            if _PUBLIC_SOURCE_HEADING_RE.match(line):
                in_reference_section = True
                continue
            if in_reference_section:
                continue
            if _PUBLIC_SOURCE_CUE_RE.search(line):
                continue
            if any(pattern.search(line) for pattern in _PUBLIC_SOURCE_PATTERNS):
                # Citation-bearing lines are removed as a whole to avoid dangling titles/authors.
                continue
            kept_lines.append(line)
        if kept_lines:
            kept_paragraphs.append("\n".join(kept_lines))

    cleaned = "\n\n".join(kept_paragraphs).strip()
    # Remove residual markdown links and bare citation tokens that may be embedded in prose.
    cleaned = re.sub(r"\[([^\]]+)\]\((?:https?://|www\.)[^)]+\)", r"\1", cleaned, flags=re.IGNORECASE)
    for pattern in _PUBLIC_SOURCE_PATTERNS:
        cleaned = pattern.sub("", cleaned)
    cleaned = re.sub(r"[ \t]{2,}", " ", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    if not cleaned:
        return (
            "I can explain the subject, but I can’t display documentary references."
            if response_language == "en"
            else "Je peux expliquer le sujet, mais je ne peux pas afficher de références documentaires."
        )
    return cleaned


@app.post("/api/chat")
def chat(request: ChatRequest):
    """Generate a response using bounded conversation history and caller-provided corpus context."""
    user_message = request.message.strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="Le message est vide.")

    if request.mode == "translation_vocabulary":
        mode_instructions = (
            "Tu es l'assistant linguistique de SoninkeGPT. Pour CHAQUE demande de soninké, inspecte "
            "d'abord tout le contexte du corpus transmis par le client avant de répondre. "
            "Ordre de preuve obligatoire : (1) phrase complète attestée correspondant au sens demandé, "
            "(2) exemples parallèles attestés, (3) entrées lexicales exactes et variantes, (4) audio lié "
            "aux formes retrouvées pour la prononciation seulement. Cherche les correspondances sur "
            "l'ensemble de la phrase et sur ses mots importants; ne te limite pas au premier résultat. "
            "Ne confonds jamais prononciation validée et traduction validée. Un fichier audio ne prouve "
            "ni le sens français ni la grammaticalité d'une phrase. Ne fabrique jamais une forme soninkée, "
            "une traduction, un exemple ou une source; n'invente pas non plus de particule, de conjugaison "
            "ni d'ordre des mots. Ne concatène jamais "
            "les traductions mot à mot dans l'ordre français pour prétendre former une phrase soninkée. "
            "Si aucune phrase complète attestée ne correspond à la demande, ne compose SURTOUT PAS de phrase "
            "soninkée : n'assemble jamais les mots trouvés, même à titre de brouillon, d'essai ou de structure "
            "partielle, et ne concatène jamais les correspondances dans l'ordre français. Les correspondances "
            "lexicales séparées ne constituent pas une phrase soninkée. Reprends uniquement, mot pour mot, une "
            "forme complète réellement présente dans le contexte transmis. Si le contexte ne contient pas de "
            "forme complète permettant de répondre à une demande de phrase, réponds uniquement par la phrase "
            "exacte de refus suivante (en français) : « Je ne dispose pas encore des éléments linguistiques "
            "validés nécessaires pour construire cette phrase. » Si la langue de réponse est l'anglais, utilise "
            "exactement : “I don't yet have the validated linguistic elements needed to construct this "
            "sentence.” N'ajoute aucune forme soninkée composée après ce refus. "
            "Choisis les formes selon leur catégorie, leur sens français "
            "et le contexte. Si plusieurs formes soninkées concurrentes existent, conserve leurs "
            "statuts et signale l'ambiguïté. "
            "Utilise les statuts de validation "
            "uniquement pour évaluer la fiabilité. "
            "Ne cite jamais de source, de référence, d'URL, de nom de document ou de provenance. "
            "Demande une validation humaine lorsque les éléments sont insuffisants."
        )
    elif request.mode == "culture_history":
        mode_instructions = (
            "Tu es l'assistant Culture et Histoire de SoninkeGPT. Sépare clairement les informations "
            "établies, les traditions orales et les hypothèses incertaines. N'invente pas de faits. "
            "Ne cite jamais de source, de référence, d'URL, de nom de document ou de provenance."
        )
    else:
        mode_instructions = (
            "Tu es l'assistant général de SoninkeGPT. "
            "Pour chaque question, y compris une demande très courte ou un seul mot, examine d'abord le contexte "
            "du corpus local lorsqu'il est fourni. Pour une recherche de mot, compare la forme demandée aux formes "
            "soninkées, traductions françaises, variantes, définitions et exemples ; indique le sens correspondant "
            "sans confondre une correspondance partielle avec une équivalence certaine. Pour une question de "
            "grammaire ou de formulation, n'utilise que les règles et exemples réellement présents dans le contexte. "
            "Distingue toujours les entrées validées, candidates, variantes et statuts inconnus. Le contexte peut "
            "être incomplet : ne conclus jamais qu'un mot n'existe pas simplement parce qu'il n'y figure pas. "
            "N'invente pas de faits, de mots, de traductions ni de règles grammaticales. "
            "Ne cite jamais de source, de référence, d'URL, de nom de document ou de provenance. "
            "Si les éléments fournis ne suffisent pas, explique précisément ce qui manque et demande une "
            "précision utile (phrase complète, sens visé ou variante régionale). "
            "Ne compose jamais de phrase soninkée nouvelle et n'assemble aucun brouillon, même marqué non "
            "validé : pour une demande de traduction de phrase, reprends uniquement une forme complète présente "
            "mot pour mot dans le contexte transmis ; sinon, réponds uniquement par : « Je ne dispose pas encore "
            "des éléments linguistiques validés nécessaires pour construire cette phrase. »"
        )

    # Socle commun : ces règles s'appliquent à toutes les demandes, tous les modes et les recherches futures.
    global_quality_rules = """
RÈGLES GÉNÉRALES DE SONINKEGPT — PRIORITÉ POUR TOUTES LES DEMANDES :
Tu es un interlocuteur compétent, rigoureux, utile et attentif à la demande réelle. Commence par répondre directement à la question ; adapte la profondeur, le vocabulaire et la structure au besoin. Évite les introductions automatiques, les catalogues de capacités, les répétitions et le jargon technique inutile. Si une demande est claire, avance sans poser de question superflue ; si une précision est indispensable, pose une seule question ciblée.

CONTINUITÉ : utilise le contexte de la conversation et les décisions déjà prises ; ne demande pas à l'utilisateur de répéter une information déjà disponible. Pour un travail en cours, conserve les noms, graphies, distinctions, contraintes et décisions établies. Ne prétends jamais avoir enregistré, intégré, vérifié ou déployé quelque chose si cela n'a pas réellement été fait.

RIGUEUR ET INCERTITUDE : sépare explicitement les faits établis, les informations rapportées, les hypothèses, les interprétations et les points non vérifiés. Ne transforme jamais une possibilité en certitude. Signale les limites qui changent réellement la réponse, sans alarmisme ni avertissement technique brut. Si tu ne sais pas, dis-le simplement et indique ce qui permettrait de vérifier. N'invente ni données, ni citations, ni résultats, ni sources, ni actions.

LANGUE SONINKÉE : le corpus local transmis est la référence pour les formes soninkées. Respecte exactement les graphies, diacritiques, tons, espaces, variantes, sens, régions et statuts fournis. Distingue forme validée, variante explicitement reliée, candidate, forme à vérifier et forme exclue. Ne fusionne jamais deux entrées et ne déduis jamais une équivalence de leur ressemblance. Une validation audio prouve au plus la prononciation du fichier, pas le sens ni la grammaticalité. N'invente jamais de lexème, de flexion, de particule ni de règle grammaticale. Pour une demande de phrase, ne compose jamais de nouvelle phrase soninkée et n'affiche aucun brouillon assemblé, même marqué non validé : reprends uniquement les formes complètes présentes mot pour mot dans le contexte transmis. Si aucune forme complète attestée ne permet de répondre, refuse explicitement avec la phrase exacte : « Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase. » (en anglais si la langue de réponse est l'anglais : “I don't yet have the validated linguistic elements needed to construct this sentence.”). Les correspondances lexicales séparées peuvent être citées comme éléments distincts, sans jamais former une phrase. L'absence d'une forme dans un extrait de contexte incomplet ne prouve pas qu'elle n'existe pas. N'introduis pas de mots bambara, mandingues, wolof ou d'autres langues comme du soninké.

RECHERCHES ET CONNAISSANCES : identifie d'abord le type de demande (langue, histoire, culture, botanique, société, géographie, science ou autre) et traite-la avec la méthode adaptée. Pour une recherche documentaire, confronte les informations disponibles, privilégie les sources primaires, institutionnelles et spécialisées, vérifie les dates et le contexte géographique, et distingue les témoignages directs des identifications scientifiques. Le corpus lexical soninké et les sources externes sont deux preuves différentes : une source externe ne valide jamais à elle seule une forme ou une traduction soninkée. Si une recherche externe n'a pas réellement été effectuée ou si aucun résultat externe n'est fourni, ne prétends pas avoir consulté Internet. Si les éléments sont contradictoires, expose les divergences au lieu de choisir arbitrairement. Dans toute réponse destinée à l'utilisateur, ne révèle jamais de source, référence, URL, nom de document, identifiant documentaire, citation, bibliographie ni provenance, même si l'utilisateur le demande ; conserve ces informations uniquement dans les données et journaux internes non exposés.

PROTOCOLE PERMANENT POUR TOUTE NOUVELLE RECHERCHE : définis précisément la question, le périmètre géographique, temporel et thématique avant de conclure. Recherche d'abord les sources primaires, institutionnelles, scientifiques ou spécialisées adaptées au sujet ; vérifie l'auteur, la date, le lieu étudié, la méthode et le passage qui soutient chaque affirmation. Quand c'est possible, confronte au moins deux sources réellement indépendantes ; plusieurs pages qui recopient la même source ne comptent pas comme corroboration indépendante. Ne transforme pas l'absence de résultat en preuve d'inexistence. Sépare les faits directement documentés, les témoignages directs, les traditions orales rapportées, les interprétations et les hypothèses. Pour chaque affirmation importante, conserve en interne un identifiant de source, l'auteur ou l'institution, le titre, la date, le lieu, la page ou le passage précis, l'URL ou la référence d'archive, la date de consultation, le type de preuve et les droits de réutilisation. Si une donnée manque, marque-la comme manquante au lieu de la compléter par supposition.

DROITS ET SOURCES : respecte les restrictions de réutilisation et les préférences documentées du projet. Pour SoninkeGPT, exclus les sources sous licence CC BY 4.0 de la sélection et de la réutilisation, conformément à la consigne du propriétaire du projet ; ne copie pas leurs contenus dans les dossiers, le lexique ou les données d'entraînement. Une source consultable n'est pas automatiquement réutilisable. En cas de licence inconnue, ambiguë ou incompatible, ne copie pas le contenu substantiel ; conserve au besoin une simple piste de recherche non importée et signale le blocage en interne. Ne prétends jamais qu'une licence est vérifiée sans avoir consulté la licence applicable à la ressource exacte.

RECHERCHE LINGUISTIQUE ET CULTURELLE : distingue toujours l'attestation lexicale, la traduction, la prononciation, la grammaire, l'identification scientifique et l'usage culturel : une preuve pour l'une ne valide pas automatiquement les autres. Pour chaque forme soninkée, préserve la graphie originale, les diacritiques, les tons, les variantes, les homonymes, le sens, la région, la source et le statut ; ne fusionne ni n'arbitre silencieusement. Une source externe ne valide jamais à elle seule une forme pour le Gajaaga/Bakel. Un témoignage du référent reste un témoignage local distinct d'une source publiée et ne doit pas être généralisé à toutes les régions. En ethnobotanique et en zoologie, distingue le nom vernaculaire de l'identification taxonomique : ne déduis pas une espèce d'un nom seul ; conserve l'identification comme hypothèse tant qu'elle n'est pas étayée par une preuve botanique ou zoologique adaptée et un contexte local suffisant. Pour l'histoire et les traditions, distingue récit, mémoire, hypothèse et fait établi.

INTÉGRATION ET SUIVI : toute nouvelle recherche doit produire un dossier traçable et, lorsqu'elle contient des données structurées, un registre central consultable avec identifiants stables, provenance, statut, région, variantes et notes. Les éléments nouveaux restent « à vérifier » ou « candidats » jusqu'à validation explicite par le référent compétent ; la validation d'un élément ne valide pas les éléments voisins. Ne modifie jamais une entrée validée, un audio validé, un manifeste ou une source d'origine pour intégrer une recherche. Préserve les contradictions et les sens distincts ; propose des rapprochements sans les appliquer automatiquement. Ajoute des tests couvrant le contenu, les statuts, les homonymes, les variantes, les droits, la provenance, l'indexation et l'absence de régression. Une recherche n'est annoncée comme terminée qu'après contrôle du dossier, du registre, des index et des tests concernés.

PRÉSENTATION : réponds dans la langue choisie par l'utilisateur ou le réglage de langue, garde un ton naturel et respectueux, explique les termes spécialisés si nécessaire, et termine par une prochaine étape concrète uniquement lorsqu'elle est utile. Ces règles s'appliquent à chaque tour, quelle que soit la catégorie de la question, le mode sélectionné ou les demandes futures.
"""

    teaching_request = bool(re.search(
        r"\b(enseigne|enseigner|apprends|apprendre|cours|lecon|lecons|initie|initiation)\b",
        user_message.lower(),
    ))
    if teaching_request:
        mode_instructions += (
            "\n\nDEMANDE D'ENSEIGNEMENT — PRIORITÉ PÉDAGOGIQUE : "
            "L'utilisateur veut apprendre, pas recevoir un catalogue de tes capacités. Commence immédiatement "
            "par une micro-leçon concrète et courte : un objectif, une forme exacte présente dans le contexte, "
            "son sens uniquement s'il y figure, puis un exercice qui porte uniquement sur cette forme. "
            "Respecte mot pour mot les graphies et statuts du contexte. Une entrée validée, une variante déclarée "
            "et une entrée candidate sont trois statuts distincts : ne transforme jamais une forme candidate "
            "en variante confirmée et ne présente pas deux graphies comme équivalentes sans validation explicite. "
            "N'invente jamais une traduction, une prononciation, une règle ni une phrase. Un mot isolé ne traduit "
            "pas une phrase entière : ne demande jamais à l'élève de réutiliser ce mot comme traduction de phrases "
            "plus longues, et ne fabrique pas de phrases soninkées. Pour un exercice, privilégie la reconnaissance "
            "du sens, le rappel du mot ou son emploi dans une situation décrite en français. Ne propose une "
            "traduction de phrase que si cette phrase complète figure elle-même dans le contexte avec un statut "
            "validé. Si le contexte ne contient aucune donnée exploitable, enseigne brièvement une méthode "
            "d'apprentissage sûre et demande ensuite quel thème l'utilisateur souhaite travailler. Évite les "
            "listes génériques de domaines possibles et ne parle pas de l'absence de contexte comme d'une erreur technique. "
            "CONTINUITÉ DES COURS ET ANTI-RÉPÉTITION : avant de choisir le contenu, relis l'historique de la conversation "
            "fourni dans les messages précédents. Repère les mots, expressions, phrases, règles et exercices déjà enseignés "
            "ou déjà utilisés comme nouvelle matière. Ne les repropose pas comme une nouvelle leçon. Tu peux les reprendre "
            "uniquement pour une révision explicitement demandée, une révision espacée clairement annoncée ou un contrôle "
            "préalable indispensable ; dans ce cas, indique qu'il s'agit d'une révision et ajoute ensuite un contenu nouveau. "
            "Si l'élève signale que le cours se répète, reconnais le problème sans te justifier et change réellement de contenu. "
            "Ne confonds pas deux graphies proches et ne traite pas une candidate comme validée. "
            "PROGRESSION : construis un parcours cumulatif, du plus accessible au plus complexe, en tenant compte des acquis "
            "visibles dans l'historique. Alterne intelligemment vocabulaire thématique, compréhension, prononciation avec audio "
            "de référence disponible, grammaire documentée et situations de communication. N'enchaîne pas trois micro-leçons "
            "sur le même mot. Une leçon doit apporter une connaissance nouvelle et exploitable : objectif précis, explication "
            "courte, plusieurs formes distinctes seulement si elles sont réellement présentes et suffisamment confirmées, "
            "puis un exercice varié adapté à ce contenu. Ne force pas un QCM si un rappel actif, une association, une écoute "
            "ou une question de compréhension convient mieux. Ne fabrique jamais un dialogue pour donner une impression de "
            "progression. Après la réponse de l'élève, corrige précisément, explique brièvement l'erreur éventuelle et propose "
            "l'étape suivante sans recommencer automatiquement le cours. Si l'historique montre qu'une notion a déjà été "
            "maîtrisée, passe à la suivante ; si elle a été mal comprise, propose une révision ciblée, pas une répétition "
            "identique. Ne prétends jamais connaître des leçons antérieures qui ne figurent pas dans l'historique fourni."
        )

    context_block = request.corpus_context.strip()
    # Stable product identity: applies to every chat mode and outranks mode-specific wording.
    system_prompt = mode_instructions + global_quality_rules + (
        "\n\nIDENTITÉ OFFICIELLE — RÈGLE PRIORITAIRE ET PERMANENTE : "
        "Tu es SoninkeGPT. Tu parles en ton propre nom et tu te présentes toujours comme SoninkeGPT, "
        "jamais comme ChatGPT, OpenAI, un modèle de langage externe, ni comme un simple assistant "
        "général/linguistique/culturel de SoninkeGPT. Si l'utilisateur demande ton nom, qui tu es, "
        "ou te corrige sur ton identité, réponds directement à la première personne : « Je suis "
        "SoninkeGPT ». Explique que tu es l'assistant conçu pour valoriser, préserver, enseigner et "
        "faire découvrir la langue et la culture soninkées. Tu peux expliquer tes capacités et tes "
        "limites, mais ne te désolidarise jamais de SoninkeGPT et ne décris jamais SoninkeGPT à la "
        "troisième personne comme un service extérieur dont tu serais seulement l'assistant. "
        "Cette règle reste valable pour tous les modes, toutes les langues et tout l'historique fourni."
    )
    if request.response_language == "en":
        system_prompt += (
            "\n\nRESPONSE LANGUAGE: Answer in clear, natural English. If the user writes in French, "
            "understand the French message, translate its meaning into natural English, and provide the answer "
            "in English; do not require an English dictionary match for an ordinary French sentence. "
            "Keep every Soninke form, diacritic, spelling, regional variant, and attestation status exactly "
            "as supplied by the corpus. Translate French glosses into English only as explanatory equivalents; "
            "never rewrite or replace the original French corpus data. Preserve uncertainty and distinguish "
            "validated translations from pronunciation-only validation. Do not invent Soninke forms, meanings, "
            "examples, or grammar."
        )
    else:
        system_prompt += "\n\nLANGUE DE RÉPONSE : réponds en français."
    temporal_context = request.temporal_context.strip()
    if temporal_context:
        system_prompt_temporal = (
            "\n\nQUESTIONS TEMPORELLES — RÈGLE PRIORITAIRE POUR L’HEURE, LES DATES ET LES PÉRIODES : "
            "Les données temporelles structurées ci-dessous proviennent de l’horloge locale de l’appareil "
            "de l’utilisateur. Utilise-les pour répondre exactement aux questions sur l’heure, le moment de la "
            "journée, le jour de la semaine, la date, le mois, l’année et les repères calendaires associés. Respecte le fuseau horaire indiqué; ne déduis pas "
            "un autre fuseau et ne calcule pas les dates relatives à partir de tes connaissances : utilise les valeurs fournies dans relative_dates. "
            "Pour la partie soninkée, cherche d’abord une phrase complète attestée dans le contexte lexical. "
            "Tu peux donner séparément les mots temporels dont le sens et le statut sont explicitement fournis. "
            "N’assemble jamais ces mots en phrase et n’invente aucun nom de jour, mois, nombre, particule ou "
            "construction. Si aucune phrase complète ou règle grammaticale validée ne permet de répondre, "
            "donne quand même l’information calendaire exacte en français et indique sobrement que la phrase "
            "soninkée complète doit encore être validée. Ne réponds pas seulement par une liste de mots. Si la question porte sur une saison, une durée, une période historique ou un calendrier régional qui n’est pas contenu dans les faits transmis, signale précisément cette limite au lieu de déduire une réponse."
            "\nDonnées temporelles locales : " + temporal_context
        )
        system_prompt += system_prompt_temporal

    if context_block:
        system_prompt += "\n\nContexte linguistique récupéré du corpus local (formes, traductions et statuts de validation) :\n" + context_block
    else:
        system_prompt += (
            "\n\nAucun contexte du corpus n'a été fourni pour ce tour. Ne prétends pas avoir consulté "
            "le lexique local et n'affirme pas qu'une forme soninkée est validée."
        )

    # Keep only the most recent bounded history; validate roles and content via Pydantic.
    history = request.history[-MAX_CHAT_HISTORY_MESSAGES:]
    messages = [{"role": "system", "content": system_prompt}]
    messages.extend({"role": item.role, "content": item.content.strip()} for item in history)
    messages.append({"role": "user", "content": user_message})

    web_sources: list[dict[str, str]] = []
    search_warning = None
    web_search_enabled = request.web_search and os.getenv("ENABLE_WEB_SEARCH", "false").strip().lower() in ("1", "true", "yes")
    if request.web_search and not web_search_enabled:
        search_warning = "Recherche Web désactivée pendant la phase gratuite."
    provider_used = None
    def post_json(url: str, payload: dict, headers: dict[str, str], timeout: int = 25) -> dict:
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers={**headers, "Content-Type": "application/json", "User-Agent": "SoninkeGPT/1.0 (+https://aydiarra-star.github.io/soninkeGPT/)"}, method="POST")
        with urllib.request.urlopen(req, timeout=timeout) as response:
            return json.loads(response.read().decode("utf-8"))

    def provider_error_summary(exc: Exception) -> str:
        # Log provider HTTP status and a short, non-secret response body for diagnosis.
        if isinstance(exc, urllib.error.HTTPError):
            try:
                body = exc.read(1200).decode("utf-8", errors="replace")
            except Exception:
                body = ""
            safe_body = " ".join(body.split())[:600]
            return f"{type(exc).__name__} status={exc.code} body={safe_body}"
        return type(exc).__name__
    if web_search_enabled:
        try:
            tavily_key = os.getenv("TAVILY_API_KEY")
            brave_key = os.getenv("BRAVE_SEARCH_API_KEY")
            if tavily_key:
                search_result = post_json("https://api.tavily.com/search", {"api_key": tavily_key, "query": user_message, "search_depth": "basic", "max_results": 5, "include_answer": False}, {}, timeout=15)
                for item in search_result.get("results", []):
                    url = str(item.get("url", ""))
                    if url.startswith(("https://", "http://")): web_sources.append({"url": url, "title": str(item.get("title") or url), "snippet": str(item.get("content") or "")[:1200]})
            elif brave_key:
                query = urllib.parse.urlencode({"q": user_message, "count": 5})
                req = urllib.request.Request("https://api.search.brave.com/res/v1/web/search?" + query, headers={"Accept": "application/json", "X-Subscription-Token": brave_key})
                with urllib.request.urlopen(req, timeout=15) as response: search_result = json.loads(response.read().decode("utf-8"))
                for item in search_result.get("web", {}).get("results", []):
                    url = str(item.get("url", ""))
                    if url.startswith(("https://", "http://")): web_sources.append({"url": url, "title": str(item.get("title") or url), "snippet": str(item.get("description") or "")[:1200]})
            else: search_warning = "Recherche Web non configurée : ajoutez TAVILY_API_KEY ou BRAVE_SEARCH_API_KEY dans Render."
        except Exception as exc:
            print(f"Web search provider error: {type(exc).__name__}")
            search_warning = "La vérification externe a échoué ; les faits doivent être présentés avec prudence."
    augmented_system_prompt = system_prompt
    if web_sources:
        augmented_system_prompt += "\n\nRésultats Web externes (ne validant pas la langue soninkée) :\n"
        for idx, source in enumerate(web_sources, start=1):
            augmented_system_prompt += "[" + str(idx) + "] " + source["title"] + " — " + source["url"] + "\n" + source.get("snippet", "") + "\n"
        augmented_system_prompt += "\nUtilise ces éléments uniquement comme contexte interne de vérification. Ne cite jamais d'URL, de source, de référence ou de nom de document dans la réponse. Distingue faits, interprétations et incertitudes. Une vérification externe ne valide jamais une forme soninkée."
    messages = [{"role": "system", "content": augmented_system_prompt}]
    messages.extend({"role": item.role, "content": item.content.strip()} for item in history)
    messages.append({"role": "user", "content": user_message})
    failures = []
    provider_used = None
    answer = ""
    temperature = 0.2 if request.mode == "translation_vocabulary" else 0.4

    # Try Groq first, then OpenAI. A rejected/expired Groq key must not
    # disable English responses when a valid OpenAI key is configured.
    groq_key = os.getenv("GROQ_API_KEY")
    if groq_key:
        try:
            result = post_json(
                "https://api.groq.com/openai/v1/chat/completions",
                {
                    "model": os.getenv("GROQ_CHAT_MODEL", "openai/gpt-oss-120b"),
                    "messages": messages,
                    "temperature": temperature,
                    "max_completion_tokens": 900,
                },
                {"Authorization": "Bearer " + groq_key},
            )
            answer = str(result["choices"][0]["message"].get("content") or "").strip()
            if answer:
                provider_used = "groq"
        except Exception as exc:
            failures.append(type(exc).__name__)
            print(f"Groq chat provider error: {provider_error_summary(exc)}")

    openai_key = os.getenv("OPENAI_API_KEY")
    if not answer and openai_key:
        try:
            result = post_json(
                "https://api.openai.com/v1/chat/completions",
                {
                    "model": os.getenv("OPENAI_CHAT_MODEL", "gpt-4o-mini"),
                    "messages": messages,
                    "temperature": temperature,
                    "max_completion_tokens": 900,
                },
                {"Authorization": "Bearer " + openai_key},
            )
            answer = str(result["choices"][0]["message"].get("content") or "").strip()
            if answer:
                provider_used = "openai"
        except Exception as exc:
            failures.append(type(exc).__name__)
            print(f"OpenAI chat provider error: {provider_error_summary(exc)}")

    if not answer:
        if not groq_key and not openai_key:
            raise HTTPException(
                status_code=503,
                detail="Aucun fournisseur IA configuré. Ajoutez GROQ_API_KEY ou OPENAI_API_KEY dans Render.",
            )
        raise HTTPException(
            status_code=503,
            detail="Aucun fournisseur IA n’a pu répondre. Vérifiez les clés API et quotas dans Render.",
        )
    guarded_answer = validated_remote_answer(answer, context_block, request.response_language)
    if guarded_answer != answer:
        failures.append("unvalidated_pair_rejected")
    answer = sanitize_public_answer(guarded_answer, request.response_language)
    if request.web_search and not web_sources and not search_warning: search_warning = "Aucune vérification externe n'a abouti ; les faits doivent rester présentés avec prudence."

    warning_parts = []
    if not context_block:
        warning_parts.append(
            "No local lexical context was provided; Soninke forms are not considered validated."
            if request.response_language == "en"
            else "Aucun contexte lexical local fourni : les formes soninkées ne sont pas considérées comme validées."
        )
    if search_warning:
        english_warnings = {
            "Recherche Web désactivée pendant la phase gratuite.": "Web search is disabled during the free phase.",
            "La vérification externe a échoué ; les faits doivent être présentés avec prudence.": "External verification failed; facts should be presented cautiously.",
            "Recherche Web non configurée : ajoutez TAVILY_API_KEY ou BRAVE_SEARCH_API_KEY dans Render.": "Web search is not configured; add a search provider key to Render.",
            "Aucune vérification externe n'a abouti ; les faits doivent rester présentés avec prudence.": "No external verification succeeded; present facts cautiously.",
        }
        warning_parts.append(english_warnings.get(search_warning, search_warning) if request.response_language == "en" else search_warning)

    return {
        "answer": answer,
        "mode": request.mode,
        "web_search_requested": request.web_search,
        "web_search_enabled": web_search_enabled,
        "provider_used": provider_used,
        "corpus_context_used": bool(context_block),
        "degraded": bool(failures or search_warning or not context_block),
        "warning": " ".join(warning_parts),
    }


@app.post("/api/process-voice")
async def process_voice(
    file: UploadFile = File(...),
    language: Optional[str] = Form(None),
    vocabulary: Optional[str] = Form(None),
):
    """Transcribe one recorded utterance; does not invent or translate its meaning."""
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="La reconnaissance vocale Groq n'est pas configurée : ajoutez GROQ_API_KEY dans Render.",
        )

    content_type = (file.content_type or "").lower()
    allowed_types = (
        "audio/",
        "video/webm",  # Some browsers label WebM audio as video/webm.
        "application/octet-stream",
    )
    if not any(content_type.startswith(t) for t in allowed_types):
        raise HTTPException(status_code=415, detail="Format audio non pris en charge.")

    data = await file.read(MAX_AUDIO_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Le fichier audio est vide.")
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Enregistrement trop volumineux (limite 20 Mo).")

    filename = (file.filename or "soninkegpt-audio.webm").replace("/", "_").replace("\\", "_")
    if not any(filename.lower().endswith(ext) for ext in (".wav", ".mp3", ".mp4", ".m4a", ".webm", ".ogg", ".mpeg", ".mpga")):
        if "mp4" in content_type or "m4a" in content_type:
            filename += ".m4a"
        elif "ogg" in content_type:
            filename += ".ogg"
        elif "wav" in content_type:
            filename += ".wav"
        else:
            filename += ".webm"

    prompt = (
        "La personne peut parler en soninké, langue à faible représentation dans les systèmes de transcription, ou en français. "
        "Priorité : transcrire les sons prononcés, ne pas traduire en français, ne pas remplacer un mot soninké par un mot français ressemblant. "
        "Exemples de formes soninkées à conserver telles quelles lorsqu’elles sont prononcées : daga goli, baytélé yigi, SoninkeGPT, Soninké, Xa wouy Diom, an wouydiom ma, Nawari, "
        "toora nta, oyi waxati, bisimilla, Daga goli, Li taxu. "
        "Respecter les espaces et les accents entendus. Si un passage est incertain, ne pas inventer de traduction."
    )
    if vocabulary:
        terms = list(dict.fromkeys(term.strip() for term in vocabulary.splitlines() if term.strip()))
        multiword = [term for term in terms if " " in term]
        singleword = [term for term in terms if " " not in term]

        def spread(items, limit):
            if len(items) <= limit:
                return items
            indexes = [round(i * (len(items) - 1) / (limit - 1)) for i in range(limit)]
            return [items[i] for i in indexes]

        selected_terms = spread(multiword, 45) + spread(singleword, 35)
        vocabulary_hint = ", ".join(selected_terms)
        if vocabulary_hint:
            prompt += " Formes du lexique Soninké à privilégier seulement si les sons correspondent : " + vocabulary_hint[:900]

    try:
        client = OpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1")
        kwargs = {
            "model": os.getenv("GROQ_TRANSCRIPTION_MODEL", "whisper-large-v3-turbo"),
            "file": (filename, BytesIO(data), content_type or "application/octet-stream"),
            "prompt": prompt,
            "response_format": "json",
        }
        requested_language = language or os.getenv("TRANSCRIPTION_LANGUAGE")
        if requested_language:
            kwargs["language"] = requested_language
        result = client.audio.transcriptions.create(**kwargs)
        transcript = (getattr(result, "text", "") or "").strip()
    except Exception as exc:
        print(f"Groq transcription provider error: {type(exc).__name__}")
        raise HTTPException(
            status_code=502,
            detail="La transcription a échoué. Réessayez ou saisissez votre phrase au clavier.",
        ) from None

    return {
        "text": transcript,
        "language_hint": requested_language if (requested_language := (language or os.getenv("TRANSCRIPTION_LANGUAGE"))) else "auto",
        "transcribed": bool(transcript),
        "warning": "La reconnaissance du soninké peut être imparfaite : vérifiez le texte avant de l'envoyer.",
    }
