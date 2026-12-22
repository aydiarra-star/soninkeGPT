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
  assert.equal(validated.length, 138, 'Les 138 validations explicites doivent rester distinguées');
  const pending = rows.filter(row => !/^valide_par_referent(?:_linguistique)?$/i.test(row.validation_status || ''));
  assert.equal(pending.length, 0, 'Aucune ligne de ce lot explicitement validé ne doit être rétrogradée en candidate');

  await evaluate('loadAllData()');
  const entries = evaluate('state.entries');
  const norm = value => evaluate('normalizeWord(' + JSON.stringify(value) + ')');
  for (const row of validated) {
    const rowGloss = String(row.francais || '').split('(')[0].trim();
    const rowGlossParts = rowGloss.split(/[;,/]/).map(norm).filter(Boolean);
    const found = entries.find(entry => {
      const forms = [entry.soninke, ...String(entry.variantes || '').split(/[;,|]/)];
      const sameForm = forms.some(form =>
        evaluate('normalizeLexicalKey(' + JSON.stringify(form) + ')') ===
        evaluate('normalizeLexicalKey(' + JSON.stringify(row.soninke) + ')')
      );
      const glosses = [
        entry.francais,
        ...String(entry.synonymes_fr || '').split(/[;,|]/),
      ].map(norm).filter(Boolean);
      const sameGloss = rowGlossParts.every(part =>
        glosses.some(gloss => gloss === part || gloss.includes(part) || part.includes(gloss))
      );
      return sameForm && sameGloss && !entry.isCandidate &&
        /valide_par_referent/i.test(entry.statut || "");
    });
    assert(found,
      'Une entrée validée L57-L70 doit être chargée comme validée : ' + row.soninke + ' — ' + row.francais);
  }

  const taaxaadeTop = evaluate("lookupTerm('taaxaade').exact[0]");
  assert(taaxaadeTop && !taaxaadeTop.isCandidate &&
    /valide_par_referent/i.test(taaxaadeTop.statut || ""),
    'La forme validée doit être prioritaire sur une entrée externe candidate homographe');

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

  const tanpi = evaluate("lookupTerm('tanpi').exact");
  assert(tanpi.some(entry => norm(entry.francais).includes('se fatiguer')),
    'Le libellé principal « se fatiguer » doit être conservé');
  assert(tanpi.some(entry => String(entry.synonymes_fr || '').split(/[;,|]/)
    .some(value => norm(value).includes(norm('être fatigué')))),
    'Le second emploi confirmé « être fatigué » doit être recherché comme synonyme explicite');

  const tawo = evaluate("lookupTerm('tawo').exact");
  assert(tawo.some(entry => String(entry.synonymes_fr || '').includes('Avoir chaud, être chaud')),
    'Tawo doit conserver « échauffer » et « avoir chaud/être chaud » comme un même emploi');
  assert.equal(tawo.filter(entry => /Avoir chaud, être chaud/i.test(entry.francais)).length, 0,
    'Tawo ne doit pas être scindé artificiellement en deux fiches');
  const tewo = evaluate("lookupTerm('tewo').exact");
  assert(tewo.some(entry => entry.soninke === 'Tawo'
    && String(entry.synonymes_fr || '').includes('Avoir chaud, être chaud')),
    'La graphie source tewo doit rester recherchable sur la fiche Tawo consolidée');
  assert.equal(tewo.filter(entry => /Avoir chaud, être chaud/i.test(entry.francais)).length, 0,
    'La graphie tewo ne doit pas recréer la fiche source séparée après consolidation');
  const timi = evaluate("lookupTerm('timi').exact").map(entry => norm(entry.francais));
  assert(timi.some(value => value.includes('sentir')) && timi.some(value => value.includes('jouer un instrument')),
    'Les deux sens distincts de timi doivent rester visibles');
  const toxo = evaluate("lookupTerm('toxo').exact");
  assert(toxo.some(entry => /nom individuel|prénom/i.test(entry.francais)),
    'Toxo doit garder le sens « nom individuel »');
  assert(!toxo.some(entry => /^laisser$/i.test(entry.francais)),
    'Toxo ne doit pas recevoir le sens « laisser »');
  assert(evaluate("lookupTerm('toxono').exact").some(entry => /^laisser$/i.test(entry.francais)),
    'Toxono doit porter le sens « laisser »');
  assert(evaluate("lookupTerm('xobo').exact").some(entry => /^acheter$/i.test(entry.francais)),
    'Xobo doit être confirmé comme « acheter »');
  assert(evaluate("lookupTerm('boore').exact").some(entry => /se déshabiller/i.test(entry.francais)),
    'Le sens verbal de boore doit être conservé à côté de l’animal');
  assert(evaluate("lookupTerm('buusu').exact").some(entry => /effeuiller/i.test(entry.francais)),
    'Le sens « effeuiller » de buusu doit être conservé');
  assert(evaluate("lookupTerm('betu').exact").some(entry => /^suivre$/i.test(entry.francais)),
    'Le sens « suivre » de betu doit être conservé');

  assert(evaluate("lookupTerm('yokke').exact").some(entry => !entry.isCandidate),
    'Les entrées L57-L70 validées doivent être consultables comme validées');

  console.log('L57-L70 import passed: 138 validated records, distinctions and source notes preserved.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
