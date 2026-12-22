const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const csv = fs.readFileSync('data/candidates/document-2026-12-18.csv', 'utf8');
const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    try {
      const value = fs.readFileSync(url, 'utf8');
      return { ok: true, text: async () => value, json: async () => JSON.parse(value) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

(async () => {
  const rows = evaluate('parseCSV(' + JSON.stringify(csv) + ', ";")');
  assert.equal(rows.length, 486, 'Les 485 entrées documentaires et la troisième devinette doivent être conservées');
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length, 'Les identifiants documentaires doivent être uniques');
  assert(rows.every(row => /candidat_document_a_verifier/.test(row.statut)),
    'Aucune entrée documentaire ne doit être promue automatiquement');
  assert.equal(rows.filter(row => row.categorie === 'expression_devinette').length, 3,
    'Les trois devinettes du document doivent être présentes');
  const riddle = rows.find(row => row.id === 'DOC18-0486');
  assert.equal(riddle.soninke, "N d'in sin wurundi n'a wurundi, n ma a taabatten wari. Ken wure ni mani yi ?");
  assert.equal(riddle.francais, 'Une sueur (futten)');

  const regionalCsv = fs.readFileSync('data/source/variantes-regionales-validees-2026-12-19.csv', 'utf8');
  const regionalRows = evaluate('parseCSV(' + JSON.stringify(regionalCsv) + ', ";")');
  assert.equal(regionalRows.length, 6, 'Les six paires régionales confirmées doivent être conservées');
  assert(regionalRows.every(row => row.statut === 'valide_par_referent_linguistique'),
    'Les variantes régionales confirmées doivent conserver leur statut explicite');

  await evaluate('loadAllData()');
  for (const row of regionalRows) {
    const variant = String(row.variantes || '').split(/[;,|]/)[0].trim();
    const matches = evaluate('lookupTerm(' + JSON.stringify(variant) + ').exact');
    assert(matches.some(entry => entry.soninke === row.soninke),
      'La variante régionale doit être recherchable : ' + variant);
    assert(['referent', 'reference'].includes(evaluate('attestationOf(' + JSON.stringify(variant) + ').level')),
      'La variante explicitement confirmée doit être attestée : ' + variant);
  }
  assert(evaluate('lookupTerm("apprenti").exact').some(entry => entry.soninke === 'xarallenma'),
    'Les gloses françaises explicitement fournies doivent être recherchables');
  const entries = evaluate('state.entries');
  for (const row of rows) {
    const result = evaluate('lookupTerm(' + JSON.stringify(row.soninke) + ').exact');
    assert(result.length > 0,
      'Chaque forme du document doit être retrouvable par sa graphie exacte : ' + row.soninke);
  }
  const searchable = entries.filter(entry => String(entry.source || '').startsWith('Mots soninké.docx — '));
  assert(searchable.length >= 400, 'Les candidats du document doivent être chargés dans l’index applicatif');
  assert(searchable.some(entry => entry.soninke === 'faŋŋume'),
    'Un mot documentaire distinct doit être retrouvable');
  assert.equal(evaluate("attestationOf('faŋŋume').level"), 'review',
    'Un mot documentaire non confirmé doit rester au statut à vérifier');
  const faŋŋume = evaluate("lookupTerm('faŋŋume').exact");
  assert(faŋŋume.some(entry => entry.soninke === 'faŋŋume' && /candidat_document_a_verifier/.test(entry.statut)),
    'La recherche exacte doit exposer le statut candidat');
  assert.equal(evaluate("attestationOf(\"N d'in sin wurundi n'a wurundi, n ma a taabatten wari. Ken wure ni mani yi ?\").level"), 'review',
    'La troisième devinette restaurée doit rester candidate');
  const display = evaluate("formatEntryBullet(lookupTerm('faŋŋume').exact.find(entry => entry.soninke === 'faŋŋume'))");
  assert(/à vérifier/.test(display), 'L’affichage doit signaler explicitement la vérification requise');
  console.log('Document import passed: 486 candidate records, 3 riddles, searchable index, and review-only attestation.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
