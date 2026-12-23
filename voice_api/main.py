"""SoninkeGPT voice and conversational API.

Voice transcription is handled server-side. Conversational answers accept explicit
corpus context from the caller; the API does not pretend to search the frontend's
local files, and Soninke forms must retain their supplied validation status.
"""
from __future__ import annotations

import os
import csv
import re
import unicodedata
from pathlib import Path
import httpx
import json
import urllib.parse
import urllib.request
import urllib.error
from io import BytesIO
from typing import Literal, Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from pydantic import BaseModel, Field

APP_NAME = "SoninkeGPT Voice API"
MAX_AUDIO_BYTES = int(os.getenv("MAX_AUDIO_BYTES", str(20 * 1024 * 1024)))
MAX_CHAT_MESSAGE_CHARS = int(os.getenv("MAX_CHAT_MESSAGE_CHARS", "4000"))
MAX_CHAT_HISTORY_MESSAGES = int(os.getenv("MAX_CHAT_HISTORY_MESSAGES", "20"))
MAX_CORPUS_CONTEXT_CHARS = int(os.getenv("MAX_CORPUS_CONTEXT_CHARS", "12000"))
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
    web_search: bool = False


@app.get("/")
def health():
    return {
        "service": APP_NAME,
        "status": "ok",
        "transcription_configured": bool(os.getenv("GROQ_API_KEY") or os.getenv("SONINKE_STT_URL")),
        "soninke_transcription_configured": bool(os.getenv("SONINKE_STT_URL")),
        "french_english_transcription_configured": bool(os.getenv("GROQ_API_KEY")),
        "chat_configured": bool(os.getenv("GROQ_API_KEY")),
        "provider": "SIL pour le soninké ; Groq pour le français et l’anglais",
        "note": "Le STT soninké nécessite SONINKE_STT_URL ; Groq assure le chat et la transcription française/anglaise.",
    }


