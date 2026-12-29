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


  for (const sentence of ['La maison est grande', 'Les voisins sont à Paris', "Un enfant est à l'école"]) {
    const answer = evaluate('grammarAnswer(' + JSON.stringify(sentence) + ')');
    assert(
      /Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase\./.test(answer) &&
      /copule soninkée confirmée/.test(answer),
      'Une copule non confirmée doit conduire au refus contractuel, sans brouillon : ' + sentence
    );
    assert(!/\{\{pair:[^|]+\|[^|]+\|phrase\}\}/.test(answer),
      'Aucune phrase complète ne doit être inventée avec la copule : ' + sentence);
  }


  const confirmedSentences = [
    { fr: 'tôt le matin les femmes du village vont au fleuve', snk: 'Suxuba fane debén yaxaru daga hanŋe' },
    { fr: 'le vieux est malade', snk: 'Yougo xasse', alt: 'Yougo xirisse tewoyi ya' },
    { fr: 'les enfants sont à l’école', snk: 'Lemunu Mpai ecolu' },
    { fr: 'nous sommes à Dakar', snk: 'o fay Dakar' },
    { fr: 'j’étais malade', snk: 'n tewoyi ten ŋa ŋi' },
    { fr: 'ils étaient prêts', snk: 'O Moxo gomu', alt: 'o duguta' }
  ];
  for (const item of confirmedSentences) {
    const matches = evaluate('lookupPhrasebook(' + JSON.stringify(item.fr) + ')');
    const exact = matches.find(phrase => phrase.snk === item.snk);
    assert(exact, 'La formulation confirmée doit être retrouvable : ' + item.fr);
    const answer = evaluate('grammarAnswer(' + JSON.stringify(item.fr) + ')');
    assert(answer.includes('{{pair:' + item.snk + '|'), 'La réponse doit afficher la formulation confirmée : ' + item.fr);
    assert(!evaluate('isPhrasebookPending(' + JSON.stringify(exact) + ')'),
      'Une formulation explicitement validée ne doit pas rester candidate : ' + item.fr);
    assert.equal(evaluate('attestationOf(' + JSON.stringify(item.snk) + ').level'), 'referent',
      'La formulation principale doit porter le statut référent : ' + item.fr);
    if (item.alt) {
      assert((exact.alt || []).includes(item.alt), 'La variante fournie doit être conservée exactement : ' + item.alt);
      assert.equal(evaluate('attestationOf(' + JSON.stringify(item.alt) + ').level'), 'referent',
        'La variante explicitement confirmée doit porter le statut référent : ' + item.alt);
    }
  }

  console.log('Referent-confirmed temporal sentence pairs passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
