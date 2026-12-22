import csv
from pathlib import Path


LEXICON = Path(__file__).resolve().parents[1] / "data/source/lexique-soninke-fr-base.csv"
BATCH_SOURCE = "Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22"
BATCH_STATUS = "valide_par_referent_linguistique"


def _batch_rows():
    with LEXICON.open(encoding="utf-8", newline="") as stream:
        return [
            row for row in csv.DictReader(stream, delimiter=";")
            if row["source"] == BATCH_SOURCE
        ]


def test_referent_validated_tw_batch_is_fully_imported():
    rows = _batch_rows()
    assert len(rows) == 124
    assert [row["id"] for row in rows] == [
        f"SNK-LEX-{number:04d}" for number in range(5578, 5702)
    ]
    assert all(row["statut"] == BATCH_STATUS for row in rows)


def test_tw_batch_preserves_homonyms_and_distinct_senses():
    rows = _batch_rows()
    by_word = {}
    for row in rows:
        by_word.setdefault(row["soninke"], []).append(row["francais"])

    assert by_word["Ta"] == ["Membre inférieur, jambe + pied", "Une fois"]
    assert by_word["Tifi"] == [
        "Planter, faire des plantations",
        "Planter quelque chose (transitif)",
    ]
    assert by_word["Timi"] == ["Sentir", "Jouer un instrument de musique"]
    assert by_word["Toore"] == ["Trône, autorité", "Tresse"]
    assert by_word["Wuyi"] == ["Passer la nuit", "Longue vie"]


def test_tw_batch_keeps_morphology_notes_and_missing_gloss_uninvented():
    rows = _batch_rows()
    tinte = next(row for row in rows if row["soninke"] == "Tinte")
    wuyi_long_life = [
        row for row in rows
        if row["soninke"] == "Wuyi" and row["francais"] == "Longue vie"
    ][0]

    assert tinte["francais"] == ""
    assert tinte["variantes"] == "a, o"
    assert wuyi_long_life["variantes"] == "i,"
    assert next(row for row in rows if row["soninke"] == "Ta")["variantes"] == "a, taanu"
