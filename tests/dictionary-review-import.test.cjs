const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const appSource = fs.readFileSync('app.js', 'utf8');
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
vm.runInContext(appSource.replace(/init\\(\\);\\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

(async () => {
  const dictionaryCsv = fs.readFileSync('data/candidates/dictionnaire-soninke-extrait-review-2026-12-22.csv', 'utf8');
  const dictionaryRows = evaluate('parseCSV(' + JSON.stringify(dictionaryCsv) + ', ";")');
  assert.equal(dictionaryRows.length, 28, 'Les 28 fiches lexicales manquantes du dictionnaire doivent être conservées');
  assert.equal(dictionaryRows.filter(row => row.translation_missing === 'false').length, 11);
  assert.equal(dictionaryRows.filter(row => row.translation_missing === 'true').length, 17);
  assert(dictionaryRows.every(row => row.statut === 'candidat_dictionnaire_a_verifier'),
    'Aucune entrée du dictionnaire externe ne doit être promue automatiquement');

  const collisionCsv = fs.readFileSync('data/candidates/document-collisions-review-2026-12-22.csv', 'utf8');
  const collisionRows = evaluate('parseCSV(' + JSON.stringify(collisionCsv) + ', ";")');
  assert.equal(collisionRows.length, 293, 'Les 293 collisions du document doivent être conservées');
  assert(collisionRows.every(row => row.statut === 'candidat_document_a_arbitrer'),
    'Toutes les collisions doivent rester en arbitrage');

  await evaluate('loadAllData()');
  const entries = evaluate('state.entries');
  const dictionaryEntries = entries.filter(entry => String(entry.source || '').startsWith('Dictionnaire soninké.docx — extrait à comparer'));
  const collisionEntries = entries.filter(entry => String(entry.source || '').includes('collision à arbitrer'));
  assert.equal(dictionaryEntries.length, 28, 'Les 28 fiches du dictionnaire doivent être indexées');
  assert.equal(collisionEntries.length, 293, 'Les 293 propositions de collision doivent être indexées');
  assert(dictionaryEntries.every(entry => entry.isCandidate && entry.statut === 'candidat_dictionnaire_a_verifier'));
  assert(collisionEntries.every(entry => entry.isCandidate && entry.statut === 'candidat_document_a_arbitrer'));

  const lella = evaluate("lookupTerm('Lella').exact");
  assert(lella.some(entry => entry.francais === "Bonjour (l'après-midi)" &&
    entry.statut === 'candidat_document_a_arbitrer' &&
    entry.existingGloss && /bonsoir/i.test(entry.existingGloss)),
    'Lella doit exposer la glose documentaire et conserver séparément la glose lexicale existante');

  const baaga = evaluate("lookupTerm('baaga').exact");
  assert(baaga.some(entry => entry.francais === 'margouillat, lézard' &&
    entry.statut === 'candidat_dictionnaire_a_verifier'),
    'Baaga doit rester retrouvable avec la glose extraite de la source et le statut candidat');

  const bereti = evaluate("lookupTerm('bereti').exact");
  assert(bereti.some(entry => entry.translationMissing === true && entry.isCandidate),
    'Bereti doit rester recherchable sans traduction inventée');
  const beretiBullet = evaluate("formatEntryBullet(lookupTerm('bereti').exact.find(entry => entry.translationMissing))");
  assert(/TRADUCTION NON FOURNIE/.test(beretiBullet),
    'Une entrée sans glose doit afficher explicitement traduction non fournie');

  const bajo = evaluate("lookupTerm('bajo').exact").filter(entry => entry.sourceLemma);
  assert.equal(bajo.length, 3, 'Les trois sens de bajo1/bajo2/bajo3 doivent rester distincts');
  assert.deepEqual(bajo.map(entry => entry.sourceLemma).sort(), ['bajo1', 'bajo2', 'bajo3']);

  const lellaContext = evaluate("buildLocalCorpusContext('Lella')");
  assert(/à vérifier/i.test(lellaContext.context),
    'La réponse locale doit signaler que la glose documentaire de Lella reste à arbitrer');

  console.log('Dictionary review passed: 28 source candidates, 293 collision candidates, untranslated forms preserved, no automatic promotion.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
