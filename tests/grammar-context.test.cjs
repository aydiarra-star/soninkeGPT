const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('app.js', 'utf8');
const grammarYaml = fs.readFileSync('data/grammaire/soninke.yaml', 'utf8');
assert(grammarYaml.includes('particule: false      # formes directement confirmées : N da, An da, A da, O da, Xa da, I da'),
  'La construction da confirmée ne doit pas ajouter les particules des autres paradigmes.');
assert(grammarYaml.includes('particule_verbe: false # exemples confirmés sans particule ajoutée au verbe après'),
  'Le verbe après l’objet doit conserver la forme attestée sans particule ajoutée.');
assert(grammarYaml.includes('personnes: [n, an, a, o, xa, i]'),
  'Seule la série diminutive directement confirmée doit être générée pour da.');
assert(grammarYaml.includes("l'apostrophe n'est pas obligatoire dans la variante fournie « n'da »"),
  'La graphie avec apostrophe doit rester facultative pour la variante validée.');
const grammarRetrieval = JSON.parse(fs.readFileSync('data/grammaire/grammar-retrieval.json', 'utf8'));
const daRule = grammarRetrieval.rules.find(rule => rule.id === 'past-object');
assert(daRule.examples.includes('N da maro yiga') && daRule.examples.includes("n'da maro yiga"),
  'La forme de référence et la variante avec apostrophe doivent être retrouvables.');
assert(daRule.facts.some(fact => fact.includes('maaro') && fact.includes('maaron')),
  'La nuance documentaire maro/maaro et maaron doit être conservée sans réécriture automatique.');
const sandbox = {
  console, document: { querySelector: () => null, querySelectorAll: () => [] }, window: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => { try { const content = fs.readFileSync(url, 'utf8'); return { ok: true, text: async () => content, json: async () => JSON.parse(content) }; } catch { return { ok: false, text: async () => '' }; } }
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
(async () => {
  await vm.runInContext('loadAllData()', sandbox);
  const evaluate = expression => vm.runInContext(expression, sandbox);
  assert.equal(evaluate('state.grammarRules.length'), 13, 'Les treize groupes grammaticaux projetés depuis soninke.yaml doivent être chargés');
  const pronouns = evaluate("buildLocalCorpusContext('Explique les pronoms personnels').context");
  assert(pronouns.includes('Séries de pronoms personnels') && pronouns.includes('nke (1sg)') && pronouns.includes('i (3pl)'));
  const particles = evaluate("buildLocalCorpusContext('Comment fonctionne la particule avant le verbe ?').context");
  assert(particles.includes('Particules liées au sujet') && particles.includes("ŋ'") && particles.includes("n'") && particles.includes('n, p et l restent à confirmer'));
  const future = evaluate("buildLocalCorpusContext('Comment former le futur proche en soninké ?').context");
  assert(future.includes('Futur proche') && future.includes('yi rini'));
  const distant = evaluate("buildLocalCorpusContext('Explique le futur lointain').context");
  assert(distant.includes('Futur lointain') && distant.includes('rini'));
  const pastObject = evaluate("buildLocalCorpusContext('Comment exprimer le passé avec un objet ?').context");
  assert(pastObject.includes('Passé avec objet') && pastObject.includes('di') && pastObject.includes('da'));
  const daParadigm = evaluate("buildLocalCorpusContext('Explique la conjugaison de da au passé transitif').context");
  for (const form of ['N da', 'An da', 'A da', 'O da', 'Xa da', 'I da']) {
    assert(daParadigm.includes(form), `Le paradigme confirmé doit contenir ${form}`);
  }
  assert(daParadigm.includes('N da maro yiga') && daParadigm.includes('I da maro yiga'));
  assert(daParadigm.includes('pas un verbe autonome') || daParadigm.includes('pas un verbe'));
  const imperative = evaluate("buildLocalCorpusContext('Comment faire un impératif négatif au pluriel ?').context");
  assert(imperative.includes('Impératif') && imperative.includes('maxa') && imperative.includes('xa guiri'));

  const futureNegation = evaluate("buildLocalCorpusContext('Comment former la négation du futur proche ?').context");
  assert(futureNegation.includes('Négation verbale') && futureNegation.includes("n'ti rini") && futureNegation.includes("n'taxa rini"));
  const request = evaluate("buildLocalCorpusContext('Comment exprimer une demande avec un objet ?').context");
  assert(request.includes('Demande avec le marqueur na') && request.includes('a na maro n\'yiga'));
  const imminent = evaluate("buildLocalCorpusContext('Comment exprimer une action sur le point de commencer ?').context");
  assert(imminent.includes('Action imminente') && imminent.includes('nke fayi rini daga'));

  const negativeFuture = evaluate("buildLocalCorpusContext('Comment exprimer le futur proche à la forme négative ?').context");
  assert(negativeFuture.includes('Futur proche') && negativeFuture.includes('Négation verbale'),
    'Une paraphrase au féminin doit retrouver futur proche et négation');
  const requestParaphrase = evaluate("buildLocalCorpusContext('Peux-tu formuler une requête avec un complément ?').context");
  assert(requestParaphrase.includes('Demande avec le marqueur na'),
    'Une paraphrase avec requête et complément doit retrouver la construction avec na');
  const imminentParaphrase = evaluate("buildLocalCorpusContext('Quelle construction exprime une action qui va débuter ?').context");
  assert(imminentParaphrase.includes('Action imminente'),
    'Une paraphrase avec débuter doit retrouver la construction imminente');
  const irrelevant = evaluate("buildLocalCorpusContext('bonjour').context");
  assert(!irrelevant.includes('RÈGLE GRAMMATICALE INDEXÉE'));
  assert(evaluate("buildLocalCorpusContext('pronoms').sources.length <= 10"));
  console.log('Grammar context retrieval tests passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
