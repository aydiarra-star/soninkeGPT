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

const rows = parseCSV(fs.readFileSync('data/source/lexique-soninke-fr-base.csv', 'utf8'));
const byForm = form => rows.filter(row => row.soninke === form);
const fishForms = ['Ñaxe', 'ɲexen', 'nexe', 'fenin', 'ñeexe', 'ɲexe'];

for (const form of fishForms) {
  const matches = byForm(form);
  assert.equal(matches.length, 1, form + ' must have exactly one central entry');
  assert.equal(matches[0].francais.toLowerCase(), 'poisson', form + ' must retain the validated French meaning');
  assert.equal(matches[0].statut, 'valide_par_referent_linguistique', form + ' must retain referent validation');
  assert.equal(matches[0].categorie, 'nom', form + ' must be categorized as a noun');
}

const tooxe = byForm('tooxe');
assert.equal(tooxe.length, 1, 'tooxe must have exactly one central entry');
assert.match(tooxe[0].francais.toLowerCase(), /mal|douleur/, 'Tooxe must mean pain / hurt');
assert.doesNotMatch(tooxe[0].francais.toLowerCase(), /poisson|poison|venin/, 'Tooxe must not retain the erroneous fish/poison senses');
assert.equal(tooxe[0].statut, 'valide_par_referent_linguistique');
assert.match(tooxe[0].exemple_original, /tooxinte nia ni/);
assert.match(tooxe[0].exemple_original, /ça fait mal/);
assert.match(tooxe[0].definition, /piqûre de l’abeille fait mal/);
assert.equal(tooxe[0].english, 'pain; hurt; to hurt', 'English draft must be derived from the validated French gloss');
assert.match(tooxe[0].definition, /pending linguistic review/, 'English gloss must remain explicitly pending linguistic review');
assert.equal(rows.filter(row => row.soninke.toLowerCase() === 'tooxe').length, 1, 'Case-only duplicates of tooxe must be consolidated');
assert.equal(rows.filter(row => row.soninke.toLowerCase() === 'tooxe' && /poisson|poison|venin/i.test(row.francais)).length, 0,
  'No case variant of Tooxe may retain the incorrect fish/poison meanings');

const validatedFishVarieties = [
  ['bakkata', /variété de poisson/i],
  ['boona', /variété de poisson/i],
  ['bapore', /variété de poisson.*capitaine|capitaine/i],
  ['bapoore', /capitaine/i]
];
for (const [form, meaning] of validatedFishVarieties) {
  const matches = byForm(form);
  assert(matches.length >= 1, form + ' must remain searchable in the central lexicon');
  assert(matches.some(row => meaning.test(row.francais)), form + ' must retain its attested fish meaning');
  assert(matches.some(row => ['valide_par_referent', 'valide_par_referent_linguistique'].includes(row.statut)),
    form + ' must retain referent validation');
}
const bisi = byForm('bisi');
assert.equal(bisi.length, 1, 'bisi must remain one fishing-related entry');
assert.match(bisi[0].francais, /filet à fretin|pêcher le fretin/i, 'bisi is fishing gear/action, not a fish species');
const dolla = byForm('dolla');
assert.equal(dolla.length, 1, 'dolla must remain one dictionary candidate');
assert.equal(dolla[0].statut, 'candidat_dictionnaire_a_verifier', 'dolla must not be promoted without referent validation');
assert.match(dolla[0].francais, /20 cm/i, 'dolla must retain its supplied descriptive candidate gloss');

console.log('Fish/Tooxe referent validation passed: 6 generic fish forms plus 4 validated varieties; Tooxe corrected with attested example.');
