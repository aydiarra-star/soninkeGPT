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

  // Les notes descriptives ne sont recherchables que pour les proverbes,
  // où elles contiennent une explication linguistique/culturelle validée.
  evaluate(`state.referenceCorpusRecords.push({
    id: 'benchmark-non-proverb-note',
    type: 'vocabulaire',
    soninke: 'qzáritest-note-fixture',
    french: 'objet neutre fixture',
    notes: 'qzáritest-explication-secrete-fixture'
  })`);
  const metadataOnlyQuery = evaluate('buildLocalCorpusContext("qzáritest-explication-secrete-fixture").context');
  assert(
    !metadataOnlyQuery.includes('qzáritest-note-fixture'),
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
