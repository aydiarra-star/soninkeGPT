#!/usr/bin/env python3
"""Optional translation providers for French senses the glossary does not cover.

The glossary stays authoritative: a provider is only consulted for a sense the
curated glossary (and its inflection fallback) cannot translate. A provider
result is *always* a machine proposal:

* it never writes ``human_verified``;
* it is cached permanently in ``data/translation/provider-cache.json`` so that
  the generated drafts stay byte-identical in CI, where no network is used;
* it carries the provider name and an explicit ``provider_unreviewed`` reason.

A provider is disabled unless ``SONINKEGPT_MT_PROVIDER`` names one **and** the
matching credentials are present. Nothing is ever invented when no provider is
configured: the row simply stays explicitly untranslated.
"""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from urllib.parse import urlparse
from pathlib import Path

CACHE = Path("data/translation/provider-cache.json")

# Provider identifier -> (endpoint env var, credential env var, request shape).
PROVIDERS = {
    "libretranslate": {
        "endpoint_env": "SONINKEGPT_MT_ENDPOINT",
        "default_endpoint": "http://127.0.0.1:5000/translate",
        "credential_env": "SONINKEGPT_MT_API_KEY",
        "cost": (
            "auto-hébergement gratuit et sans quota ; instance publique payante "
            "à partir de ~29 $/mois, limite ~2000 caractères par appel"
        ),
        "privacy": (
            "auto-hébergé : le texte ne quitte pas la machine ; instance publique : "
            "IP et clé conservées 2 jours pour l'anti-abus"
        ),
    },
    "deepl": {
        "endpoint_env": "SONINKEGPT_MT_ENDPOINT",
        "default_endpoint": "https://api-free.deepl.com/v2/translate",
        "credential_env": "SONINKEGPT_MT_API_KEY",
        "cost": "Developer gratuit (1 M caractères, une fois) ; Growth ~23,80 €/mois",
        "privacy": (
            "Developer gratuit : le texte peut servir à entraîner les modèles ; "
            "Growth : suppression immédiate. Clés gratuites terminées par :fx"
        ),
    },
}


class ProviderUnavailable(RuntimeError):
    """Raised when a provider is requested without its credentials."""


class ProviderError(RuntimeError):
    """Raised when a configured provider cannot answer."""


def _normalise_mode(value: str) -> str:
    return value.strip().casefold()


class Provider:
    """A machine-translation backend: French text in, English proposal out."""

    def __init__(self, name: str, endpoint: str, api_key: str, timeout: float = 20.0,
                 transport=None):
        if name not in PROVIDERS:
            raise ProviderUnavailable(f"fournisseur inconnu: {name}")
        if not api_key:
            parsed = urlparse(endpoint)
            local_hosts = {"127.0.0.1", "::1", "localhost"}
            if name != "libretranslate" or parsed.scheme != "http" or parsed.hostname not in local_hosts:
                raise ProviderUnavailable(f"clé absente pour le fournisseur {name}")
        self.name = name
        self.endpoint = endpoint
        self.api_key = api_key
        self.timeout = timeout
        self._transport = transport or self._http_transport

    # -- transport ---------------------------------------------------------
    def _http_transport(self, payload: bytes, headers: dict) -> dict:
        merged = {
            "Content-Type": "application/json",
            "User-Agent": "SoninkeGPT-lexicon-pivot/1",
            **headers,
        }
        request = urllib.request.Request(self.endpoint, data=payload,
                                         headers=merged, method="POST")
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                return json.loads(response.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, ValueError) as error:
            raise ProviderError(f"{self.name}: {error}") from error

    # -- api ---------------------------------------------------------------
    def request_body(self, french: str) -> tuple[bytes, dict]:
        """Provider-specific body and headers; credentials never in the URL."""
        if self.name == "deepl":
            return (
                json.dumps({"text": [french], "source_lang": "FR",
                            "target_lang": "EN"}).encode("utf-8"),
                {"Authorization": f"DeepL-Auth-Key {self.api_key}"},
            )
        payload = {"q": french, "source": "fr", "target": "en", "format": "text"}
        # A key is optional only for an explicitly local self-hosted instance.
        # This keeps unauthenticated public endpoints from being accepted.
        if self.api_key:
            payload["api_key"] = self.api_key
        return json.dumps(payload).encode("utf-8"), {}

    def translate(self, french: str, pos: str | None = None) -> str:
        """Return an English proposal, or raise :class:`ProviderError`."""
        payload, headers = self.request_body(french)
        data = self._transport(payload, headers)
        english = _extract_english(self.name, data)
        if not english:
            raise ProviderError(f"{self.name}: réponse vide pour {french!r}")
        return english


