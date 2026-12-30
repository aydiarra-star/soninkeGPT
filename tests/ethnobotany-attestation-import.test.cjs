const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const csvPath = 'data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv';
const csv = fs.readFileSync(csvPath, 'utf8');
const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
  window: { setTimeout },
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    try {
      const value = fs.readFileSync(url, 'utf8');
      return { ok: true, text: async () => value, json: async () => JSON.parse(value) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
  setTimeout,
  clearTimeout,
  AbortController,
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

(async () => {
  const rows = evaluate('parseCSV(' + JSON.stringify(csv) + ', ";")');
  assert.equal(rows.length, 41, 'Le registre doit conserver les 41 attestations directes');
  assert.equal(new Set(rows.map(row => row.candidate_id)).size, rows.length, 'Les identifiants doivent être uniques');
  assert(rows.every(row => ['valide_par_referent', 'a_clarifier', 'a_verifier'].includes(row.statut)), 'Les attestations confirmées et les formes explicitement à clarifier doivent garder leur statut');
  assert.equal(rows.filter(row => row.statut === 'a_clarifier').length, 1, 'Une forme ambiguë doit rester à clarifier');
  assert.equal(rows.filter(row => row.statut === 'a_verifier').length, 1, 'Une identification communautaire doit rester à vérifier');
  assert(rows.every(row => row.soninke && row.francais && row.english), 'Chaque forme consultable doit avoir une glose française et anglaise');

  await evaluate('loadAllData()');
  assert.equal(evaluate('state.ethnoAttestationRecords.length'), 41, 'Le registre doit être chargé par l’application');

  for (const form of ['Diguithié', 'Talake', 'Dudukoro', 'Andiobe', 'Bona', 'Xoxa', 'Dola', 'khamé', 'Bambaghé']) {
    assert(evaluate('lookupTerm(' + JSON.stringify(form) + ').exact').length > 0,
      'La forme attestée doit être recherchable : ' + form);
    assert.equal(evaluate('attestationOf(' + JSON.stringify(form) + ').level'), 'referent',
      'La forme attestée doit garder le statut référent : ' + form);
  }

  for (const form of ['lenburu', 'mollé', 'xande']) {
    const matches = evaluate('lookupTerm(' + JSON.stringify(form) + ').exact').filter(entry => entry.soninke === form);
    assert.equal(matches.length, 1, form + ' doit enrichir son entrée existante sans créer de doublon');
    assert(/Attestation|Validation/.test(matches[0].source),
      form + ' doit conserver la provenance de l’attestation du référent');
  }

  const gelle = evaluate('lookupTerm("gelle").exact').filter(entry => entry.soninke === 'gelle');
  assert(gelle.some(entry => /doum/i.test(entry.francais)),
    'Le sens déjà présent de gelle (sans accent) = doum doit être conservé');
  const gelleAccent = evaluate('lookupTerm("gellé").exact').filter(entry => entry.soninke === 'gellé');
  assert(gelleAccent.some(entry => /nom de plante non identifié/i.test(entry.francais)),
    'gellé doit rester une attestation distincte à clarifier, sans fusion avec gelle');
  assert(gelleAccent.every(entry => entry.isCandidate === true),
    'gellé doit rester candidate tant que son identification n’est pas confirmée');

  const taxaye = evaluate('lookupTerm("taxaye").exact').filter(entry => entry.soninke === 'taxaye');
  assert.equal(taxaye.length, 1, 'taxaye doit enrichir son entrée existante sans créer de doublon');
  assert(/Attestation directe du référent/.test(taxaye[0].source),
    'La validation directe de taxaye doit être rattachée à l’entrée existante');

  const ñambi = evaluate('lookupTerm("ñambi").exact').filter(entry => entry.soninke === 'ñambi');
  assert(ñambi.some(entry => /igname/i.test(entry.francais)), 'ñambi doit garder le sens « igname »');
  assert(ñambi.some(entry => /manioc/i.test(entry.francais)), 'ñambi doit garder séparément le sens « manioc »');

  const diguithie = evaluate('lookupTerm("Diguithié").exact').find(entry => entry.soninke === 'Diguithié');
  assert(/graines.*tubercules|tubercules.*graines/i.test(diguithie.exemple_original),
    'La correspondance locale graines = tubercules doit rester consultable');
  assert(/femmes.*sèchent|femmes.*brûlent/i.test(diguithie.exemple_original),
    'Le procédé traditionnel décrit par le référent doit être conservé');

  assert(evaluate('lookupTerm("Touroumba").exact').some(entry => entry.soninke === 'turunba'),
    'La variante explicitement confirmée Touroumba/turunba doit être recherchable');
  assert(evaluate('lookupTerm("Wayé").exact').some(entry => entry.soninke === 'waayé'),
    'La variante explicitement confirmée Wayé/waayé doit être recherchable');

  assert(!evaluate('lookupTerm("Talaxe").exact').some(entry => entry.soninke === 'Talake'),
    'Talaxe ne doit pas être fusionné avec Talake sans confirmation');
  assert(!evaluate('lookupTerm("xooxa").exact').some(entry => entry.soninke === 'Xoxa'),
    'xooxa ne doit pas être fusionné avec Xoxa sans confirmation');
  console.log('Ethnobotany attestation import passed: 41 searchable referent-confirmed records, preserved homonyms, variants, and Diguithie process.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
