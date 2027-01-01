const fs = require('node:fs');
const assert = require('node:assert/strict');

function parseCSV(text, delimiter = ';') {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '"') {
      if (quoted && clean[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === delimiter && !quoted) {
      row.push(cell); cell = '';
    } else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some(value => value.trim())) rows.push(row);
      row = []; cell = '';
    } else cell += ch;
  }
  if (cell.length || row.length) {
    row.push(cell);
    if (row.some(value => value.trim())) rows.push(row);
  }
  const headers = rows.shift().map(value => value.trim());
  return rows.map(values => Object.fromEntries(headers.map((header, i) => [header, (values[i] || '').trim()])));
}

const path = 'data/candidates/fauna-lots-04-10-review-2026-12-31.csv';
const rows = parseCSV(fs.readFileSync(path, 'utf8'));
const app = fs.readFileSync('app.js', 'utf8');

assert.equal(rows.length, 27, 'Only the 27 forms absent from the central lexicon may be newly indexed');
assert.equal(new Set(rows.map(row => row.candidate_id)).size, rows.length, 'Candidate IDs must be unique');
assert(rows.every(row => /^FAUNA-\d{4}$/.test(row.candidate_id)), 'Every row must have a stable FAUNA candidate ID');
assert(rows.every(row => row.soninke && row.francais && row.english), 'Every candidate must carry French and English glosses');
assert(rows.every(row => row.statut === 'a_verifier'), 'No unreviewed research form may be promoted as validated');
assert(rows.every(row => row.source.includes('provenance primaire à réauditer')), 'Primary provenance must remain explicitly pending');
assert(rows.every(row => !/https?:\/\//i.test(row.source + row.notes)), 'No source URLs are added to public-facing candidate fields');

for (const form of ['silime', 'hùuñê', 'Ñiñe', 'Djerinte', 'Kandjaane', 'tógí', 'tángí', 'senke']) {
  assert(rows.some(row => row.soninke === form), 'Expected research form is missing: ' + form);
}
assert(app.includes('const FAUNA_REVIEW_URL = "' + path + '";'), 'The app must load the new review registry');
assert(app.includes('faunaReviewRecords: []'), 'The app must keep a separate state collection for fauna candidates');
assert(app.includes('state.faunaReviewRecords = parseCSV(faunaReviewCsv, ";");'), 'The app must parse the fauna review registry');
assert(app.includes('...state.faunaReviewRecords'), 'The app must index the new candidates through the existing review-only import path');

const reconciliation = parseCSV(fs.readFileSync('data/reports/fauna-lots-04-10-central-reconciliation-2026-12-31.csv', 'utf8'));
assert.equal(reconciliation.length, 117, 'All 117 studied forms must remain represented in the reconciliation report');
assert.equal(reconciliation.filter(row => row.decision === 'already_in_central_registry_do_not_reimport').length, 90, 'The 90 existing headwords must be referenced rather than duplicated');
assert.equal(reconciliation.filter(row => row.decision === 'new_review_candidate_only').length, 27, 'The 27 new headwords must be queued for review');

const semanticCollisions = parseCSV(fs.readFileSync('data/reports/fauna-lots-04-10-semantic-collision-review-2027-01-01.csv', 'utf8'));
assert.equal(semanticCollisions.length, 6, 'All six form-only semantic collisions must remain documented');
assert.equal(new Set(semanticCollisions.map(row => row.candidate_id)).size, 6, 'Collision candidate IDs must be unique');
assert(semanticCollisions.every(row => row.decision === 'manual_semantic_review_required'), 'A form match must never silently resolve a semantic collision');
for (const id of ['FAUNA-0007', 'FAUNA-0021', 'FAUNA-0066', 'FAUNA-0067', 'FAUNA-0068', 'FAUNA-0109']) {
  assert(semanticCollisions.some(row => row.candidate_id === id), 'Expected semantic collision is missing: ' + id);
}

console.log('Fauna review registry passed: ' + rows.length + ' new searchable candidates; 90 existing forms reconciled without duplicate import.');
