# Community contribution queue

The community form sends proposals to the existing FastAPI service:

- `POST /api/contributions`
- Render service: `soninkegpt-voice-api`
- PostgreSQL database: Neon project `soninkegpt-production`, database `soninkegpt`
- Table: `community.community_contributions`

## Database setup

Apply `voice_api/migrations/001_community_contributions.sql` to the Neon database. The migration is idempotent and creates only the separate contribution queue and its indexes. It does not write to the official lexical corpus or audio tables.

The current Neon database already contains this table and its constraints. Its contribution count was checked as zero during setup.

## Render configuration

The existing Render web service is reused; no additional service or paid database is required.

The Render service must have:

- `SONINKEGPT_CONTRIBUTIONS_DATABASE_URL` pointing to the Neon `soninkegpt` database using the restricted `soninkegpt_contrib_app` role.
- `FRONTEND_ORIGINS` allowing the GitHub Pages origin `https://aydiarra-star.github.io`.

Keep the connection string only in Render's Environment settings. The existing general-purpose `DATABASE_URL` is left untouched. Never put it in `voice-config.js`, `app.js`, HTML, or any public repository file. The browser calls the Render API; it never connects to Neon directly.

The dedicated `SONINKEGPT_CONTRIBUTIONS_DATABASE_URL` variable is saved on the Render service without triggering a deploy. Its value is intentionally never exposed in automated checks.

## Review and safety rules

- Every stored submission starts as `pending`, or `duplicate` when a matching form is found.
- Duplicate detection is advisory; a human reviewer decides whether two entries are actually duplicates.
- No submission is automatically validated or copied into the official corpus.
- No contribution endpoint reads, updates, or deletes validated audio.
- The API enforces field-size and type constraints, has a honeypot, and applies a small per-process rate limit (5 submissions per client per 15 minutes by default).
- The in-memory rate limit resets when the Render process restarts; it is a lightweight abuse barrier, not a substitute for a distributed WAF or persistent limiter.
