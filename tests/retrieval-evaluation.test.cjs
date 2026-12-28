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
    assert(exact.some(entry => entry.soninke === item.soninke && entry.francais.includes(item.french)),
      'Rappel soninké→français manqué pour ' + item.id + ' (' + item.soninke + ' → ' + item.french + ')');
    soninkeToFrench++;
  }
  const taSenses = evaluate('lookupTerm("Ta").exact').map(entry => entry.francais);
  assert(taSenses.includes("Membre inférieur, jambe + pied") && taSenses.includes("Une fois"),
    "Les deux sens validés de Ta doivent rester consultables");
  const tangi = evaluate('lookupTerm("Tangi").exact').find(entry => entry.francais.toLocaleLowerCase("fr") === "pêcher");
  assert(tangi && !tangi.isCandidate && /valide_par_referent(?:_linguistique)?/.test(tangi.statut),
    "La validation de Tangi doit promouvoir le même sens candidat sans le perdre");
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
  assert(candidatePhrase.includes('Validation: à vérifier'),
    'Une phrase issue d’une source non revalidée doit conserver un statut candidat sans exposer sa provenance');

  const childPhrase = evaluate('buildLocalCorpusContext("Le chien a mordu l’enfant").context');
  const childPhraseFolded = childPhrase.toLocaleLowerCase("fr");
  for (const expected of [
    "Soninké: wulle", "Français: chien",
    "Soninké: lemine", "Français: enfant",
    "Soninké: qinyi", "Soninké: xiɲindi", "Soninké: xiɲi", "Variantes: qiɲi",
  ]) {
    assert(childPhraseFolded.includes(expected.toLocaleLowerCase("fr")),
      'La phrase complète doit rappeler chaque élément lexical présent, sans imposer la casse de la graphie source : ' + expected);
  }
  assert(childPhrase.includes("Validation: à vérifier"),
    "Les formes de « mordre » doivent conserver leur statut à vérifier dans le contexte");

  const parsedBite = evaluate('parseFrenchStructure("Le chien a mordu les enfants")');
  assert(parsedBite && parsedBite.verbEntry,
    "Le participe passé irrégulier « mordu » doit être reconnu comme le verbe lexical « mordre » par l'analyse grammaticale");
  assert(parsedBite.subjectEntry && /chien/i.test(parsedBite.subjectEntry.francais),
    "Le sujet « le chien » doit être conservé dans la structure analysée");
  assert(parsedBite.objectEntry && /enfant/i.test(parsedBite.objectEntry.francais),
    "Le complément pluriel « les enfants » doit retrouver son entrée lexicale au singulier");
  const composedBite = evaluate('composeSoninkeTranslation(parseFrenchStructure("Le chien a mordu les enfants"))');
  assert(composedBite && composedBite.sentence,
    "Le moteur doit tenter une phrase composée avec les mots lexicaux reconnus");
  assert(/wulle/i.test(composedBite.sentence) && /lemine|komo/i.test(composedBite.sentence),
    "La composition doit conserver le sujet et l'objet demandés. Diagnostic: " + JSON.stringify({ sentence: composedBite && composedBite.sentence, subject: parsedBite.subjectEntry && { soninke: parsedBite.subjectEntry.soninke, francais: parsedBite.subjectEntry.francais }, object: parsedBite.objectEntry && { soninke: parsedBite.objectEntry.soninke, francais: parsedBite.objectEntry.francais }, verb: parsedBite.verbEntry && { soninke: parsedBite.verbEntry.soninke, francais: parsedBite.verbEntry.francais }, tense: parsedBite.tense }));
  assert(/qinyi|xiɲindi|xiɲi/i.test(composedBite.sentence),
    "La composition doit réutiliser un verbe disponible correspondant à « mordre »");
  assert((composedBite.notes || []).some(note => /statut|vérifi|confirmer/i.test(note)),
    "Une forme verbale candidate doit conserver son avertissement de validation");

  const pluralChildrenPhrase = evaluate('buildLocalCorpusContext("Le chien a mordu les enfants").context');
  const pluralChildrenFolded = pluralChildrenPhrase.toLocaleLowerCase("fr");
  assert(pluralChildrenFolded.includes("soninké: lemine") || pluralChildrenFolded.includes("soninké: komo"),
    "Le pluriel français « enfants » doit retrouver au moins une entrée lexicale de « enfant » sans changer son statut");
  assert(pluralChildrenPhrase.includes("Validation: à vérifier") ||
    pluralChildrenPhrase.includes("Validation: validé par le référent"),
    "Le rappel du pluriel doit conserver le statut documentaire de chaque forme");
  const morduForms = evaluate('buildLocalCorpusContext("mordu").context');
  assert(morduForms.includes("Soninké: qinyi") && morduForms.includes("Soninké: xiɲi"),
    "Le participe passé irrégulier « mordu » doit retrouver les entrées dont le lemme est « mordre »");
  const followUp = evaluate('buildLocalCorpusContext("Pourquoi as-tu ignoré le mot enfant dans la première phrase ?").context');
  assert(followUp.includes("Soninké: lemine"),
    'Une question de suivi contenant « enfant » doit retrouver la même entrée du corpus');
  console.log('Retrieval benchmark passed: ' + frenchToSoninke + ' French→Soninke + ' +
    soninkeToFrench + ' Soninke→French + 4 short-query routing + grammar + candidate abstention');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
