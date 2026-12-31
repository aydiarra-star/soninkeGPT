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

assert.equal(rows.length, 117, 'All 117 forms from the follow-up fauna, hunting/fishing and pastoralism lots must be retained');
assert.equal(new Set(rows.map(row => row.candidate_id)).size, rows.length, 'Candidate IDs must be unique');
assert(rows.every(row => /^FAUNA-\d{4}$/.test(row.candidate_id)), 'Every row must have a stable FAUNA candidate ID');
assert(rows.every(row => row.soninke && row.francais && row.english), 'Every candidate must carry French and English glosses');
assert(rows.every(row => row.statut === 'a_verifier'), 'No unreviewed research form may be promoted as validated');
assert(rows.every(row => row.source.includes('provenance primaire à réauditer')), 'Primary provenance must remain explicitly pending');
assert(rows.every(row => !/https?:\/\//i.test(row.source + row.notes)), 'No source URLs are added to public-facing candidate fields');

for (const form of ['Fuune', 'Ñange', 'Jarinte', 'tógí', 'tángí', 'Na-yaxare', 'xamu', 'ɲogome']) {
  assert(rows.some(row => row.soninke === form), 'Expected research form is missing: ' + form);
}
assert(app.includes('const FAUNA_REVIEW_URL = "' + path + '";'), 'The app must load the new review registry');
assert(app.includes('faunaReviewRecords: []'), 'The app must keep a separate state collection for fauna candidates');
assert(app.includes('state.faunaReviewRecords = parseCSV(faunaReviewCsv, ";");'), 'The app must parse the fauna review registry');
assert(app.includes('...state.faunaReviewRecords'), 'The app must index the new candidates through the existing review-only import path');

console.log('Fauna review registry passed: ' + rows.length + ' searchable candidates, all marked a_verifier with French and English glosses.');
