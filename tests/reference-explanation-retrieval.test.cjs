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

  const referenceCorpus = JSON.parse(fs.readFileSync(
    'data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json', 'utf8'
  ));
  assert.equal(referenceCorpus.proverbs.length, 36, 'Les 36 proverbes fournis doivent être conservés');
  for (const proverb of referenceCorpus.proverbs) {
    const context = evaluate('buildLocalCorpusContext(' + JSON.stringify(proverb.french) + ').context');
    assert(context.includes('Soninké: ' + proverb.soninke),
      'Chaque proverbe doit être retrouvable par sa formulation française : ' + proverb.french);
  }
  const suppliedExpression = referenceCorpus.expressions[0];
  const expressionContext = evaluate('buildLocalCorpusContext(' + JSON.stringify(suppliedExpression.soninke) + ').context');
  assert(expressionContext.includes('EXPRESSION ATTESTÉE — TRADUCTION NON FOURNIE'),
    'L’expression transmise sans traduction doit rester explicitement non traduite');
  assert(expressionContext.includes(suppliedExpression.continuation),
    'La suite exacte de l’expression doit être conservée');

  const explanationQuery = 'médire de quelqu’un devant ses proches';
  const explanationContext = evaluate('buildLocalCorpusContext(' + JSON.stringify(explanationQuery) + ').context');
  assert(
    explanationContext.includes('Soninké: Sege tunguro na ñiiñe maxansefe'),
    'Une recherche par explication doit retrouver le proverbe validé correspondant'
  );
  assert(
    explanationContext.includes('Médire de quelqu’un devant ses proches.'),
    'Le contexte doit conserver l’explication d’origine sans la reformuler'
  );

  // Une note d'un enregistrement non-proverbe ne doit pas devenir un sens recherchable.
  evaluate(`state.referenceCorpusRecords.push({
    id: 'benchmark-non-proverb-note',
    type: 'vocabulaire',
    soninke: 'zqrmnonsenseword',
    french: 'objet neutre',
    notes: 'qzáritestexplicationsecrete'
  })`);
  const metadataOnlyQuery = evaluate('buildLocalCorpusContext("qzáritestexplicationsecrete").context');
  assert(
    !metadataOnlyQuery.includes('zqrmnonsenseword'),
    'Une note non explicative de vocabulaire ne doit pas devenir un sens recherchable'
  );
  evaluate('state.referenceCorpusRecords.pop()');

  const directQuery = evaluate('buildLocalCorpusContext("Monter sur la termitière et médire de la terre").context');
  assert(
    directQuery.includes('Soninké: Sege tunguro na ñiiñe maxansefe'),
    'La recherche par traduction française exacte doit rester fonctionnelle'
  );

  console.log('Proverb explanation retrieval tests passed');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
