const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const fixture = JSON.parse(fs.readFileSync('tests/fixtures/retrieval-evaluation-v1.json', 'utf8'));
const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    try {
      const content = fs.readFileSync(url, 'utf8');
      return { ok: true, text: async () => content, json: async () => JSON.parse(content) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);
const lexicalKey = value => evaluate('normalizeLexicalKey(' + JSON.stringify(value) + ')');

(async () => {
  await evaluate('loadAllData()');
  let frenchToSoninke = 0;
  let soninkeToFrench = 0;
  for (const item of fixture.cases) {
    const frenchContext = evaluate('buildLocalCorpusContext(' + JSON.stringify(item.french) + ').context');
    assert(frenchContext.includes('Soninké: ' + item.soninke),
      'Rappel français→soninké manqué pour ' + item.id + ' (' + item.french + ' → ' + item.soninke + ')');
    frenchToSoninke++;
    const exact = evaluate('lookupTerm(' + JSON.stringify(item.soninke) + ').exact');
    assert(exact.some(entry => lexicalKey(entry.soninke) === lexicalKey(item.soninke) && entry.francais.includes(item.french)),
      'Rappel soninké→français manqué pour ' + item.id + ' (' + item.soninke + ' → ' + item.french + ')');
    soninkeToFrench++;
  }
  const taSenses = evaluate('lookupTerm("Ta").exact').map(entry => entry.francais);
  assert(taSenses.includes("Membre inférieur, jambe + pied") && taSenses.includes("Une fois"),
    "Les deux sens validés de Ta doivent rester consultables");
  const tangi = evaluate('lookupTerm("Tangi").exact').find(entry => entry.francais.toLocaleLowerCase("fr") === "pêcher");
  assert(tangi && !tangi.isCandidate && /valide_par_referent_linguistique/.test(tangi.statut),
    "La validation de Tangi doit promouvoir le même sens candidat sans le perdre");
  const twSourceRows = evaluate('parseCSV(' + JSON.stringify(fs.readFileSync("data/source/lexique-soninke-fr-base.csv", "utf8")) + ', ";")')
    .filter(row => String(row.source || "").includes("Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22"));
  assert.equal(twSourceRows.length, 123, "Les 123 contributions T–W doivent rester traçables dans le lexique");
  const twRowsWithGloss = twSourceRows.filter(row => String(row.francais || "").trim());
  assert.equal(twRowsWithGloss.length, 122, "Seules 122 entrées T–W ont une glose fournie");
  for (const row of twRowsWithGloss) {
    const exact = evaluate('lookupTerm(' + JSON.stringify(row.soninke) + ').exact');
    assert(exact.some(result => result.francais === row.francais),
      "La forme soninkée T–W doit retrouver son sens validé : " + row.id + " (" + row.soninke + " → " + row.francais + ")");
  }
  for (const query of ['visage', 'Giya', 'baobab', 'kiide']) {
    assert.equal(evaluate('inferConversationalMode(' + JSON.stringify(query) + ')'), 'general',
      'Une requête courte doit accéder au mode conversationnel : ' + query);
    assert.equal(evaluate('shouldUseConversationalApi(' + JSON.stringify(query) + ')'), true,
      'Une requête courte ne doit pas être bloquée au moteur local : ' + query);
  }

  for (const query of ['', '   ']) {
    assert.equal(evaluate('inferConversationalMode(' + JSON.stringify(query) + ')'), null,
      'Une requête vide ne doit pas être routée vers le modèle');
    assert.equal(evaluate('shouldUseConversationalApi(' + JSON.stringify(query) + ')'), false,
      'Une requête vide ne doit pas déclencher un appel API inutile');
  }
  const grammar = evaluate('buildLocalCorpusContext("Explique les pronoms personnels").context');
  assert(grammar.includes('Séries de pronoms personnels'),
    'La question sur les pronoms doit retrouver la règle grammaticale indexée');
  assert(grammar.includes('Série longue') || grammar.includes('série longue'),
    'Le contexte doit inclure les faits grammaticaux, pas seulement le titre');
  const candidatePhrase = evaluate('buildLocalCorpusContext("Tu as mangé le riz").context');
  assert(candidatePhrase.includes('source not independently revalidated'),
    'Une phrase issue d’une source non revalidée doit conserver son statut candidat dans le contexte interne');
  console.log('Retrieval benchmark passed: ' + frenchToSoninke + ' French→Soninke + ' +
    soninkeToFrench + ' Soninke→French + 4 short-query routing + grammar + candidate abstention');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
