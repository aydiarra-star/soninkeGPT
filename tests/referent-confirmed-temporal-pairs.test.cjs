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

  const workTomorrow = evaluate('grammarAnswer("Travail demain !")');
  assert(workTomorrow.includes('Kumbene n goli'), 'La paire « Travail demain ! » doit restituer exactement « Kumbene n goli ».');
  assert(/Formulation confirmée par le référent/.test(workTomorrow), 'La première paire doit porter son statut de confirmation humaine.');

  const comeWorkTomorrow = evaluate('grammarAnswer("Je viendrais travailler demain")');
  assert(comeWorkTomorrow.includes('N yi rini goli kumbene'), 'La paire « Je viendrais travailler demain » doit restituer exactement « N yi rini goli kumbene ».');
  assert(/Formulation confirmée par le référent/.test(comeWorkTomorrow), 'La seconde paire doit porter son statut de confirmation humaine.');

  const declarative = evaluate('grammarAnswer("Demain je travaille")');
  assert(/Ces deux formulations ne sont pas interchangeables/.test(declarative), 'La distinction grammaticale doit être explicitée.');
  assert(!declarative.includes('{{pair:N yi rini goli kumbene|'), 'Ne pas utiliser la seconde paire comme traduction de « Demain je travaille ».');
  assert(!declarative.includes('{{pair:Kumbene n goli|'), 'Ne pas utiliser la première paire comme traduction de « Demain je travaille ».');

  const punctuatedDeclarative = evaluate('grammarAnswer("Demain, je travaille.")');
  assert(/Ces deux formulations ne sont pas interchangeables/.test(punctuatedDeclarative), 'La virgule et la ponctuation finale ne doivent pas contourner le garde-fou.');
  assert(!punctuatedDeclarative.includes('{{pair:N yi rini goli kumbene|'), 'Ne pas réutiliser la seconde paire avec une virgule.');
  assert(!punctuatedDeclarative.includes('{{pair:Kumbene n goli|'), 'Ne pas réutiliser la première paire avec une virgule.');


  for (const sentence of ['Le vieux est malade', "Les enfants sont à l'école", "Nous sommes à Dakar", "J'étais malade", "Ils étaient prêts"]) {
    const answer = evaluate('grammarAnswer(' + JSON.stringify(sentence) + ')');
    assert(/La phrase n'est pas composée/.test(answer), 'Une structure avec copule non confirmée doit être bloquée : ' + sentence);
    assert(!/\{\{pair:[^|]+\|[^|]+\|phrase\}\}/.test(answer), 'Aucune phrase complète ne doit être inventée avec la copule : ' + sentence);
  }

  console.log('Referent-confirmed temporal sentence pairs passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
