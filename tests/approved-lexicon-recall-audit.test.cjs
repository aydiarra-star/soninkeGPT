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
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

(async () => {
  await evaluate('loadAllData()');

  const audit = evaluate(`(() => {
    const approvedStatus = /^(?:valide_par_referent_linguistique|valide_par_referent|validation_referent_utilisateur)$/i;
    const approved = state.entries.filter(entry =>
      !entry.isCandidate &&
      approvedStatus.test(String(entry.statut || '')) &&
      String(entry.soninke || '').trim()
    );
    // Une ligne par graphie exacte : les homonymes de même graphie sont contrôlés
    // séparément par les tests de sens dédiés, sans gonfler artificiellement le rappel.
    const unique = new Map();
    for (const entry of approved) {
      const key = String(entry.soninke).normalize('NFC').trim().toLocaleLowerCase('fr');
      if (!unique.has(key)) unique.set(key, entry);
    }

    const missing = [];
    for (const [key, entry] of unique) {
      const results = lookupTerm(entry.soninke).exact;
      const found = results.some(result =>
        String(result.soninke || '').normalize('NFC').trim().toLocaleLowerCase('fr') === key &&
        !result.isCandidate &&
        approvedStatus.test(String(result.statut || ''))
      );
      if (!found) missing.push({ id: entry.id || '', soninke: entry.soninke, french: entry.francais || '' });
    }
    return {
      approvedRows: approved.length,
      uniqueApprovedForms: unique.size,
      missingCount: missing.length,
      missing: missing.slice(0, 25)
    };
  })()`);

  assert(audit.approvedRows > 0, 'Le corpus doit charger des entrées explicitement validées');
  assert(audit.uniqueApprovedForms > 0, 'Le banc doit contrôler des graphies validées distinctes');
  assert.equal(
    audit.missingCount,
    0,
    'Chaque graphie lexicale explicitement validée doit être retrouvable par lookupTerm : ' +
      JSON.stringify(audit.missing)
  );

  console.log(
    'Approved lexicon exact-recall audit passed: ' +
    audit.uniqueApprovedForms + ' distinct forms across ' +
    audit.approvedRows + ' validated rows; 0 missing.'
  );
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
