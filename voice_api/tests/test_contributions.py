import unittest
from unittest.mock import MagicMock, patch

import psycopg
from fastapi.testclient import TestClient

from main import app, _contribution_attempts


class CommunityContributionTests(unittest.TestCase):
    def setUp(self):
        _contribution_attempts.clear()
        self.client = TestClient(app)

    @staticmethod
    def payload(**overrides):
        data = {
            "contribution_type": "word",
            "soninke_form": "  Nawari  ",
            "meaning": "Merci",
            "example": "Nawari.",
            "region": "Bakel",
            "notes": "",
            "submitted_language": "fr",
        }
        data.update(overrides)
        return data

    @staticmethod
    def database_mock(duplicate=None):
        connection = MagicMock()
        cursor = MagicMock()
        connection.__enter__.return_value = connection
        connection.cursor.return_value.__enter__.return_value = cursor
        cursor.fetchone.return_value = duplicate
        return connection, cursor

    def test_submission_is_persisted_as_pending_without_touching_corpus(self):
        connection, cursor = self.database_mock()
        with patch.dict("os.environ", {"SONINKEGPT_CONTRIBUTIONS_DATABASE_URL": "postgresql://test"}, clear=True), patch(
            "main.psycopg.connect", return_value=connection
        ) as connect:
            response = self.client.post("/api/contributions", json=self.payload(status="approved"))

        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json()["status"], "pending")
        self.assertTrue(response.json()["human_review_required"])
        self.assertFalse(response.json()["added_to_corpus"])
        self.assertFalse(response.json()["audio_modified"])
        connect.assert_called_once_with("postgresql://test", connect_timeout=5)
        self.assertEqual(cursor.execute.call_count, 2)
        insert_params = cursor.execute.call_args_list[1].args[1]
        self.assertEqual(insert_params[1], "Nawari")
        self.assertEqual(insert_params[7], "pending")
        self.assertIsNone(insert_params[8])

    def test_matching_form_is_flagged_as_duplicate_for_human_review(self):
        connection, cursor = self.database_mock(duplicate=("existing-id",))
        with patch.dict("os.environ", {"SONINKEGPT_CONTRIBUTIONS_DATABASE_URL": "postgresql://test"}, clear=True), patch(
            "main.psycopg.connect", return_value=connection
        ):
            response = self.client.post("/api/contributions", json=self.payload())

        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json()["status"], "duplicate")
        insert_params = cursor.execute.call_args_list[1].args[1]
        self.assertEqual(insert_params[7], "duplicate")
        self.assertEqual(insert_params[8], "existing-id")

    def test_rate_limit_blocks_sixth_submission_from_same_client(self):
        connection, cursor = self.database_mock()
        cursor.fetchone.return_value = None
        with patch.dict("os.environ", {"SONINKEGPT_CONTRIBUTIONS_DATABASE_URL": "postgresql://test"}, clear=True), patch(
            "main.psycopg.connect", return_value=connection
        ):
            responses = [self.client.post("/api/contributions", json=self.payload()) for _ in range(6)]

        self.assertTrue(all(response.status_code == 202 for response in responses[:5]))
        self.assertEqual(responses[5].status_code, 429)

    def test_missing_database_configuration_returns_service_unavailable(self):
        with patch.dict("os.environ", {}, clear=True):
            response = self.client.post("/api/contributions", json=self.payload())
        self.assertEqual(response.status_code, 503)

    def test_honeypot_submission_is_accepted_but_not_stored(self):
        with patch.dict("os.environ", {}, clear=True), patch("main.psycopg.connect") as connect:
            response = self.client.post("/api/contributions", json=self.payload(website="spam"))
        self.assertEqual(response.status_code, 202)
        self.assertTrue(response.json()["accepted"])
        connect.assert_not_called()

    def test_invalid_type_and_oversized_fields_are_rejected(self):
        invalid_type = self.client.post("/api/contributions", json=self.payload(contribution_type="audio"))
        oversized = self.client.post("/api/contributions", json=self.payload(meaning="x" * 1001))
        self.assertEqual(invalid_type.status_code, 422)
        self.assertEqual(oversized.status_code, 422)

    def test_database_failure_does_not_confirm_submission(self):
        with patch.dict("os.environ", {"SONINKEGPT_CONTRIBUTIONS_DATABASE_URL": "postgresql://test"}, clear=True), patch(
            "main.psycopg.connect", side_effect=psycopg.OperationalError("unavailable")
        ):
            response = self.client.post("/api/contributions", json=self.payload())
        self.assertEqual(response.status_code, 503)
        self.assertFalse(response.json().get("accepted", False))


    def test_artist_information_is_stored_for_human_review_without_a_soninke_form(self):
        connection, cursor = self.database_mock()
        payload = {
            "contribution_type": "artist",
            "subject": "Diadié Sira",
            "content": "Je possède des informations familiales sur son parcours et ses élèves.",
            "region": "Maréna Diombokho",
            "source_details": "Témoignage familial à vérifier",
            "related_dossier": "An Dutu / Diadié Sira",
            "submitted_language": "fr",
        }
        with patch.dict("os.environ", {"SONINKEGPT_CONTRIBUTIONS_DATABASE_URL": "postgresql://test"}, clear=True), patch(
            "main.psycopg.connect", return_value=connection
        ):
            response = self.client.post("/api/contributions", json=payload)

        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json()["status"], "pending")
        self.assertTrue(response.json()["human_review_required"])
        self.assertFalse(response.json()["added_to_corpus"])
        insert_params = cursor.execute.call_args_list[1].args[1]
        self.assertEqual(insert_params[0], "artist")
        self.assertIsNone(insert_params[1])
        self.assertEqual(insert_params[9], "Diadié Sira")
        self.assertIn("informations familiales", insert_params[10])
        self.assertEqual(insert_params[11], "Témoignage familial à vérifier")
        self.assertEqual(insert_params[12], "An Dutu / Diadié Sira")

    def test_cultural_contribution_requires_subject_and_content(self):
        missing_subject = self.client.post(
            "/api/contributions",
            json={"contribution_type": "history", "content": "Un témoignage historique suffisamment détaillé."},
        )
        missing_content = self.client.post(
            "/api/contributions",
            json={"contribution_type": "culture", "subject": "Une cérémonie"},
        )
        self.assertEqual(missing_subject.status_code, 422)
        self.assertEqual(missing_content.status_code, 422)

    def test_lexical_contribution_still_requires_soninke_form(self):
        response = self.client.post(
            "/api/contributions",
            json={"contribution_type": "word", "meaning": "Merci"},
        )
        self.assertEqual(response.status_code, 422)

if __name__ == "__main__":
    unittest.main()