def _extract_english(name: str, data: dict) -> str:
    if not isinstance(data, dict):
        return ""
    if name == "deepl":
        translations = data.get("translations") or []
        if translations and isinstance(translations[0], dict):
            return str(translations[0].get("text") or "").strip()
        return ""
    translated = data.get("translatedText") or data.get("translation")
    if isinstance(translated, list):
        translated = translated[0] if translated else ""
    return str(translated or "").strip()


def provider_from_env(environ=None) -> Provider | None:
    """Build the configured provider, or ``None`` when translation is off.

    Returns ``None`` (never a half-configured provider) when the provider is not
    named, and raises :class:`ProviderUnavailable` when it is named but its key
    is missing: a silent fallback would hide a broken configuration.
    """
    environ = os.environ if environ is None else environ
    name = _normalise_mode(environ.get("SONINKEGPT_MT_PROVIDER", ""))
    if not name:
        return None
    spec = PROVIDERS.get(name)
    if spec is None:
        raise ProviderUnavailable(f"fournisseur inconnu: {name}")
    api_key = environ.get(spec["credential_env"], "").strip()
    endpoint = environ.get(spec["endpoint_env"], "").strip()
    if not endpoint:
        # DeepL free keys (ending in :fx) only work against the free host.
        endpoint = spec["default_endpoint"]
        if name == "deepl" and not api_key.endswith(":fx"):
            endpoint = "https://api.deepl.com/v2/translate"
    if not api_key:
        parsed = urlparse(endpoint)
        local_hosts = {"127.0.0.1", "::1", "localhost"}
        if name != "libretranslate" or parsed.scheme != "http" or parsed.hostname not in local_hosts:
            raise ProviderUnavailable(
                f"clé absente pour {name}; seule une instance LibreTranslate locale "
                "explicitement configurée peut fonctionner sans clé"
            )
    return Provider(name, endpoint, api_key,
                    timeout=float(environ.get("SONINKEGPT_MT_TIMEOUT", "20")))


class TranslationCache:
    """Permanent store of machine proposals, independent of the network."""

    def __init__(self, path: Path = CACHE, provider: Provider | None = None):
        self.path = path
        self.provider = provider
        self.entries: dict[str, dict] = {}
        if path.exists():
            document = json.loads(path.read_text(encoding="utf-8"))
            entries = document.get("entries")
            if isinstance(entries, dict):
                self.entries = {key: dict(value) for key, value in entries.items()}

    @staticmethod
    def key(record_id: str, french: str) -> str:
        import hashlib

        return hashlib.sha1(f"{record_id}\x00{french}".encode("utf-8")).hexdigest()

    def get(self, record_id: str, french: str) -> dict | None:
        return self.entries.get(self.key(record_id, french))

    def propose(self, record_id: str, french: str, pos: str | None) -> dict | None:
        """Cached proposal, else a fresh provider call that is stored for good."""
        cached = self.get(record_id, french)
        if cached:
            return cached
        if self.provider is None:
            return None
        english = self.provider.translate(french, pos)
        entry = {
            "french": french,
            "english": english,
            "pos": pos or "",
            "provider": self.provider.name,
            "kind": "provider_call",
        }
        self.entries[self.key(record_id, french)] = entry
        return entry

    def render(self) -> str:
        document = {
            "schema_version": 1,
            "policy": (
                "Propositions machines. Jamais human_verified. Le cache rend la "
                "régénération déterministe et utilisable en CI sans réseau."
            ),
            "entries": dict(sorted(self.entries.items())),
        }
        return json.dumps(document, ensure_ascii=False, indent=2) + "\n"

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text(self.render(), encoding="utf-8")
