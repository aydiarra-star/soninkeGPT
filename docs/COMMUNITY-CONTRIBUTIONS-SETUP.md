# Community contribution queue

The existing “Contribution linguistique” form sends proposals to the existing FastAPI service. It accepts both linguistic proposals and community knowledge contributions:

- `POST /api/contributions`
- Render service: `soninkegpt-voice-api`
- PostgreSQL database: Neon project `soninkegpt-production`, database `soninkegpt`
- Table: `community.community_contributions`

## Database setup

Apply `voice_api/migrations/001_community_contributions.sql` if the queue has not yet been installed, then apply `voice_api/migrations/002_expand_community_contributions.sql`. The second migration extends the existing queue with subject, testimony/content, source details and related-dossier fields, and permits non-lexical contribution types. It preserves existing submissions and never writes to the official lexical corpus or audio tables.

The current Neon database already contains this table and its constraints. Its contribution count was checked as zero during setup.

## Render configuration

The existing Render web service is reused; no additional service or paid database is required.

The Render service must have:

- `SONINKEGPT_CONTRIBUTIONS_DATABASE_URL` pointing to the Neon `soninkegpt` database using the restricted `soninkegpt_contrib_app` role.
- `FRONTEND_ORIGINS` allowing the GitHub Pages origin `https://aydiarra-star.github.io`.

Keep the connection string only in Render's Environment settings. The existing general-purpose `DATABASE_URL` is left untouched. Never put it in `voice-config.js`, `app.js`, HTML, or any public repository file. The browser calls the Render API; it never connects to Neon directly.

The dedicated `SONINKEGPT_CONTRIBUTIONS_DATABASE_URL` variable is saved on the Render service without triggering a deploy. Its value is intentionally never exposed in automated checks.

## Supported contribution types

- Linguistic: `word`, `expression`, `sentence`, `proverb`, `riddle`, `correction`.
- Community knowledge: `artist`, `history`, `culture`, `place`, `archive`, `other`.
- Linguistic submissions require a Soninke form.
- Community knowledge submissions require a subject and a description/testimony. The Soninke form may be empty.
- An Dutu article cards can open the same existing form with the subject, contribution type and related dossier prefilled.

## Review and safety rules

- Every stored submission starts as `pending`, or `duplicate` when a matching form or subject is found.
- Duplicate detection is advisory; a human reviewer decides whether two entries are actually duplicates.
- Every submission requires human review. No submission is automatically validated or copied into the official corpus or public An Dutu dossiers.
- Source details and related-dossier identifiers are provenance aids, not proof of truth or permission to republish.
- No contribution endpoint reads, updates, or deletes validated audio.
- The API enforces field-size and type constraints, has a honeypot, and applies a small per-process rate limit (5 submissions per client per 15 minutes by default).
- The in-memory rate limit resets when the Render process restarts; it is a lightweight abuse barrier, not a substitute for a distributed WAF or persistent limiter.
