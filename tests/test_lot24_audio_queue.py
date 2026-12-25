import unittest
from scripts.validate_lot24_audio_queue import validate_queue

class Lot24AudioQueueTests(unittest.TestCase):
    def test_exactly_200_unique_referent_validated_words_without_existing_audio(self):
        rows = validate_queue(post_generation=False)
        self.assertEqual(len(rows), 200)
        self.assertEqual(len({row["soninke"].casefold() for row in rows}), 200)
        self.assertTrue(all(row["francais"].strip() for row in rows))
        self.assertTrue(all(row["english"] == "" for row in rows))

if __name__ == "__main__":
    unittest.main()
