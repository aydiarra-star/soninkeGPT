-- Community suggestions are stored separately from the validated Soninke corpus.
-- Applying this migration never inserts, updates, or deletes lexical/audio corpus data.
CREATE SCHEMA IF NOT EXISTS community;

DO $migrate$
BEGIN
    IF to_regclass('community.community_contributions') IS NULL
       AND to_regclass('public.community_contributions') IS NOT NULL THEN
        ALTER TABLE public.community_contributions SET SCHEMA community;
    END IF;
END
$migrate$;

CREATE TABLE IF NOT EXISTS community.community_contributions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    contribution_type text NOT NULL
        CHECK (contribution_type IN ('word', 'expression', 'sentence', 'proverb', 'riddle', 'correction')),
    soninke_form text NOT NULL
        CHECK (length(btrim(soninke_form)) BETWEEN 1 AND 240),
    meaning text NOT NULL DEFAULT '' CHECK (length(meaning) <= 1000),
    example text NOT NULL DEFAULT '' CHECK (length(example) <= 1200),
    region text NOT NULL DEFAULT '' CHECK (length(region) <= 160),
    notes text NOT NULL DEFAULT '' CHECK (length(notes) <= 1000),
    submitted_language text NOT NULL DEFAULT 'fr' CHECK (submitted_language IN ('fr', 'en')),
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'duplicate')),
    duplicate_of uuid NULL REFERENCES community.community_contributions(id) ON DELETE SET NULL,
    reviewer_notes text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    reviewed_at timestamptz NULL
);

-- Extend the existing queue to accept cultural and historical documentation.
-- Existing rows are preserved; only the allowed contribution types change.
ALTER TABLE community.community_contributions
    DROP CONSTRAINT IF EXISTS community_contributions_contribution_type_check;
ALTER TABLE community.community_contributions
    ADD CONSTRAINT community_contributions_contribution_type_check
    CHECK (contribution_type IN (
        'word', 'expression', 'sentence', 'proverb', 'riddle', 'correction',
        'artist', 'history', 'culture', 'place', 'archive', 'other'
    ));

CREATE INDEX IF NOT EXISTS community_contributions_type_form_lookup_idx
    ON community.community_contributions (contribution_type, lower(soninke_form));

CREATE INDEX IF NOT EXISTS community_contributions_status_created_idx
    ON community.community_contributions (status, created_at DESC);

CREATE INDEX IF NOT EXISTS community_contributions_form_lookup_idx
    ON community.community_contributions (lower(soninke_form));

COMMENT ON TABLE community.community_contributions IS
    'Unvalidated community suggestions. Human review is required; this table is never the official corpus.';
COMMENT ON COLUMN community.community_contributions.status IS
    'pending/in_review/approved/rejected/duplicate are workflow states, not automatic corpus validation.';