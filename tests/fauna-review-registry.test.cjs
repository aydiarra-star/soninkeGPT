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
assert(semanticCollisions.some(row => row.candidate_id === 'FAUNA-0021' && row.central_forms === 'yagou' && /User-confirmed distinction/.test(row.issue)), 'Yaage honey must be distinguished from the referent-confirmed yagou shame form');
const centralLexicon = fs.readFileSync('data/source/lexique-soninke-fr-base.csv', 'utf8');
assert(centralLexicon.includes('"SNK-LEX-0700";"yagou";"honte";'), 'The central shame headword must use the referent-confirmed form yagou');
assert.equal(semanticCollisions.filter(row => row.decision === 'manual_semantic_review_required').length, 5, 'The five unresolved fauna cases must remain in manual semantic review');
assert.equal(semanticCollisions.filter(row => row.decision === 'corrected_form_distinction_pending_source_audit').length, 1, 'Only the referent-corrected Yaage/yagou case may use the corrected-form decision');
for (const id of ['FAUNA-0007', 'FAUNA-0021', 'FAUNA-0066', 'FAUNA-0067', 'FAUNA-0068', 'FAUNA-0109']) {
  assert(semanticCollisions.some(row => row.candidate_id === id), 'Expected semantic collision is missing: ' + id);
}


const collisionCandidates = parseCSV(fs.readFileSync('data/candidates/fauna-semantic-collision-candidates-2027-01-01.csv', 'utf8'));
assert.equal(collisionCandidates.length, 6, 'All six semantic collision senses must be searchable as separate review candidates');
assert.equal(new Set(collisionCandidates.map(row => row.candidate_id)).size, 6, 'Collision candidate IDs must be unique');
assert(collisionCandidates.every(row => /^FAUNA-COLL-\d{4}$/.test(row.candidate_id)), 'Collision candidates need stable, separate IDs');
assert(collisionCandidates.every(row => row.source_candidate_id && row.soninke && row.francais && row.english), 'Each collision candidate must retain its source ID, form and French/English glosses');
assert(collisionCandidates.every(row => row.statut === 'a_verifier'), 'Collision senses must remain review-only');
assert(collisionCandidates.every(row => !/https?:\/\//i.test(row.source + row.notes)), 'Internal provenance must not expose public source URLs');
for (const sourceId of ['FAUNA-0007', 'FAUNA-0021', 'FAUNA-0066', 'FAUNA-0067', 'FAUNA-0068', 'FAUNA-0109']) {
  assert(collisionCandidates.some(row => row.source_candidate_id === sourceId), 'A semantic collision must have a separate searchable candidate: ' + sourceId);
}
assert(app.includes('const FAUNA_COLLISION_CANDIDATES_URL = "data/candidates/fauna-semantic-collision-candidates-2027-01-01.csv";'), 'The app must load the semantic collision candidate file');
assert(app.includes('faunaCollisionCandidateRecords: []'), 'The app must keep collision candidates in a separate collection');
assert(app.includes('state.faunaCollisionCandidateRecords = parseCSV(faunaCollisionCandidatesCsv, ";");'), 'The app must parse collision candidates separately');
assert(app.includes('...state.faunaCollisionCandidateRecords'), 'The app must index the six additional candidate senses');
assert(app.includes('allowHomonyms: true'), 'Candidate indexing must preserve different meanings sharing one form');

console.log('Fauna review registry passed: ' + rows.length + ' new searchable candidates; 90 existing forms reconciled without duplicate import.');
