import asyncio
import json
import os
import unittest
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient

from main import app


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


class StrictVoicePipelineTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.audio = {"file": ("sample.webm", b"fake-audio", "audio/webm")}

    def test_soninke_uses_sil_and_does_not_call_whisper_or_groq_without_attestation(self):
        with patch("main._voice_sil_transcribe", new_callable=AsyncMock, return_value="Nawari") as sil, \
             patch("main._voice_search_local", return_value=[]) as search, \
             patch("main._voice_groq_transcribe") as whisper, \
             patch("main.OpenAI") as groq:
            response = self.client.post("/api/voice", files=self.audio, data={"language": "snk"})
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["transcript"], "Nawari")
        self.assertFalse(payload["corpus_verified"])
        self.assertEqual(payload["matches"], [])
        self.assertIn("attestation suffisante", payload["answer"])
        sil.assert_awaited_once()
        search.assert_called_once_with("Nawari")
        whisper.assert_not_called()
        groq.assert_not_called()

    def test_french_uses_whisper_and_only_validated_local_rows_reach_groq(self):
        rows = [
            {"word": "Nawari", "gloss": "Merci", "source": "validation référent",
             "audio_url": None, "attestation_status": "valide_par_referent_linguistique"},
        ]
        completion = MagicMock()
        completion.choices = [MagicMock(message=MagicMock(content="Le corpus atteste « Nawari »."))]
        groq_client = MagicMock()
        groq_client.chat.completions.create.return_value = completion
        with patch("main._voice_groq_transcribe", return_value="Thank you") as whisper, \
             patch("main._voice_search_local", return_value=rows), \
             patch("main._voice_sil_transcribe", new_callable=AsyncMock) as sil, \
             patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}, clear=True), \
             patch("main.OpenAI", return_value=groq_client):
            response = self.client.post("/api/voice", files=self.audio, data={"language": "fr"})
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertTrue(payload["corpus_verified"])
        self.assertEqual(len(payload["matches"]), 1)
        self.assertIsNone(payload["audio_url"])
        whisper.assert_called_once()
        self.assertEqual(whisper.call_args.args[3], "fr")
        sil.assert_not_awaited()
        system_prompt = groq_client.chat.completions.create.call_args.kwargs["messages"][0]["content"]
        self.assertIn("N'emprunte et ne mélange jamais", system_prompt)
        self.assertIn("Nawari", system_prompt)
        self.assertNotIn("candidate", system_prompt)


    def test_local_search_filters_candidates_and_preserves_source(self):
        import tempfile
        from pathlib import Path
        csv_content = (
            "id;soninke;francais;categorie;source;statut;variantes\n"
            "1;Nawari;Merci;interjection;validation référent;valide_par_referent_linguistique;Nawarí\n"
            "2;candidate;candidate gloss;nom;source à vérifier;candidat_dictionnaire_a_verifier;\n"
        )
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "lexique.csv"
            path.write_text(csv_content, encoding="utf-8")
            with patch("main._local_lexicon_path", return_value=path):
                matches = __import__("main")._voice_search_local("Nawari")
        self.assertEqual(len(matches), 1)
        self.assertEqual(matches[0]["word"], "Nawari")
        self.assertEqual(matches[0]["attestation_status"], "valide_par_referent_linguistique")
        self.assertEqual(matches[0]["source"], "validation référent")
        self.assertIsNone(matches[0]["audio_url"])

    def test_local_search_requires_exact_form_variant_or_gloss_match(self):
        import tempfile
        from pathlib import Path
        csv_content = (
            "id;soninke;francais;categorie;source;statut;variantes\\n"
            "1;Nawari;Merci;interjection;référent;valide_par_referent_linguistique;Nawarí|Nawari-variant\\n"
        )
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "lexique.csv"
            path.write_text(csv_content, encoding="utf-8")
            with patch("main._local_lexicon_path", return_value=path):
                exact = __import__("main")._voice_search_local("Nawari")
                variant = __import__("main")._voice_search_local("Nawari-variant")
                gloss = __import__("main")._voice_search_local("Merci")
                partial = __import__("main")._voice_search_local("Nawa")
                shared_token = __import__("main")._voice_search_local("phrase avec Nawari")
        self.assertEqual(len(exact), 1)
        self.assertEqual(len(variant), 1)
        self.assertEqual(len(gloss), 1)
        self.assertEqual(partial, [])
        self.assertEqual(shared_token, [])

    def test_local_search_accepts_composite_status_with_explicit_referent_validation(self):
        import tempfile
        from pathlib import Path
        csv_content = (
            "id;soninke;francais;categorie;source;statut;variantes\n"
            "1;biyi;brûler;verbe;référent;fourni_par_referent;\n"
            "2;baaba;père;nom;référent;valide_par_referent;\n"
            '3;candidate;gloss;nom;source;"valide_par_referent;candidat_dictionnaire_a_verifier";\n'
            '4;validated;glose;nom;référent;"fourni_par_referent;valide_par_referent";\n'
        )
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "lexique.csv"
            path.write_text(csv_content, encoding="utf-8")
            with patch("main._local_lexicon_path", return_value=path):
                matches = __import__("main")._voice_search_local("validated")
        self.assertEqual(len(matches), 1)
        self.assertEqual(matches[0]["word"], "validated")
        self.assertEqual(matches[0]["attestation_status"], "fourni_par_referent;valide_par_referent")

    def test_local_search_does_not_promote_referent_supplied_or_mixed_candidate_rows(self):
        import tempfile
        from pathlib import Path
        csv_content = (
            "id;soninke;francais;categorie;source;statut;variantes\n"
            "1;provided;glose;nom;référent;fourni_par_referent;\n"
            '2;mixed;glose;nom;référent;"valide_par_referent;candidat_dictionnaire_a_verifier";\n'
        )
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "lexique.csv"
            path.write_text(csv_content, encoding="utf-8")
            with patch("main._local_lexicon_path", return_value=path):
                matches = __import__("main")._voice_search_local("provided")
                mixed = __import__("main")._voice_search_local("mixed")
        self.assertEqual(matches, [])
        self.assertEqual(mixed, [])

    def test_repository_lexicon_uses_real_validation_statuses(self):
        matches = __import__("main")._voice_search_local("Giya")
        self.assertTrue(matches)
        self.assertEqual(matches[0]["word"], "Giya")
        self.assertIn("valide_par_referent_linguistique", matches[0]["attestation_status"])
        # A supplied-only row is not promoted to a validated attestation.
        self.assertEqual(__import__("main")._voice_search_local("ri"), [])

    def test_soninke_fails_closed_when_sil_endpoint_is_not_configured(self):
        with patch.dict(os.environ, {}, clear=True):
            response = self.client.post("/api/voice", files=self.audio, data={"language": "snk"})
        self.assertEqual(response.status_code, 503)
        self.assertIn("STT soninké", response.json()["detail"])

    def test_voice_rejects_non_audio_upload(self):
        response = self.client.post(
            "/api/voice",
            files={"file": ("sample.txt", b"not-audio", "text/plain")},
            data={"language": "snk"},
        )
        self.assertEqual(response.status_code, 415)

    def test_voice_rejects_unsupported_language(self):
        response = self.client.post("/api/voice", files=self.audio, data={"language": "bm"})
        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