@app.get("/health")
def health_check():
    return {"status": "ok"}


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
            "Si une phrase exacte n'existe pas et qu'aucune règle grammaticale attestée ne permet de la "
            "composer, donne les mots attestés séparément, nomme les éléments manquants et dis clairement "
            "que la phrase complète n'est pas confirmée. Ne présente jamais une phrase composée comme "
            "attestée. Utilise les statuts de validation uniquement pour évaluer la fiabilité. "
            "Ne cite jamais de source, de référence, d'URL, de nom de document ou de provenance. "
            "Réponds en français pour l'explication et demande une validation humaine si nécessaire."
        )
    elif request.mode == "culture_history":
        mode_instructions = (
            "Tu es l'assistant Culture et Histoire de SoninkeGPT. Sépare clairement les informations "
            "établies, les traditions orales et les hypothèses incertaines. N'invente pas de faits. "
            "Ne cite jamais de source, de référence, d'URL, de nom de document ou de provenance."
        )
    else:
        mode_instructions = (
            "Tu es l'assistant général de SoninkeGPT. Réponds clairement en français, sauf demande contraire. "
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
            "précision utile (phrase complète, sens visé ou variante régionale)."
        )

    context_block = request.corpus_context.strip()
    system_prompt = mode_instructions
    if request.response_language == "en":
        system_prompt += (
            "\n\nRESPONSE LANGUAGE: Answer in clear, natural English. Keep every Soninke form, "
            "diacritic, spelling, regional variant, and attestation status exactly as supplied by the corpus. "
            "Translate French glosses into English only as explanatory equivalents; never rewrite or replace "
            "the original French corpus data. Preserve uncertainty and distinguish validated translations "
            "from pronunciation-only validation. Do not invent Soninke forms, meanings, examples, or grammar."
        )
    else:
        system_prompt += "\n\nLANGUE DE RÉPONSE : réponds en français."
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
    groq_key = os.getenv("GROQ_API_KEY")
    if groq_key:
        try:
            result = post_json(
                "https://api.groq.com/openai/v1/chat/completions",
                {
                    "model": os.getenv("GROQ_CHAT_MODEL", "openai/gpt-oss-120b"),
                    "messages": messages,
                    "temperature": 0.2 if request.mode == "translation_vocabulary" else 0.4,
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
    if not answer:
        if not groq_key: raise HTTPException(status_code=503, detail="Aucune clé Groq configurée. Ajoutez GROQ_API_KEY dans Render.")
        raise HTTPException(status_code=503, detail="Aucun fournisseur n’a pu répondre. Vérifiez les clés API et quotas dans Render.")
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


# ── Pipeline vocal strict : SIL pour le soninké, Groq Whisper pour FR/EN ──
VOICE_SYSTEM_PROMPT = """Tu es SoninkeGPT, assistant spécialisé dans la langue soninké.
RÈGLES NON NÉGOCIABLES :
- Le corpus validé transmis dans ce tour est la seule preuve autorisant à qualifier une forme de soninkée attestée.
- N'invente jamais de mot, traduction, variante, phrase, conjugaison, règle, prononciation ou provenance.
- N'emprunte et ne mélange jamais de lexique bambara, peul/pulaar, wolof, mandingue ou d'une autre langue.
- Une ressemblance phonétique ou une sortie STT n'est jamais une preuve lexicale.
- Respecte les graphies du corpus. Distingue une entrée validée d'une forme incertaine.
- Si le corpus ne permet pas de confirmer le sens demandé, dis explicitement que tu ne peux pas le confirmer.
- N'assemble jamais des mots isolés en phrase prétendument correcte sans attestation grammaticale.
- Un audio prouve seulement qu'un enregistrement existe ; il ne prouve pas à lui seul la traduction ou la grammaticalité.
- Réponds en français pour les explications, sauf demande explicite contraire.
"""

VALIDATED_LEXICON_STATUSES = {
    "valide_par_referent_linguistique",
    "valide_par_referent",
    "validation_referent_utilisateur",
}


def _local_lexicon_path() -> Path:
    configured = os.getenv("SONINKE_LEXICON_PATH", "").strip()
    if configured:
        return Path(configured).expanduser()
    return Path(__file__).resolve().parents[1] / "data" / "source" / "lexique-soninke-fr-base.csv"


def _normalise_lexical_text(value: str) -> str:
    value = unicodedata.normalize("NFC", str(value or "")).casefold().strip()
    return " ".join(value.split())


def _voice_search_local(query: str) -> list[dict]:
    """Return exact matches from rows with explicit, uncontested human validation."""
    path = _local_lexicon_path()
    if not path.is_file():
        raise HTTPException(status_code=503, detail="Le lexique local est introuvable sur le serveur ; aucune recherche externe de secours n'est utilisée.")
    query_norm = _normalise_lexical_text(query)
    if not query_norm:
        return []
    matches: list[dict] = []
    try:
        with path.open("r", encoding="utf-8-sig", newline="") as stream:
            reader = csv.DictReader(stream, delimiter=";")
            required = {"soninke", "francais", "source", "statut", "variantes"}
            if not reader.fieldnames or not required.issubset(set(reader.fieldnames)):
                raise HTTPException(status_code=503, detail="Le format du lexique local n'est pas reconnu.")
            for row in reader:
                raw_status = _normalise_lexical_text(row.get("statut", ""))
                statuses = {part.strip() for part in raw_status.split(";") if part.strip()}
                if not statuses or not (statuses & VALIDATED_LEXICON_STATUSES):
                    continue
                if statuses - VALIDATED_LEXICON_STATUSES - {"fourni_par_referent"}:
                    continue
                word = str(row.get("soninke") or "").strip()
                gloss = str(row.get("francais") or "").strip()
                if not word or not gloss:
                    continue
                variants = [
                    part.strip() for part in re.split(r"[,;|]", str(row.get("variantes") or ""))
                    if part.strip()
                ]
                accepted_forms = {_normalise_lexical_text(item) for item in [word, *variants]}
                if query_norm not in accepted_forms and query_norm != _normalise_lexical_text(gloss):
                    continue
                matches.append({
                    "word": word,
                    "gloss": gloss,
                    "source": str(row.get("source") or "").strip(),
                    "attestation_status": ";".join(sorted(statuses)),
                    "audio_url": None,
                })
                if len(matches) >= 12:
                    break
    except UnicodeDecodeError:
        raise HTTPException(status_code=503, detail="Le lexique local ne peut pas être décodé en UTF-8.") from None
    except OSError:
        raise HTTPException(status_code=503, detail="Impossible de lire le lexique local.") from None
    return matches


async def _voice_sil_transcribe(data: bytes, filename: str, content_type: str) -> str:
    endpoint = os.getenv("SONINKE_STT_URL", "").strip()
    if not endpoint:
        raise HTTPException(status_code=503, detail="Le moteur STT soninké n'est pas configuré sur Render.")
    parsed = urllib.parse.urlsplit(endpoint)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise HTTPException(status_code=503, detail="SONINKE_STT_URL doit être une URL HTTPS valide.")
    host = parsed.hostname.casefold()
    if host in {"localhost", "localhost.localdomain"} or host.endswith(".localhost") or host.endswith(".local"):
        raise HTTPException(status_code=503, detail="SONINKE_STT_URL ne peut pas cibler une adresse locale.")
    try:
        import ipaddress
        ip = ipaddress.ip_address(host)
        if not ip.is_global:
            raise HTTPException(status_code=503, detail="SONINKE_STT_URL ne peut pas cibler une adresse IP privée.")
    except ValueError:
        pass
    headers = {}
    token = os.getenv("SONINKE_STT_TOKEN", "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(120.0, connect=15.0), follow_redirects=False) as client:
            response = await client.post(
                endpoint, headers=headers,
                files={"file": (filename, data, content_type or "application/octet-stream")}
            )
        response.raise_for_status()
        payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        print(f"Soninke STT provider error: {type(exc).__name__}")
        raise HTTPException(status_code=502, detail="Le moteur de transcription soninké est indisponible.") from None
    transcript = str(payload.get("text") or payload.get("transcription") or "").strip()
    if not transcript:
        raise HTTPException(status_code=422, detail="Le moteur soninké n'a retourné aucune transcription.")
    return transcript


def _voice_groq_transcribe(data: bytes, filename: str, content_type: str, language: str) -> str:
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(status_code=503, detail="GROQ_API_KEY n'est pas configurée.")
    try:
        client = OpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1")
        result = client.audio.transcriptions.create(
            model=os.getenv("GROQ_TRANSCRIPTION_MODEL", "whisper-large-v3-turbo"),
            file=(filename, BytesIO(data), content_type or "application/octet-stream"),
            language=language, temperature=0, response_format="json"
        )
        transcript = str(getattr(result, "text", "") or "").strip()
    except Exception as exc:
        print(f"Groq transcription provider error: {type(exc).__name__}")
        raise HTTPException(status_code=502, detail="La transcription française/anglaise a échoué.") from None
    if not transcript:
        raise HTTPException(status_code=422, detail="Aucune transcription exploitable.")
    return transcript


@app.post("/api/voice")
async def voice(file: UploadFile = File(...), language: Literal["snk", "fr", "en"] = Form("snk")):
    """MediaRecorder -> language-specific STT -> exact validated local lexicon."""
    content_type = (file.content_type or "").lower()
    if not (content_type.startswith("audio/") or content_type in ("video/webm", "application/octet-stream")):
        raise HTTPException(status_code=415, detail="Format audio non pris en charge.")
    data = await file.read(MAX_AUDIO_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Le fichier audio est vide.")
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Enregistrement trop volumineux (limite 20 Mo).")
    filename = (file.filename or "soninkegpt-audio.webm").replace("/", "_").replace(chr(92), "_")
    if not filename.lower().endswith((".wav", ".mp3", ".mp4", ".m4a", ".webm", ".ogg", ".mpeg", ".mpga")):
        filename += ".webm"

    transcript = (
        await _voice_sil_transcribe(data, filename, content_type)
        if language == "snk"
        else _voice_groq_transcribe(data, filename, content_type, language)
    )
    matches = _voice_search_local(transcript)
    if not matches:
        return {
            "transcript": transcript,
            "answer": "Je ne dispose pas d'une attestation suffisante dans le corpus soninké pour confirmer cette forme ou son sens.",
            "matches": [], "audio_url": None, "corpus_verified": False, "language": language,
        }

    context = "\n".join(
        f"Forme attestée : {item['word']}\nGlose enregistrée : {item['gloss']}\n"
        f"Statut lexical : {item['attestation_status']}\nSource : {item['source'] or 'non renseignée'}"
        for item in matches
    )
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(status_code=503, detail="GROQ_API_KEY n'est pas configurée.")
    messages = [
        {"role": "system", "content": VOICE_SYSTEM_PROMPT + "\n\nENTRÉES VALIDÉES DU CORPUS :\n" + context},
        {"role": "user", "content": "Transcription reconnue : " + transcript +
         "\nExplique uniquement ce que ces attestations permettent réellement de confirmer."},
    ]
    try:
        result = OpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1").chat.completions.create(
            model=os.getenv("GROQ_CHAT_MODEL", "openai/gpt-oss-120b"),
            messages=messages, temperature=0, max_completion_tokens=700,
        )
        answer = str(result.choices[0].message.content or "").strip()
    except Exception as exc:
        print(f"Groq voice answer error: {type(exc).__name__}")
        raise HTTPException(status_code=502, detail="La génération de la réponse a échoué.") from None
    if not answer:
        raise HTTPException(status_code=502, detail="La génération n'a retourné aucune réponse.")
    return {
        "transcript": transcript, "answer": answer, "matches": matches,
        "audio_url": None, "corpus_verified": True, "language": language,
        "stt_model": "sil-ai/wav2vec2-bloom-speech-snk" if language == "snk"
        else os.getenv("GROQ_TRANSCRIPTION_MODEL", "whisper-large-v3-turbo"),
    }
