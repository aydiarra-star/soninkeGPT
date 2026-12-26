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
  }
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\\(\\);\\s*$/, ''), sandbox);

(async () => {
  await vm.runInContext('loadAllData()', sandbox);
  const evaluate = expression => vm.runInContext(expression, sandbox);

  const good = evaluate('buildEnglishLocalFallback("good")');
  const god = evaluate('buildEnglishLocalFallback("God")');
  assert(good.includes('**sire**') || good.includes('**Sire**'),
    'The explicitly validated English gloss good must resolve to sire');
  assert(god.includes('**Alla**'),
    'The explicitly validated English gloss God must resolve to Alla');

  const activeEnglishGlosses = evaluate(`state.entries.filter(entry =>
    String(entry.english || '').trim() &&
    String(entry.statut || '').split(/[;,|]+/).some(status => /^(?:valide_par_referent_linguistique|valide_par_referent|validation_referent_utilisateur)$/i.test(status.trim()))
  ).map(entry => ({ soninke: entry.soninke, english: entry.english }))`);
  assert.equal(activeEnglishGlosses.length, 2,
    'The current source lexicon must expose exactly the two currently validated English glosses');
  assert.deepEqual(
    JSON.parse(JSON.stringify(activeEnglishGlosses)).map(item => [item.soninke, item.english]).sort(),
    [['Alla', 'God'], ['sire', 'good']].sort(),
    'No other English gloss may be treated as validated'
  );

  evaluate(`state.entries.push(
    { soninke: 'fake1', english: 'excellent', statut: 'unconfirmed' },
    { soninke: 'fake2', english: 'great', statut: 'approved' },
    { soninke: 'fake3', english: 'fine', statut: 'valide_par_referent_linguistique;candidat_dictionnaire_a_verifier' },
    { soninke: 'fake4', english: 'nice', statut: 'valide_par_referent_linguistique' }
  )`);
  assert.equal(evaluate('buildEnglishLocalFallback("excellent")'), '',
    'A status containing the substring confirmed must not validate an English gloss');
  assert.equal(evaluate('buildEnglishLocalFallback("great")'), '',
    'The generic English status approved must not validate a gloss');
  assert.equal(evaluate('buildEnglishLocalFallback("fine")'), '',
    'An explicit pending/candidate marker must override a validation token');
  assert(evaluate('buildEnglishLocalFallback("nice")').includes('**fake4**'),
    'A complete exact linguistic validation token must permit a gloss');

  console.log('English gloss attestation guard passed: 2 source glosses, exact status tokens, pending override.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
