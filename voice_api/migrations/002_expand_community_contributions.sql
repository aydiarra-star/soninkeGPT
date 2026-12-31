-- Extend the existing community queue to accept cultural, historical and biographical contributions.
-- This migration is additive: it preserves existing submissions and never touches the official corpus or audio.
ALTER TABLE community.community_contributions
    ALTER COLUMN soninke_form DROP NOT NULL;

ALTER TABLE community.community_contributions
    DROP CONSTRAINT IF EXISTS community_contributions_contribution_type_check;

ALTER TABLE community.community_contributions
    ADD CONSTRAINT community_contributions_contribution_type_check
    CHECK (contribution_type IN (
        'word', 'expression', 'sentence', 'proverb', 'riddle', 'correction',
        'artist', 'history', 'culture', 'place', 'archive', 'other'
    ));

ALTER TABLE community.community_contributions
    ADD COLUMN IF NOT EXISTS subject text NOT NULL DEFAULT '' CHECK (length(subject) <= 240),
    ADD COLUMN IF NOT EXISTS content text NOT NULL DEFAULT '' CHECK (length(content) <= 5000),
    ADD COLUMN IF NOT EXISTS source_details text NOT NULL DEFAULT '' CHECK (length(source_details) <= 1500),
    ADD COLUMN IF NOT EXISTS related_dossier text NOT NULL DEFAULT '' CHECK (length(related_dossier) <= 240);

CREATE INDEX IF NOT EXISTS community_contributions_subject_lookup_idx
    ON community.community_contributions (contribution_type, lower(subject));

COMMENT ON COLUMN community.community_contributions.subject IS
    'Subject or person concerned by a community contribution; may identify an existing An Dutu dossier.';
COMMENT ON COLUMN community.community_contributions.content IS
    'Community testimony, biography, historical or cultural information awaiting human review.';
COMMENT ON COLUMN community.community_contributions.source_details IS
    'Optional source, document, witness context or provenance supplied by the contributor.';
COMMENT ON COLUMN community.community_contributions.related_dossier IS
    'Optional internal dossier reference prefilled by the application; not a publication status.';
