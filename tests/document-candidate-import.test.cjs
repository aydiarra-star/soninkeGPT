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
  assert.equal(rows.length, 489, 'Les 485 fiches extraites, la troisième devinette et les trois proverbes restaurés doivent être conservés');
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length, 'Les identifiants documentaires doivent être uniques');
  assert(rows.every(row => /candidat_document_a_verifier/.test(row.statut)),
    'Aucune entrée documentaire ne doit être promue automatiquement');
  assert.equal(rows.filter(row => row.categorie === 'expression_devinette').length, 3,
    'Les trois devinettes du document doivent être présentes');
  const restoredProverbs = rows.filter(row => /^DOC18-048[789]$/.test(row.id));
  assert.equal(restoredProverbs.length, 3, 'Les trois proverbes documentaires restaurés doivent être présents');
  assert(restoredProverbs.every(row => row.categorie === 'expression_proverbe' && /candidat_document_a_verifier/.test(row.statut)),
    'Les trois proverbes restaurés doivent rester candidats à vérifier');
  assert.equal(rows.filter(row => row.categorie === 'expression_proverbe').length, 32,
    'Les 32 proverbes/citations uniques des pages 18 et 22 doivent être conservés');
  for (const [id, soninke, francais] of [
    ['DOC18-0487', 'Yaali wo sere be ga nti tappe mulla, manne xa na nwalla kaccingolli tiŋeye ya', "Celui qui n'aime pas les nœuds de corde ne doit pas porter un sac de nœuds"],
    ['DOC18-0488', 'Soron ñan xawa tini an da nwujamu, xa nñinme ma xawa tini du da nwujamu', 'Ce sont les autres qui doivent te dire bonjour, non toi-même'],
    ['DOC18-0489', "Sere d'i faaba taaxu bere baane kanma, ken lanti an faaba ñaana njoota", "S'asseoir avec son père à la même place ne fait pas de lui son égal"],
  ]) {
    const row = rows.find(item => item.id === id);
    assert(row, 'Le proverbe source doit être restauré : ' + id);
    assert.equal(row.soninke, soninke);
    assert.equal(row.francais, francais);
  }

  const riddle = rows.find(row => row.id === 'DOC18-0486');
  assert.equal(riddle.soninke, "N d'in sin wurundi n'a wurundi, n ma a taabatten wari. Ken wure ni mani yi ?");
  assert.equal(riddle.francais, 'Une sueur (futten)');

  const audioQueueCsv = fs.readFileSync('data/source/audio-queue-mots-document-2026-12-18.csv', 'utf8');
  const audioQueueRows = evaluate('parseCSV(' + JSON.stringify(audioQueueCsv) + ', ";")');
  assert.equal(audioQueueRows.length, 489, 'La file audio doit couvrir les 489 fiches documentaires');
  for (const id of ['DOC18-0486', 'DOC18-0487', 'DOC18-0488', 'DOC18-0489']) {
    const row = rows.find(item => item.id === id);
    const queuedAudio = audioQueueRows.find(item => item.soninke === row.soninke);
    assert(queuedAudio && queuedAudio.validation_audio === 'non_valide',
      'Chaque devinette/proverbe restauré doit entrer dans la file audio sans validation automatique : ' + id);
    assert.equal(queuedAudio.audio_path, '',
      'Aucun audio approximatif ou synthétique ne doit être associé avant enregistrement et validation humaine : ' + id);
  }

  const regionalCsv = fs.readFileSync('data/source/variantes-regionales-validees-2026-12-19.csv', 'utf8');
  const regionalRows = evaluate('parseCSV(' + JSON.stringify(regionalCsv) + ', ";")');
  assert.equal(regionalRows.length, 6, 'Les six paires régionales confirmées doivent être conservées');
  assert(regionalRows.every(row => row.statut === 'valide_par_referent_linguistique'),
    'Les variantes régionales confirmées doivent conserver leur statut explicite');

  const collisionCsv = fs.readFileSync('data/reports/triage-collisions-mots-document-2026-12-18.csv', 'utf8');
  const collisionRows = evaluate('parseCSV(' + JSON.stringify(collisionCsv) + ', ";")');
  assert.equal(collisionRows.length, 293, 'Les 293 collisions document/lexique doivent rester conservées dans le registre d’arbitrage');
  assert.equal(new Set(collisionRows.map(row => row.soninke)).size, 286,
    'Les sept formes répétées du registre doivent rester distinctes par leur ligne source');

  await evaluate('loadAllData()');
  const loadedCollisions = evaluate('state.documentCollisionRecords');
  assert.equal(loadedCollisions.length, 293, 'Les 293 collisions doivent être chargées dans le registre consultable');
  assert.equal(loadedCollisions[0].soninke, 'Lella');
  assert.equal(loadedCollisions[0].francais_document, "Bonjour (l'après-midi)");
  assert(loadedCollisions[0].francais_lexique.includes("bonsoir"),
    'La glose actuelle du lexique doit rester visible à côté de la glose documentaire');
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
  const proverbQuery = "Yaali wo sere be ga nti tappe mulla, manne xa na nwalla kaccingolli tiŋeye ya";
  const proverbMatches = evaluate('lookupTerm(' + JSON.stringify(proverbQuery) + ').exact');
  assert(proverbMatches.some(entry => entry.soninke === proverbQuery && /candidat_document_a_verifier/.test(entry.statut)),
    'Le proverbe restauré doit être retrouvable par sa forme exacte sans être promu');
  const proverbFrench = "Celui qui n'aime pas les nœuds de corde ne doit pas porter un sac de nœuds";
  assert(evaluate('lookupTerm(' + JSON.stringify(proverbFrench) + ').exact')
    .some(entry => entry.soninke === proverbQuery),
    'Le proverbe restauré doit être retrouvable par son explication française');
  const display = evaluate("formatEntryBullet(lookupTerm('faŋŋume').exact.find(entry => entry.soninke === 'faŋŋume'))");
  assert(/à vérifier|sens à confirmer/.test(display), 'L’affichage doit signaler explicitement la vérification requise, avec le libellé public simplifié autorisé.');
  console.log('Document import passed: 489 candidate records, 32 proverbs/citations, 3 riddles, searchable index, and review-only attestation.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
