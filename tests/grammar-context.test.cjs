const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    try {
      const content = fs.readFileSync(url, 'utf8');
      return {
        ok: true,
        text: async () => content,
        json: async () => JSON.parse(content)
      };
    } catch {
      return { ok: false, text: async () => '' };
    }
  }
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);

(async () => {
  await vm.runInContext('loadAllData()', sandbox);
  const evaluate = expression => vm.runInContext(expression, sandbox);

  assert.equal(evaluate('state.grammarRules.length'), 8,
    'Les huit règles explicitement indexées doivent être chargées');

  const pronouns = evaluate("buildLocalCorpusContext('Explique les pronoms personnels').context");
  console.log('DEBUG pronoun context:', pronouns);
  assert(pronouns.includes('Séries de pronoms personnels'),
    'Une question sur les pronoms doit récupérer la règle correspondante');
  assert(pronouns.includes('nke (1sg)') && pronouns.includes('i (3pl)'),
    'Le contexte doit conserver les deux séries et leurs formes attestées');

  const particles = evaluate("buildLocalCorpusContext('Comment fonctionne la particule avant le verbe ?').context");
  assert(particles.includes('Particules liées au sujet'),
    'Une question sur les particules doit récupérer leur règle');
  assert(particles.includes("ŋ'") && particles.includes("n'" ),
    'Les formes de particules documentées doivent être transmises sans réécriture');

  const future = evaluate("buildLocalCorpusContext('Comment former le futur proche en soninké ?').context");
  assert(future.includes('Futur proche') && future.includes('yi rini'),
    'Une question sur le futur proche doit récupérer le marqueur et sa description');

  const pastObject = evaluate("buildLocalCorpusContext('Comment exprimer le passé avec un objet ?').context");
  assert(pastObject.includes('Passé avec objet') && pastObject.includes('di') && pastObject.includes('da'),
    'La règle du passé avec objet doit conserver ses deux marqueurs indiqués');

  const irrelevant = evaluate("buildLocalCorpusContext('bonjour').context");
  assert(!irrelevant.includes('RÈGLE GRAMMATICALE INDEXÉE'),
    'Une question sans lien grammatical ne doit pas recevoir un bloc de grammaire hors sujet');

  assert(evaluate("buildLocalCorpusContext('pronoms').sources.length <= 10" ),
    'Le nouveau rappel grammatical ne doit pas dépasser le plafond de références API');
  console.log('Grammar context retrieval tests passed');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
