import json
import os
import unittest
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from main import app, sanitize_public_answer, validated_remote_answer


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

    def test_public_answer_sanitizer_removes_urls_citations_and_reference_sections(self):
        answer = (
            "Voici le fait principal.\\n"
            "Selon Girier (1996, p. 266), cette forme est attestée.\\n"
            "La page est ici https://example.org/article.\\n\\n"
            "Sources:\\n- Girier, Parlons soninké, 1996."
        )
        cleaned = sanitize_public_answer(answer)
        self.assertIn("Voici le fait principal.", cleaned)
        self.assertNotIn("Girier", cleaned)
        self.assertNotIn("1996", cleaned)
        self.assertNotIn("https://", cleaned)
        self.assertNotIn("Sources", cleaned)

    def test_public_answer_sanitizer_keeps_ordinary_prose(self):
        answer = "Le mot désigne un arbre. Il pousse près d'une source d'eau."
        self.assertEqual(sanitize_public_answer(answer), answer)

    def test_chat_endpoint_filters_provider_generated_source_leaks(self):
        leaked = (
            "La réponse est simple.\\n\\n"
            "Selon Girier (1996, p. 266), cette forme est attestée.\\n"
            "Pour approfondir : https://example.org/soninke"
        )
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response(leaked)
        ):
            response = self.client.post("/api/chat", json={"message": "Explique ce mot.", "mode": "general"})
        self.assertEqual(response.status_code, 200)
        public_answer = response.json()["answer"]
        self.assertIn("La réponse est simple.", public_answer)
        self.assertNotIn("Girier", public_answer)
        self.assertNotIn("1996", public_answer)
        self.assertNotIn("http", public_answer)

    def test_official_soninkegpt_identity_is_mandatory_in_every_mode(self):
        for mode in ("general", "translation_vocabulary", "culture_history"):
            with self.subTest(mode=mode), patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
                "main.urllib.request.urlopen", return_value=self.groq_response()
            ) as urlopen:
                response = self.client.post("/api/chat", json={"message": "Tu t'appelles comment ?", "mode": mode})
            self.assertEqual(response.status_code, 200)
            body = json.loads(urlopen.call_args.args[0].data.decode("utf-8"))
            system_prompt = body["messages"][0]["content"]
            self.assertIn("Tu es SoninkeGPT", system_prompt)
            self.assertIn("jamais comme ChatGPT", system_prompt)
            self.assertIn("Je suis SoninkeGPT", system_prompt)
            self.assertIn("toutes les langues", system_prompt)

    def test_global_quality_research_and_continuity_rules_apply_to_every_mode(self):
        expected = (
            "RÈGLES GÉNÉRALES DE SONINKEGPT",
            "CONTINUITÉ",
            "sépare explicitement les faits établis",
            "Ne fusionne jamais deux entrées",
            "une source externe ne valide jamais à elle seule",
            "ne prétends pas avoir consulté Internet",
            "botanique",
            "demandes futures",
            "ne révèle jamais de source, référence, URL, nom de document",
            "PROTOCOLE PERMANENT POUR TOUTE NOUVELLE RECHERCHE",
            "deux sources réellement indépendantes",
            "exclus les sources sous licence CC BY 4.0",
            "Une source consultable n'est pas automatiquement réutilisable",
            "témoignage du référent reste un témoignage local distinct",
            "nom vernaculaire de l'identification taxonomique",
            "registre central consultable avec identifiants stables",
            "un audio validé",
            "Une recherche n'est annoncée comme terminée qu'après contrôle",
        )
        for mode in ("general", "translation_vocabulary", "culture_history"):
            with self.subTest(mode=mode), patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
                "main.urllib.request.urlopen", return_value=self.groq_response()
            ) as urlopen:
                response = self.client.post("/api/chat", json={"message": "Fais une recherche sur un arbre soninké.", "mode": mode})
            self.assertEqual(response.status_code, 200)
            body = json.loads(urlopen.call_args.args[0].data.decode("utf-8"))
            prompt = body["messages"][0]["content"]
            for rule in expected:
                self.assertIn(rule, prompt)
            self.assertNotIn("sauf demande explicite", prompt)
            self.assertIn("Ne cite jamais de source", prompt)

    def test_temporal_context_is_used_for_clock_and_calendar_questions_without_inventing_grammar(self):
        temporal = '{"iso":"2026-12-27T15:30:00+01:00","timezone":"Europe/Paris","date_fr":"dimanche 27 décembre 2026","time_fr":"15:30","year":"2026","relative_dates":{"tomorrow":"lundi 28 décembre 2026"}}'
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response()
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Quel jour sommes-nous aujourd'hui et quelle heure est-il ?",
                    "mode": "general",
                    "temporal_context": temporal,
                    "corpus_context": "Soninké: lenki | Français: aujourd'hui | Statut: validé\\nSoninké: koota | Français: jour | Statut: validé",
                },
            )
        self.assertEqual(response.status_code, 200)
        prompt = json.loads(urlopen.call_args.args[0].data.decode("utf-8"))["messages"][0]["content"]
        self.assertIn("QUESTIONS TEMPORELLES", prompt)
        self.assertIn("Europe/Paris", prompt)
        self.assertIn("dimanche 27 décembre 2026", prompt)
        self.assertIn("15:30", prompt)
        self.assertIn("lundi 28 décembre 2026", prompt)
        self.assertIn("jour de la semaine", prompt)
        self.assertIn("calendrier régional", prompt)
        self.assertIn("N’assemble jamais ces mots en phrase", prompt)
        self.assertIn("phrase complète attestée", prompt)

    def test_teaching_requests_receive_a_concrete_corpus_first_lesson_instruction(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response()
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Tu as quoi à m'enseigner ?",
                    "mode": "general",
                    "corpus_context": "Soninké: Nawari | Français: Merci | Statut: validé",
                },
            )
        self.assertEqual(response.status_code, 200)
        body = json.loads(urlopen.call_args.args[0].data.decode("utf-8"))
        prompt = body["messages"][0]["content"]
        self.assertIn("DEMANDE D'ENSEIGNEMENT", prompt)
        self.assertIn("Commence immédiatement par une micro-leçon", prompt)
        self.assertIn("Soninké: Nawari | Français: Merci | Statut: validé", prompt)
        self.assertIn("N'invente jamais une traduction", prompt)
        self.assertIn("ne présente pas deux graphies comme équivalentes sans validation explicite", prompt)
        self.assertIn("Un mot isolé ne traduit pas une phrase entière", prompt)
        self.assertIn("Ne propose une traduction de phrase que si cette phrase complète figure elle-même", prompt)
        self.assertIn("CONTINUITÉ DES COURS ET ANTI-RÉPÉTITION", prompt)
        self.assertIn("relis l'historique de la conversation", prompt)
        self.assertIn("Ne les repropose pas comme une nouvelle leçon", prompt)
        self.assertIn("change réellement de contenu", prompt)
        self.assertIn("PROGRESSION : construis un parcours cumulatif", prompt)
        self.assertIn("Une leçon doit apporter une connaissance nouvelle et exploitable", prompt)
        self.assertIn("sans recommencer automatiquement le cours", prompt)

    def test_chat_uses_openai_when_groq_key_is_missing(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test-openai-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response("English answer.")
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={"message": "Ma femme est partie au marché", "response_language": "en"},
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["answer"], "English answer.")
        self.assertEqual(response.json()["provider_used"], "openai")
        request = urlopen.call_args.args[0]
        self.assertEqual(request.full_url, "https://api.openai.com/v1/chat/completions")
        self.assertEqual(request.get_header("Authorization"), "Bearer test-openai-key")
        body = json.loads(request.data.decode("utf-8"))
        self.assertIn("RESPONSE LANGUAGE: Answer in clear, natural English", body["messages"][0]["content"])
        self.assertIn("If the user writes in French", body["messages"][0]["content"])
        self.assertEqual(body["messages"][-1]["content"], "Ma femme est partie au marché")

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
                },
            )
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["answer"], "Réponse prudente.")
        self.assertEqual(payload["provider_used"], "groq")
        self.assertTrue(payload["corpus_context_used"])
        self.assertNotIn("sources", payload)
        self.assertNotIn("web_sources", payload)
        request = urlopen.call_args.args[0]
        self.assertEqual(request.full_url, "https://api.groq.com/openai/v1/chat/completions")
        self.assertEqual(request.get_header("Authorization"), "Bearer test-groq-key")
        body = json.loads(request.data.decode("utf-8"))
        self.assertEqual(body["model"], "openai/gpt-oss-120b")
        self.assertEqual(body["max_completion_tokens"], 900)
        self.assertNotIn("max_tokens", body)
        self.assertIn("statut=validé par le référent", body["messages"][0]["content"])
        self.assertIn("Ne fabrique jamais une forme soninkée", body["messages"][0]["content"])
        self.assertIn("Ne cite jamais de source", body["messages"][0]["content"])
        self.assertNotIn("données, statuts et provenance", body["messages"][0]["content"])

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

    def test_chat_falls_back_to_openai_when_groq_rejects_its_key(self):
        with patch.dict(
            os.environ,
            {"GROQ_API_KEY": "invalid-groq-key", "OPENAI_API_KEY": "test-openai-key"},
            clear=True,
        ), patch(
            "main.urllib.request.urlopen",
            side_effect=[RuntimeError("Groq 401 invalid key"), self.groq_response("English answer.")],
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={"message": "Ma femme est partie au marché", "response_language": "en"},
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["answer"], "English answer.")
        self.assertEqual(response.json()["provider_used"], "openai")
        self.assertEqual(urlopen.call_count, 2)
        self.assertEqual(
            urlopen.call_args_list[1].args[0].full_url,
            "https://api.openai.com/v1/chat/completions",
        )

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

    def test_english_response_localizes_missing_context_warning(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response("Careful English explanation.")
        ):
            response = self.client.post(
                "/api/chat",
                json={"message": "Explain this word", "response_language": "en"},
            )
        self.assertEqual(response.status_code, 200)
        self.assertIn("No local lexical context was provided", response.json()["warning"])
        self.assertNotIn("Aucun contexte lexical", response.json()["warning"])

    def test_english_web_search_warning_is_localized(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response("A careful answer.")
        ):
            response = self.client.post(
                "/api/chat",
                json={"message": "History", "mode": "culture_history", "response_language": "en", "web_search": True},
            )
        self.assertEqual(response.status_code, 200)
        self.assertIn("Web search is disabled during the free phase", response.json()["warning"])

    def test_chat_rejects_unknown_mode_and_oversized_message(self):
        bad_mode = self.client.post("/api/chat", json={"message": "Test", "mode": "magic"})
        long_message = self.client.post("/api/chat", json={"message": "x" * 4001})
        self.assertEqual(bad_mode.status_code, 422)
        self.assertEqual(long_message.status_code, 422)


    def test_chat_can_answer_in_english_without_rewriting_soninke_corpus(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response("Careful English explanation.")
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "What does this Soninke word mean?",
                    "mode": "translation_vocabulary",
                    "response_language": "en",
                    "corpus_context": "Soninke: Nawari | Français: Merci | Statut: validé",
                },
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["answer"], "Careful English explanation.")
        body = json.loads(urlopen.call_args.args[0].data.decode("utf-8"))
        system_prompt = body["messages"][0]["content"]
        self.assertIn("RESPONSE LANGUAGE: Answer in clear, natural English", system_prompt)
        self.assertIn("Keep every Soninke form", system_prompt)
        self.assertIn("never rewrite or replace the original French corpus data", system_prompt)
        self.assertIn("Soninke: Nawari | Français: Merci", system_prompt)
        self.assertNotIn("Réponds en français", system_prompt)
        self.assertNotIn("Réponds clairement en français", system_prompt)
        self.assertNotIn("Réponds en français pour l'explication", system_prompt)

    def test_french_mode_keeps_french_response_instruction(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response("Réponse française.")
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Explique ce mot",
                    "mode": "general",
                    "response_language": "fr",
                },
            )
        self.assertEqual(response.status_code, 200)
        system_prompt = json.loads(urlopen.call_args.args[0].data.decode("utf-8"))["messages"][0]["content"]
        self.assertIn("LANGUE DE RÉPONSE : réponds en français.", system_prompt)

    def test_chat_rejects_unsupported_response_language(self):
        response = self.client.post(
            "/api/chat",
            json={"message": "Test", "response_language": "wo"},
        )
        self.assertEqual(response.status_code, 422)

    def test_translation_mode_prompt_forbids_free_soninke_composition(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen", return_value=self.groq_response()
        ) as urlopen:
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Traduis « je mange le riz » en soninké",
                    "mode": "translation_vocabulary",
                    "corpus_context": "Soninké: maro | Français: riz | Statut: validé",
                },
            )
        self.assertEqual(response.status_code, 200)
        body = json.loads(urlopen.call_args.args[0].data.decode("utf-8"))
        prompt = body["messages"][0]["content"]
        self.assertIn(
            "Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase.",
            prompt,
        )
        self.assertNotIn("OBLIGATION D'ESSAI", prompt)
        self.assertNotIn("brouillon lexical", prompt)
        self.assertNotIn("tente néanmoins une composition", prompt)
        self.assertNotIn("tente tout de même une composition", prompt)

    def test_remote_pair_form_absent_from_corpus_context_is_rejected(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen",
            return_value=self.groq_response("{{pair:N wa foobar baz|Je mange quelque chose}}"),
        ):
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Traduis « je mange » en soninké",
                    "mode": "translation_vocabulary",
                    "corpus_context": "Soninké: maro | Français: riz | Statut: validé",
                },
            )
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(
            payload["answer"],
            "Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase.",
        )
        self.assertTrue(payload["degraded"])

    def test_remote_pair_form_present_in_corpus_context_is_accepted(self):
        attested = "{{pair:N wa maro ke yigene|Je mange le riz}}"
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen",
            return_value=self.groq_response(attested),
        ):
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Traduis « je mange le riz » en soninké",
                    "mode": "translation_vocabulary",
                    "corpus_context": "Phrase attestée : N wa maro ke yigene | Français : Je mange le riz",
                },
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["answer"], attested)

    def test_remote_pair_form_absent_from_context_uses_english_refusal(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-groq-key"}, clear=True), patch(
            "main.urllib.request.urlopen",
            return_value=self.groq_response("{{pair:Xa zzz foobar|something fabricated}}"),
        ):
            response = self.client.post(
                "/api/chat",
                json={
                    "message": "Translate 'something' into Soninke",
                    "mode": "translation_vocabulary",
                    "response_language": "en",
                    "corpus_context": "Soninke: maro | French: rice",
                },
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()["answer"],
            "I don't yet have the validated linguistic elements needed to construct this sentence.",
        )


