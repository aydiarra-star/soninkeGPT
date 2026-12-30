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

const base = parseCSV(fs.readFileSync('data/source/lexique-soninke-fr-base.csv', 'utf8'));
const research = parseCSV(fs.readFileSync('data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv', 'utf8'));
const attestations = parseCSV(fs.readFileSync('data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv', 'utf8'));

assert(base.length >= 6100, 'Le référentiel central doit contenir les nouveaux enregistrements intégrés');
const idsInCentralSource = new Set(base.flatMap(row => String(row.source || '').match(/(?:RES|ETHNO)-\d{3,4}/g) || []));
const expectedIds = [...research, ...attestations].map(row => row.candidate_id);
assert.equal(expectedIds.length, 475, 'Les deux registres doivent conserver leurs 475 attestations');
for (const id of expectedIds) {
  assert(idsInCentralSource.has(id), 'La provenance du registre doit être présente dans le lexique central : ' + id);
}

const researchRows = base.filter(row => /^SNK-(?:ETH|RES)-\d+$/.test(row.id));
assert(researchRows.length >= 420, 'Les entrées documentaires et attestations doivent être intégrées au lexique central');
const documentedNoGlossIds = new Set(['SNK-RES-0435', 'SNK-RES-0441']);
const noGlossRows = researchRows.filter(row => !row.english);
assert.deepEqual(
  noGlossRows.map(row => row.id).sort(),
  [...documentedNoGlossIds].sort(),
  'Seules les formes dont le sens n’est pas établi peuvent rester sans glose anglaise'
);
assert(researchRows.every(row => row.source && row.statut &&
  (row.english || (
    documentedNoGlossIds.has(row.id) &&
    !row.francais &&
    /sens non établi|Synonymie non confirmée/i.test(row.definition)
  ))),
  'Chaque ligne intégrée conserve provenance, statut et anglais, sauf les deux formes explicitement sans sens établi');

const cardinalById = new Map(base.map(row => [row.id, row]));
const cardinalExpected = {
  'SNK-LEX-0800': { form: 'fillo', variant: 'Filli', english: 'two' },
  'SNK-LEX-0696': { form: 'sikko', variant: 'Sikki', english: 'three' },
  'SNK-LEX-0801': { form: 'naxato', variant: 'Naxati', english: 'four' },
  'SNK-LEX-0802': { form: 'karago', variant: 'Karagi', english: 'five' },
  'SNK-LEX-0923': { form: 'tanmu', variant: 'tanmi', english: 'ten' },
  'SNK-LEX-0924': { form: 'tanpille', variant: 'tanfille', english: 'twenty' },
  'SNK-LEX-0932': { form: 'kame', variant: 'keme', english: 'one hundred' },
  'SNK-LEX-0948': { form: 'tannaxate', english: 'forty' },
  'SNK-LEX-0928': { form: 'tandume', english: 'sixty' },
};
for (const [id, expected] of Object.entries(cardinalExpected)) {
  const row = cardinalById.get(id);
  assert(row, 'Le nombre cardinal validé doit rester dans le lexique : ' + id);
  assert.equal(row.soninke.toLowerCase(), expected.form);
  assert.equal(row.statut, 'valide_par_referent');
  assert.equal(row.english, expected.english);
  if (expected.variant) {
    assert(String(row.variantes).split(/[;,|]/).map(value => value.trim().toLowerCase()).includes(expected.variant.toLowerCase()),
      'La variante cardinale validée doit rester recherchable : ' + expected.variant);
  }
}
for (const [id, form, french, english] of [
  ['SNK-LEX-9030', 'kamo filli', 'deux cents', 'two hundred'],
  ['SNK-LEX-9031', 'wujune', 'mille', 'one thousand'],
]) {
  const row = cardinalById.get(id);
  assert(row, 'Le nombre cardinal manquant doit être intégré : ' + form);
  assert.equal(row.soninke, form);
  assert.equal(row.francais, french);
  assert.equal(row.english, english);
  assert.equal(row.statut, 'valide_par_referent');
}
const baane = cardinalById.get('SNK-LEX-0246');
assert(baane && baane.statut === 'valide_par_referent' && /one/i.test(baane.english),
  'Baane conserve son sens quantitatif validé sans écrasement par une glose simplifiée');

const gelle = base.filter(row => row.soninke === 'gelle');
const gelleAccent = base.filter(row => row.soninke === 'gellé');
assert(gelle.some(row => /doum/i.test(row.francais)), 'gelle sans accent conserve son sens existant');
assert(gelleAccent.some(row => /nom.*plante.*non identifi/i.test(row.francais)), 'gellé reste une entrée distincte à clarifier');

const kiyeResearch = base.filter(row => row.soninke === 'kiye' && /RES-/.test(row.source));
assert(kiyeResearch.length >= 2, 'Les deux sens documentaires de kiye doivent rester distincts');

console.log('Central lexical integration passed: ' + base.length + ' rows; all 475 source records represented.');
