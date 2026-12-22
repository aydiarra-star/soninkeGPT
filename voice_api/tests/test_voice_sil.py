import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient

import main
from main import app


class StrictVoicePipelineTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.audio = {"file": ("sample.webm", b"fake-audio", "audio/webm")}

    def test_soninke_fails_closed_when_sil_endpoint_is_missing(self):
        with patch.dict(os.environ, {}, clear=True):
            response = self.client.post("/api/voice", files=self.audio, data={"language": "snk"})
        self.assertEqual(response.status_code, 503)
        self.assertIn("STT soninké", response.json()["detail"])

    def test_soninke_rejects_non_https_sil_endpoint(self):
        with patch.dict(os.environ, {"SONINKE_STT_URL": "http://stt.example.test/transcribe"}, clear=True):
            response = self.client.post("/api/voice", files=self.audio, data={"language": "snk"})
        self.assertEqual(response.status_code, 503)
        self.assertIn("HTTPS", response.json()["detail"])

    def test_soninke_rejects_local_sil_endpoint(self):
        with patch.dict(os.environ, {"SONINKE_STT_URL": "https://localhost/transcribe"}, clear=True):
            response = self.client.post("/api/voice", files=self.audio, data={"language": "snk"})
        self.assertEqual(response.status_code, 503)
        self.assertIn("adresse locale", response.json()["detail"])

    def test_soninke_uses_sil_and_does_not_invent_unattested_gloss(self):
        with patch.dict(os.environ, {"SONINKE_STT_URL": "https://stt.example.test/transcribe"}, clear=True), \
             patch("main._voice_sil_transcribe", new_callable=AsyncMock, return_value="Nawari") as sil, \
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

    def test_validated_exact_match_is_the_only_context_sent_to_groq(self):
        rows = [{
            "word": "Nawari", "gloss": "Merci", "source": "validation référent",
            "audio_url": None, "attestation_status": "valide_par_referent_linguistique",
        }]
        completion = MagicMock()
        completion.choices = [MagicMock(message=MagicMock(content="Le corpus atteste « Nawari »."))]
        groq_client = MagicMock()
        groq_client.chat.completions.create.return_value = completion
        with patch.dict(os.environ, {"SONINKE_STT_URL": "https://stt.example.test/transcribe",
                                     "GROQ_API_KEY": "test-key"}, clear=True), \
             patch("main._voice_sil_transcribe", new_callable=AsyncMock, return_value="Nawari"), \
             patch("main._voice_search_local", return_value=rows), \
             patch("main.OpenAI", return_value=groq_client):
            response = self.client.post("/api/voice", files=self.audio, data={"language": "snk"})
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertTrue(payload["corpus_verified"])
        self.assertEqual(payload["matches"][0]["word"], "Nawari")
        self.assertEqual(payload["matches"][0]["gloss"], "Merci")
        self.assertNotIn("source", payload["matches"][0])
        self.assertNotIn("attestation_status", payload["matches"][0])
        self.assertIsNone(payload["audio_url"])
        prompt = groq_client.chat.completions.create.call_args.kwargs["messages"][0]["content"]
        self.assertIn("Nawari", prompt)
        self.assertIn("valide_par_referent_linguistique", prompt)
        self.assertIn("N'emprunte et ne mélange jamais", prompt)
        self.assertIn("Ne cite jamais de source", prompt)
        self.assertNotIn("validation référent", prompt)

    def test_french_routes_to_groq_whisper_not_sil(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}, clear=True), \
             patch("main._voice_groq_transcribe", return_value="Bonjour") as whisper, \
             patch("main._voice_sil_transcribe", new_callable=AsyncMock) as sil, \
             patch("main._voice_search_local", return_value=[]):
            response = self.client.post("/api/voice", files=self.audio, data={"language": "fr"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["transcript"], "Bonjour")
        whisper.assert_called_once()
        self.assertEqual(whisper.call_args.args[3], "fr")
        sil.assert_not_awaited()

    def test_local_search_requires_exact_form_variant_or_gloss_and_excludes_candidates(self):
        csv_content = (
            "id;soninke;francais;categorie;source;statut;variantes\n"
            "1;Nawari;Merci;interjection;référent;valide_par_referent_linguistique;Nawarí|Nawari-variant\n"
            "2;candidate;candidate gloss;nom;source à vérifier;candidat_dictionnaire_a_verifier;\n"
        )
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "lexique.csv"
            path.write_text(csv_content, encoding="utf-8")
            with patch("main._local_lexicon_path", return_value=path):
                exact = main._voice_search_local("Nawari")
                variant = main._voice_search_local("Nawari-variant")
                gloss = main._voice_search_local("Merci")
                partial = main._voice_search_local("Nawa")
                shared_token = main._voice_search_local("phrase avec Nawari")
                candidate = main._voice_search_local("candidate")
        self.assertEqual(len(exact), 1)
        self.assertEqual(len(variant), 1)
        self.assertEqual(len(gloss), 1)
        self.assertEqual(partial, [])
        self.assertEqual(shared_token, [])
        self.assertEqual(candidate, [])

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