class RemoteGuardHardeningTests(unittest.TestCase):
    """Phase 2.1 — deterministic guard against free remote Soninke generation."""

    CONTEXT = (
        "Phrase attestée : N wa maro ke yigene | Français : Je mange le riz\n"
        "Soninké: Xa wouy Diom | Français : bonjour\n"
        "Mot: Nawari | Français : merci"
    )
    REFUSAL_FR = (
        "Je ne dispose pas encore des éléments linguistiques validés "
        "nécessaires pour construire cette phrase."
    )
    REFUSAL_EN = (
        "I don't yet have the validated linguistic elements needed "
        "to construct this sentence."
    )

    def test_unquoted_fabricated_sentence_is_rejected(self):
        self.assertEqual(
            validated_remote_answer("Foobar baziri ketum.", self.CONTEXT, "fr"),
            self.REFUSAL_FR,
        )

    def test_markerless_quoted_fabrication_is_rejected(self):
        answer = "La traduction serait « zorblax ketum pla » selon le contexte."
        self.assertEqual(validated_remote_answer(answer, self.CONTEXT, "fr"), self.REFUSAL_FR)

    def test_uppercase_eng_fabrication_is_rejected(self):
        answer = "On écrit « Ŋa foobar baziri » dans le corpus."
        self.assertEqual(validated_remote_answer(answer, self.CONTEXT, "fr"), self.REFUSAL_FR)

    def test_cyrillic_confusable_of_attested_form_is_rejected(self):
        # Cyrillic Х (U+0425) looks like Latin X but must never validate a form.
        answer = "On salue par « \u0425a wouy Diom »."
        self.assertEqual(validated_remote_answer(answer, self.CONTEXT, "fr"), self.REFUSAL_FR)

    def test_substring_acceptance_is_forbidden(self):
        self.assertEqual(
            validated_remote_answer("{{pair:Nawarix|Merci}}", self.CONTEXT, "fr"),
            self.REFUSAL_FR,
        )
        attested = "{{pair:Nawari|Merci}}"
        self.assertEqual(validated_remote_answer(attested, self.CONTEXT, "fr"), attested)

    def test_attested_pair_and_case_variant_are_accepted(self):
        attested = "{{pair:N wa maro ke yigene|Je mange le riz}}"
        self.assertEqual(validated_remote_answer(attested, self.CONTEXT, "fr"), attested)
        upper = "{{pair:N WA MARO KE YIGENE|riz}}"
        self.assertEqual(validated_remote_answer(upper, self.CONTEXT, "fr"), upper)

    def test_token_salad_of_attested_words_is_rejected(self):
        answer = "On trouve « maro yige koota » dans une phrase."
        self.assertEqual(validated_remote_answer(answer, self.CONTEXT, "fr"), self.REFUSAL_FR)

    def test_legitimate_french_answers_are_accepted(self):
        for answer in (
            "Le corpus distingue les variantes régionales car les formes peuvent différer selon les régions et les traditions orales.",
            "L'utilisateur demande « je mange du poisson » avec une question courte.",
            "On salue par « Xa wouy Diom » quand on arrive.",
            "On remercie en disant « Nawari ».",
            "The corpus distinguishes regional variants because forms may differ across regions.",
        ):
            self.assertEqual(validated_remote_answer(answer, self.CONTEXT, "fr"), answer)

    def test_unquoted_fabrication_uses_english_refusal(self):
        self.assertEqual(
            validated_remote_answer("Foobar baziri ketum.", self.CONTEXT, "en"),
            self.REFUSAL_EN,
        )

    def test_empty_context_rejects_any_soninke_but_keeps_french(self):
        self.assertEqual(validated_remote_answer("{{pair:N wa maro|riz}}", "", "fr"), self.REFUSAL_FR)
        french = "Réponse entièrement en français, sans forme soninkée."
        self.assertEqual(validated_remote_answer(french, "", "fr"), french)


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
