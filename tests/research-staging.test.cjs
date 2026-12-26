const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const registerPath = path.join(root, "data/research/kanmu-ji/register.json");
const readmePath = path.join(root, "data/research/kanmu-ji/README.md");
const register = JSON.parse(fs.readFileSync(registerPath, "utf8"));

assert.equal(register.schema_version, 1, "schema version must be explicit");
assert.equal(register.purpose, "research_prevalidation_only");
assert.equal(register.production_eligible, false, "research zone must never be production eligible");
assert.equal(register.audio_merge_eligible, false, "research zone must never authorize audio merge");
assert.ok(Array.isArray(register.entries) && register.entries.length > 0);

const ids = new Set();
const allowedStatuses = new Set([
  "documentation_only", "needs_linguistic_review", "source_conflict",
  "owner_review_pending", "approved_for_lexicon", "rejected"
]);
for (const entry of register.entries) {
  assert.ok(entry.id && !ids.has(entry.id), `missing or duplicate id: ${entry.id}`);
  ids.add(entry.id);
  assert.ok(["KANMU", "JI"].includes(entry.group), `unknown group: ${entry.id}`);
  assert.ok(entry.source_form && entry.source_form.trim(), `missing exact source form: ${entry.id}`);
  assert.ok(entry.status && allowedStatuses.has(entry.status), `invalid status: ${entry.id}`);
  assert.ok(Array.isArray(entry.sources) && entry.sources.length, `missing provenance: ${entry.id}`);
  assert.equal(entry.production_eligible, false, `production gate must remain closed: ${entry.id}`);
  assert.equal(entry.audio_merge_eligible, false, `audio gate must remain closed: ${entry.id}`);
  if (entry.status === "approved_for_lexicon") {
    assert.ok(entry.decision && entry.decision.reviewer && entry.decision.date && entry.decision.scope,
      `approved entry needs explicit reviewer, date and scope: ${entry.id}`);
  }
}
assert.ok(fs.existsSync(readmePath), "staging protocol must exist");
const readme = fs.readFileSync(readmePath, "utf8");
assert.match(readme, /ne doivent être importés ni dans le lexique actif/i);
assert.match(readme, /npm run test:research/i);
console.log(`Research staging guardrails passed: ${register.entries.length} entries.`);
