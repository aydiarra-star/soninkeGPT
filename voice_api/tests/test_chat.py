import json
import os
import unittest
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from main import app
from grammar_memory import UniqueKeyLoader, retrieve_grammar_context
import yaml


class GrammarMemoryTests(unittest.TestCase):
    def test_retrieves_attested_verb_and_past_rule(self):
        context = retrieve_grammar_context("Explique la conjugaison du verbe manger au passé")
        self.assertIn("TEMPS past", context)
        self.assertIn("manger", context)
        self.assertIn("yige", context)
        self.assertNotIn("source", context.lower())

    def test_retrieves_pronoun_forms_from_explicit_grammar_question(self):
        context = retrieve_grammar_context("Quel pronom soninké correspond à je ?")
        self.assertIn("PRONOMS", context)
        self.assertIn("nke", context)
        self.assertIn("n", context)

    def test_ignores_queries_without_grammar_intent(self):
        self.assertEqual(retrieve_grammar_context("Bonjour"), "")

    def test_yaml_loader_rejects_duplicate_mapping_keys(self):
        with self.assertRaises(yaml.YAMLError):
            yaml.load("a: 1\na: 2\n", Loader=UniqueKeyLoader)


class ChatEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    @staticmethod
    def groq_response(content="Réponse prudente."):
        response = MagicMock()
        response.__enter__.return_value.read.return_value = json.dumps({
            "choices": [{"message": {"content": content}}]
        }).encode("utf-8")
        return response

    def test_chat_returns_503_without_groq_key_even_if_openai_key_exists(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "must-not-be-used"}, clear=True):
            response = self.client.post("/api/chat", json={"message": "Bonjour"})
        self.assertEqual(response.status_code, 503)

    def test_chat_uses_groq_and_passes_corpus_context(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response()
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Que signifie ce mot ?",
                    "mode": "translation_vocabulary",
                    "corpus_context": "forme=borokaaxu; statut=validé par le référent",
                    "sources": [{"title": "Corpus local", "id": "entry-1"}],
                },
            )
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["answer"], "Réponse prudente.")
        self.assertEqual(payload["provider_used"], "groq")
        self.assertTrue(payload["corpus_context_used"])
        self.assertEqual(payload["sources"][0]["id"], "entry-1")
        request = urlopen.call_args.args[0]
        self.assertEqual(request.full_url, "https://api.groq.com/openai/v1/chat/completions")
        self.assertEqual(request.get_header("Authorization"), "Bearer test-groq-key")
        body = json.loads(request.data.decode("utf-8"))
        self.assertEqual(body["model"], "openai/gpt-oss-120b")
        self.assertEqual(body["max_completion_tokens"], 900)
        self.assertNotIn("max_tokens", body)
        self.assertIn("statut=validé par le référent", body["messages"][0]["content"])
        self.assertIn("Ne fabrique jamais une forme soninkée", body["messages"][0]["content"])

    def test_general_mode_uses_corpus_context_for_short_lexical_queries(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response()
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Nawari",
                    "mode": "general",
                    "corpus_context": "LEXIQUE | Soninké: Nawari | Français: Merci | Statut: validé",
                },
            )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["corpus_context_used"])
        body = json.loads(urlopen.call_args.args[0].data.decode("utf-8"))
        system_prompt = body["messages"][0]["content"]
        self.assertIn("y compris une demande très courte ou un seul mot", system_prompt)
        self.assertIn("Nawari", system_prompt)
        self.assertIn("Statut: validé", system_prompt)
        self.assertIn("N'invente pas", system_prompt)

    def test_general_grammar_question_receives_attested_grammar_context(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response()
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Explique la conjugaison du verbe manger au passé",
                    "mode": "general",
                    "corpus_context": "EXEMPLE TEST FIXTURE | forme: exemple-lexical | statut: test",
                },
            )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["grammar_context_used"])
        body = json.loads(urlopen.call_args.args[0].data.decode("utf-8"))
        self.assertIn("MÉMOIRE GRAMMATICALE ATTESTÉE", body["messages"][0]["content"])
        self.assertIn("TEMPS past", body["messages"][0]["content"])
        self.assertIn("yigeyer", body["messages"][0]["content"])
        self.assertIn("EXEMPLE TEST FIXTURE", body["messages"][0]["content"])

    def test_chat_does_not_fall_back_to_openai_when_groq_fails(self):
        with patch.dict(
            os.environ,
            {"GROQ_API_KEY": "test-groq-key", "OPENAI_API_KEY": "must-not-be-used"},
            clear=True,
        ), patch("main.urllib.request.urlopen", side_effect=RuntimeError("Groq unavailable")) as urlopen:
            response = self.client.post("/api/chat", json={"message": "Bonjour"})
        self.assertEqual(response.status_code, 503)
        self.assertEqual(urlopen.call_count, 1)

    def test_web_search_stays_disabled_during_free_phase_even_with_tavily_key(self):
        with patch.dict(
            os.environ,
            {"GROQ_API_KEY": "test-groq-key", "TAVILY_API_KEY": "must-not-be-used"},
            clear=True,
        ), patch("main.urllib.request.urlopen", return_value=self.groq_response()) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={"message": "Histoire du Soninké", "mode": "culture_history", "web_search": True},
            )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["web_search_enabled"])
        self.assertIn("désactivée", response.json()["warning"])
        self.assertEqual(urlopen.call_count, 1)
        self.assertIn("api.groq.com", urlopen.call_args.args[0].full_url)

    def test_chat_without_context_warns_about_unverified_forms(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen",
            return_value=self.groq_response("Je ne peux pas confirmer la forme."),
        ):
            response = self.client.post("/api/chat", json={"message": "Traduis-moi ceci"})
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["corpus_context_used"])
        self.assertIsNotNone(response.json()["warning"])

    def test_chat_rejects_unknown_mode_and_oversized_message(self):
        bad_mode = self.client.post("/api/chat", json={"message": "Test", "mode": "magic"})
        long_message = self.client.post("/api/chat", json={"message": "x" * 4001})
        self.assertEqual(bad_mode.status_code, 422)
        self.assertEqual(long_message.status_code, 422)


class VoiceEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_transcription_requires_groq_key_not_openai_key(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "must-not-be-used"}, clear=True):
            response = self.client.post(
                "/api/process-voice",
                files={"file": ("sample.wav", b"audio-data", "audio/wav")},
            )
        self.assertEqual(response.status_code, 503)

    def test_transcription_uses_groq_whisper_model(self):
        mock_client = MagicMock()
        mock_client.audio.transcriptions.create.return_value.text = "Nawari"
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.OpenAI", return_value=mock_client
        ) as openai_client:
            response = self.client.post(
                "/api/process-voice",
                files={"file": ("sample.wav", b"audio-data", "audio/wav")},
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["text"], "Nawari")
        openai_client.assert_called_once_with(
            api_key="test-groq-key", base_url="https://api.groq.com/openai/v1"
        )
        self.assertEqual(
            mock_client.audio.transcriptions.create.call_args.kwargs["model"],
            "whisper-large-v3-turbo",
        )


if __name__ == "__main__":
    unittest.main()
