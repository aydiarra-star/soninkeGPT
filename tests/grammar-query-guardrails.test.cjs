const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const appSource = fs.readFileSync('app.js', 'utf8');
const benchmark = JSON.parse(fs.readFileSync('tests/fixtures/grammar-query-guardrails-v1.json', 'utf8'));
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
  }
};
vm.createContext(sandbox);
vm.runInContext(appSource.replace(/init\(\);\s*$/, ''), sandbox);

(async () => {
  await vm.runInContext('loadAllData()', sandbox);
  const evaluate = expression => vm.runInContext(expression, sandbox);
  assert.equal(evaluate('state.grammarRules.length'), 13, 'Les treize groupes grammaticaux projetés depuis soninke.yaml doivent être chargés');

  let positiveChecks = 0;
  let negativeChecks = 0;
  for (const testCase of benchmark.cases) {
    const context = evaluate('buildLocalCorpusContext(' + JSON.stringify(testCase.query) + ').context');
    assert(context.length <= 24000, '[' + testCase.id + '] le contexte doit respecter le plafond partagé de 24 000 caractères');
    for (const expected of testCase.includes) {
      assert(context.includes(expected), '[' + testCase.id + '] règle attendue absente : ' + expected);
      positiveChecks += 1;
    }
    for (const forbidden of testCase.excludes) {
      assert(!context.includes(forbidden), '[' + testCase.id + '] résultat hors sujet : ' + forbidden);
      negativeChecks += 1;
    }
  }

  const nearFuture = evaluate("buildLocalCorpusContext('Comment former le futur proche ?').context");
  assert(nearFuture.indexOf('Futur proche') < nearFuture.indexOf('Futur lointain'),
    'Le futur proche doit être classé avant le futur lointain pour cette requête');
  const distantFuture = evaluate("buildLocalCorpusContext('Explique le futur lointain').context");
  assert(distantFuture.indexOf('Futur lointain') < distantFuture.indexOf('Futur proche'),
    'Le futur lointain doit être classé avant le futur proche pour cette requête');

  for (const query of ['je', 'pronoms', 'bonjour']) {
    assert.equal(evaluate('inferConversationalMode(' + JSON.stringify(query) + ')'), 'general',
      'Toute requête non vide doit rester accessible au mode conversationnel : ' + query);
  }

  console.log('Linguistic retrieval evaluation passed: ' + benchmark.cases.length +
    ' queries, ' + positiveChecks + ' positive checks, ' + negativeChecks + ' negative checks.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
