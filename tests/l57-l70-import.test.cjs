const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const csv = fs.readFileSync('data/candidates/lot-l57-l70-2026-12-19.csv', 'utf8');
const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    try {
      const value = fs.readFileSync(url, 'utf8');
      return { ok: true, text: async () => value, json: async () => JSON.parse(value) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

(async () => {
  const rows = evaluate('parseCSV(' + JSON.stringify(csv) + ', ",")');
  assert.equal(rows.length, 138, 'Le lot L57-L70 complet doit être conservé');
  const validated = rows.filter(row => /^valide_par_referent(?:_linguistique)?$/i.test(row.validation_status || ''));
  assert.equal(validated.length, 109, 'Les 109 validations explicites doivent rester distinguées');
  const pending = rows.filter(row => !/^valide_par_referent(?:_linguistique)?$/i.test(row.validation_status || ''));
  assert.equal(pending.length, 29, 'Les lignes non validées doivent rester candidates');

  await evaluate('loadAllData()');
  const entries = evaluate('state.entries');
  const norm = value => evaluate('normalizeWord(' + JSON.stringify(value) + ')');
  for (const row of validated) {
    const found = entries.find(entry =>
      evaluate('normalizeLexicalKey(' + JSON.stringify(entry.soninke) + ')') ===
        evaluate('normalizeLexicalKey(' + JSON.stringify(row.soninke) + ')') &&
      norm(entry.francais) === norm(row.francais)
    );
    assert(found && !found.isCandidate,
      'Une entrée validée L57-L70 doit être chargée comme validée : ' + row.soninke + ' — ' + row.francais);
  }

  for (const [form, gloss] of [
    ['taane', 'Enclume'],
    ['bera', 'Place de village'],
    ['barama', 'Marmite'],
    ['toxono', 'Laisser'],
    ['gacce', 'Honte'],
    ['gaga', 'Vendre'],
    ['xarannaana', 'Étudiant'],
  ]) {
    const exact = evaluate('lookupTerm(' + JSON.stringify(form) + ').exact');
    assert(exact.some(entry => norm(entry.francais).includes(norm(gloss))),
      'Recherche du lot validé manquante : ' + form + ' → ' + gloss);
  }

  const taballe = evaluate("lookupTerm('taballe').exact");
  assert(taballe.some(entry => /Grand tambour de cérémonie/i.test(entry.francais)),
    'Taballe doit conserver son sens d’instrument');
  assert(taballe.some(entry => /même instrument, avec deux usages/i.test(entry.exemple_original || '')),
    'Les deux usages du même instrument doivent rester documentés');

  const tanpi = evaluate("lookupTerm('tanpi').exact").map(entry => norm(entry.francais));
  assert(tanpi.some(value => value.includes('se fatiguer')) && tanpi.some(value => value.includes('être fatigué')),
    'Les deux emplois de tanpi doivent être conservés');

  assert.equal(evaluate("attestationOf('yokke').level"), 'review',
    'Une entrée fournie sans validation explicite doit rester à vérifier');
  assert(entries.some(entry => entry.soninke === 'yokke' && entry.isCandidate),
    'Une entrée non validée doit rester consultable avec son statut candidat');

  console.log('L57-L70 import passed: 138 records, 109 validated, 29 review-only, distinctions preserved.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
