const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('app.js', 'utf8');
let latestCorpusVersion = null;
let reloadCount = 0;
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [], hidden: false, addEventListener: () => {} },
  window: { location: { reload: () => { reloadCount += 1; } }, setInterval: () => 1 },
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    const cleanUrl = String(url).split("?")[0];
    if (cleanUrl === "data/corpus-version.json" && latestCorpusVersion) {
      return { ok: true, text: async () => JSON.stringify(latestCorpusVersion), json: async () => latestCorpusVersion };
    }
    try {
      let content = fs.readFileSync(cleanUrl, "utf8");
      if (cleanUrl === "data/source/lexique-soninke-fr-base.csv") {
        content += "\\nSNK-TEST-NEW;testformzzq;test-only fixture;nom;test_fixture;valide_par_referent_linguistique;;;;;test-only fixture";
      }
      return { ok: true, text: async () => content, json: async () => JSON.parse(content) };
    } catch { return { ok: false, text: async () => "" }; }
  }
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
(async () => {
  await vm.runInContext('loadAllData()', sandbox);
  const evaluate = expression => vm.runInContext(expression, sandbox);
  assert(evaluate("state.entries.some(entry => entry.soninke === 'testformzzq')"),
    'Une nouvelle entrée du fichier lexical doit être chargée automatiquement et intégrée à l’index au démarrage');
  const fixtureContext = evaluate("buildLocalCorpusContext('test-only fixture').context");
  assert(fixtureContext.includes("testformzzq"),
    'Une nouvelle entrée doit être immédiatement exploitable par la recherche conversationnelle après rechargement du corpus');
  latestCorpusVersion = { version: "new-lexicon-version" };
  assert.equal(await evaluate("checkForCorpusUpdates()"), true,
    'Un onglet ouvert doit détecter une nouvelle empreinte de corpus et déclencher le rafraîchissement');
  assert.equal(reloadCount, 1, 'Le rafraîchissement doit être déclenché une seule fois après détection d’une nouvelle version');
  assert.equal(evaluate('state.grammarRules.length'), 11, 'Les onze groupes grammaticaux doivent être chargés');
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
  assert.equal(
    evaluate("inferConversationalMode(\"Aujourd'hui c'est un jour de repos\")"),
    'translation_vocabulary',
    'Une phrase française autonome doit être envoyée au moteur de composition même sans demande explicite de traduction'
  );
  assert.equal(
    evaluate("sentenceToCompose(\"Aujourd'hui c'est un jour de repos\")"),
    "Aujourd'hui c'est un jour de repos",
    'Les phrases commençant par un complément temporel doivent être reconnues'
  );
  const unseenSentence = evaluate('buildLocalCorpusContext("Aujourd'hui c\'est un jour de repos").context');
  assert((unseenSentence.match(/RÈGLE GRAMMATICALE INDEXÉE/g) || []).length >= 6,
    'Une phrase inédite doit transmettre plusieurs exemples grammaticaux au moteur de composition');
  const irrelevant = evaluate("buildLocalCorpusContext('bonjour').context");
  assert(!irrelevant.includes('RÈGLE GRAMMATICALE INDEXÉE'));
  assert(evaluate("buildLocalCorpusContext('pronoms').sources.length <= 10"));
  console.log('Grammar context retrieval tests passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
