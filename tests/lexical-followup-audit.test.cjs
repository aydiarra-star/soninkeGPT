const fs = require('node:fs');
const assert = require('node:assert/strict');

function parseCsv(input, delimiter) {
  const rows = [];
  let row = [], value = '', quoted = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') { value += '"'; i++; }
      else if (ch === '"') quoted = false;
      else value += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(value); value = ''; }
    else if (ch === '\n') { row.push(value); rows.push(row); row = []; value = ''; }
    else if (ch !== '\r') value += ch;
  }
  if (value.length || row.length) { row.push(value); rows.push(row); }
  const headers = rows.shift();
  return rows.filter(r => r.some(Boolean)).map(r =>
    Object.fromEntries(headers.map((h, i) => [h, r[i] ?? '']))
  );
}
const lot = parseCsv(fs.readFileSync('data/candidates/lot-referent-2026-12-18.csv', 'utf8'), ',');
const l57 = parseCsv(fs.readFileSync('data/candidates/lot-l57-l70-2026-12-19.csv', 'utf8'), ',');
const lexicon = parseCsv(fs.readFileSync('data/source/lexique-soninke-fr-base.csv', 'utf8'), ';');
const report = fs.readFileSync('data/source/reports/suivi-famille-salutations-religion-2026-12-27.md', 'utf8');
const externalAudit = parseCsv(fs.readFileSync('data/candidates/reconciliation-soninkara-212-2026-12-27.csv', 'utf8'), ';');
const normalizeForm = value => String(value || '').normalize('NFC').toLocaleLowerCase('fr');
const externalConfirmedByForm = new Map(externalAudit.map(r => [normalizeForm(r.soninke), r]));

const expected = [
  ['LOT18-SNK-066', 'faaba-tugunne', 'famille'],
  ['LOT18-SNK-067', 'faaba-xoore', 'famille'],
  ['LOT18-SNK-068', 'maharaba', 'salutations'],
  ['LOT18-SNK-069', 'mba', 'salutations'],
  ['LOT18-SNK-001', 'sallifana', 'religion'],
  ['LOT18-SNK-002', 'saxufo', 'religion'],
  ['LOT18-SNK-003', 'suxufo', 'religion'],
  ['LOT18-SNK-004', 'faajiri', 'religion'],
  ['LOT18-SNK-005', 'sun-xaso', 'religion'],
  ['LOT18-SNK-006', 'annabi', 'religion'],
  ['LOT18-SNK-007', 'aljanna', 'religion'],
  ['LOT18-SNK-008', 'almaami', 'religion'],
  ['LOT18-SNK-009', 'amiina', 'religion'],
  ['LOT18-SNK-011', 'junuubu', 'religion'],
  ['LOT18-SNK-055', 'debere', 'religion'],
];
const candidateById = new Map(lot.map(r => [r.candidate_id, r]));
for (const [id, form, category] of expected) {
  const row = candidateById.get(id);
  assert(row, 'Candidate source missing: ' + id);
  assert.equal(row.soninke, form, 'Candidate form mismatch: ' + id);
  assert.equal(row.categorie_proposee, category, 'Candidate category mismatch: ' + id);
  assert.equal(row.validation_status, 'valide_par_referent', 'Candidate must retain explicit referent validation: ' + form);
  assert(report.includes(id) && report.includes('`' + form + '`'),
    'Follow-up report must trace the source ID and exact form: ' + id);
}
assert.equal(expected.length, 15);
assert.equal(expected.filter(x => x[2] === 'famille').length, 2);
assert.equal(expected.filter(x => x[2] === 'salutations').length, 2);
assert.equal(expected.filter(x => x[2] === 'religion').length, 11);
const halaki = candidateById.get('LOT18-SNK-010');
assert(halaki && halaki.soninke === 'halaki' && halaki.categorie_proposee === 'verbe' &&
  halaki.validation_status === 'valide_par_referent',
  'halaki must stay in the verb track, outside the 15-form thematic count');
assert(report.includes('LOT18-SNK-010') && report.includes('chantier verbal'));

