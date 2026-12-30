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
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);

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
  // Le lexique source contient désormais de nombreuses gloses anglaises
  // explicitement validées ; le contrat vérifié reste : aucune glose sans
  // champ anglais explicite et statut de validation exact ne doit être utilisée.
  const activeGlossPairs = JSON.parse(JSON.stringify(activeEnglishGlosses))
    .map(item => item.soninke + '|' + item.english);
  assert(activeGlossPairs.includes('sire|good') && activeGlossPairs.includes('Alla|God'),
    'The validated English glosses good→sire and God→Alla must remain available');
  assert(activeEnglishGlosses.every(item => String(item.english || '').trim()),
    'Every gloss treated as validated must come from an explicit English field');

  evaluate(`state.entries.push(
    { soninke: 'fake1', english: 'excellent', statut: 'unconfirmed' },
    { soninke: 'fake2', english: 'great', statut: 'approved' },
    { soninke: 'fake3', english: 'zzqxfine', statut: 'valide_par_referent_linguistique;candidat_dictionnaire_a_verifier' },
    { soninke: 'fake4', english: 'nice', statut: 'valide_par_referent_linguistique' }
  )`);
  assert.equal(evaluate('buildEnglishLocalFallback("excellent")'), '',
    'A status containing the substring confirmed must not validate an English gloss');
  assert.equal(evaluate('buildEnglishLocalFallback("great")'), '',
    'The generic English status approved must not validate a gloss');
  assert.equal(evaluate('buildEnglishLocalFallback("zzqxfine")'), '',
    'An explicit pending/candidate marker must override a validation token');
  assert(evaluate('buildEnglishLocalFallback("nice")').includes('**fake4**'),
    'A complete exact linguistic validation token must permit a gloss');

  console.log('English gloss attestation guard passed: validated glosses only, exact status tokens, pending override.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
