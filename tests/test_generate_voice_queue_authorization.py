import unittest

from scripts.generate_voice import audio_generation_authorized


class AudioGenerationAuthorizationTests(unittest.TestCase):
    def test_explicit_audio_authorization_includes_lexical_review_pending(self):
        self.assertTrue(audio_generation_authorized(
            "audio_generation_authorized_lexical_review_pending"
        ))

    def test_lexical_review_pending_is_not_implicit_authorization(self):
        self.assertFalse(audio_generation_authorized("a_verifier"))
        self.assertFalse(audio_generation_authorized("verification_lexicale_generale"))
        self.assertFalse(audio_generation_authorized(""))

    def test_existing_referent_approvals_remain_authorized(self):
        for status in (
            "valide_par_referent",
            "valide_par_referent_linguistique",
            "validated_by_referent",
        ):
            with self.subTest(status=status):
                self.assertTrue(audio_generation_authorized(status))


if __name__ == "__main__":
    unittest.main()