const activeById = new Map(lexicon.map(r => [r.id, r]));
const activeChecks = [
  ['SNK-LEX-1867', 'faabatugunne', 'candidat_dictionnaire_a_verifier'],
  ['SNK-LEX-1868', 'faabaxoore', 'candidat_dictionnaire_a_verifier'],
  ['SNK-LEX-3869', 'nba', 'source_externe_a_verifier;valide_par_referent'],
  ['SNK-LEX-4517', 'soxufo', 'source_externe_a_verifier'],
  ['SNK-LEX-1910', 'fajiri', 'candidat_dictionnaire_a_verifier'],
  ['SNK-LEX-4560', 'sunxaso', 'source_externe_a_verifier'],
  ['SNK-LEX-5512', 'annabinyinme', 'source_externe_a_verifier'],
  ['SNK-LEX-1884', 'faare', 'candidat_dictionnaire_a_verifier'],
  ['SNK-LEX-2905', 'junubu', 'valide_par_referent_linguistique'],
  ['SNK-LEX-2906', 'junubungolle', 'valide_par_referent_linguistique'],
  ['SNK-LEX-0558', 'booli', 'candidat_dictionnaire_a_verifier'],
  ['SNK-LEX-0561', 'boori', 'candidat_dictionnaire_a_verifier'],
  ['SNK-LEX-3232', 'korote', 'valide_par_referent_linguistique'],
];
for (const [id, form, status] of activeChecks) {
  const row = activeById.get(id);
  assert(row, 'Active lexical reference missing: ' + id);
  assert.equal(row.soninke, form, 'Active lexical form mismatch: ' + id);
  assert.equal(row.statut, status, 'Active lexical status mismatch: ' + id);
  assert(report.includes(id) && report.includes(status.split(';')[0]),
    'Report must preserve the exact status of ' + id);
}
const normalize = normalizeForm;
for (const [, form] of expected) {
  const key = normalize(form);
  const external = externalConfirmedByForm.get(key);
  const exactRows = lexicon.filter(r => normalize(r.soninke) === key);
  const variantRows = lexicon.filter(r => String(r.variantes || '').split(/[;,|]/)
    .some(v => normalize(v.trim()) === key));
  if (external && external.validation_status === 'valide_par_referent') {
    assert.equal(exactRows.length, 1,
      'Externally reconciled referent-confirmed form must have exactly one central research record: ' + form);
    assert(exactRows[0].id.startsWith('SNK-RES-') &&
      String(exactRows[0].source || '').includes('candidate_id=' + external.candidate_id) &&
      /a_verifier/.test(exactRows[0].statut || '') &&
      /source_externe_a_verifier/.test(exactRows[0].statut || ''),
      'Externally reconciled form must remain traceable and dialect/source review-only: ' + form);
    assert.equal(variantRows.length, 0,
      'Externally reconciled form must not also be duplicated as a variant: ' + form);
  } else {
    assert.equal(exactRows.length, 0,
      'Unreconciled referent-confirmed candidate must not be duplicated in the central lexicon: ' + form);
    assert.equal(variantRows.length, 0,
      'Unreconciled referent-confirmed candidate must not be duplicated as a variant: ' + form);
  }
}

const l57ByForm = new Map(l57.map(r => [r.soninke, r]));
const confirmed = [
  'baasu', 'baaye', 'taata', 'tugume', 'aliyatiime',
  'aaxi', 'yaxi', 'bucce', 'buccene',
  'baraaje', 'jaabe', 'hadama', 'haawa', 'xarallenme',
];
for (const form of confirmed) {
  const row = l57ByForm.get(form);
  assert(row, 'L57-L70 form missing: ' + form);
  assert.equal(row.validation_status, 'valide_par_referent',
    'L57-L70 validation must remain form-specific: ' + form);
  assert(report.includes('`' + form + '`'),
    'Report must preserve the separately validated L57-L70 form: ' + form);
}
assert.equal(confirmed.length, 14);
console.log('Lexical follow-up audit passed: 15 referent-confirmed forms, 13 separate active status references, 14 L57-L70 validations; no duplicate central promotion.');
