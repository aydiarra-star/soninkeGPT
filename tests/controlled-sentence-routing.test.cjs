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
  }
};

vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);

(async () => {
  await vm.runInContext('loadAllData()', sandbox);
  const evaluate = expression => vm.runInContext(expression, sandbox);

  const sentenceCases = [
    'Demain je travaille',
    'Demain je pars au travail',
    'Le vieux est malade',
    "Les enfants sont à l'école"
  ];

  for (const sentence of sentenceCases) {
    assert(
      evaluate('Boolean(sentenceToCompose(' + JSON.stringify(sentence) + '))'),
      'La phrase doit être reconnue comme demande de composition : ' + sentence
    );
  }

  const missingWorkPlace = evaluate('grammarAnswer("Demain je pars au travail")');
  assert(/daga/i.test(missingWorkPlace) && /Aucune phrase complète/i.test(missingWorkPlace),
    'La forme « daga » encore candidate doit bloquer la phrase « Demain je pars au travail », sans phrase de remplacement. Réponse obtenue: ' + String(missingWorkPlace).slice(0, 1200));

  const tomorrowComposition = evaluate('grammarAnswer("Demain je travaille")');
  assert(
    ! /\{\{pair:N yi rini goli kumbene\|/.test(tomorrowComposition),
    'Ne pas présenter « N yi rini goli kumbene » (« Je viendrais travailler demain ») comme traduction de « Demain je travaille ».'
  );
  assert(
    /Ces deux formulations ne sont pas interchangeables/.test(tomorrowComposition),
    'La phrase française « Demain je travaille » doit rester distincte des deux formulations confirmées.'
  );

  const confirmedWorkTomorrow = evaluate('grammarAnswer("Travail demain !")');
  assert(
    confirmedWorkTomorrow.includes("Kumbene n goli") && /Formulation confirmée par le référent/.test(confirmedWorkTomorrow),
    'La formulation exacte « Travail demain ! » doit restituer la paire explicitement confirmée.'
  );
  const confirmedComeWorkTomorrow = evaluate('grammarAnswer("Je viendrais travailler demain")');
  assert(
    confirmedComeWorkTomorrow.includes("N yi rini goli kumbene") && /Formulation confirmée par le référent/.test(confirmedComeWorkTomorrow),
    'La formulation exacte « Je viendrais travailler demain » doit restituer la paire explicitement confirmée.'
  );
  const englishConfirmed = evaluate('formatControlledSentenceAnswerInEnglish(generateResponse("Je viendrais travailler demain"))');
  assert(
    /explicitly confirmed by the project's linguistic reference speaker/i.test(englishConfirmed),
    'La validation humaine doit être expliquée en anglais sans réintroduire de réserve française.'
  );

  for (const incomplete of ['Demain je pars au travail', 'Le vieux est malade', "Les enfants sont à l'école"]) {
    const answer = evaluate('grammarAnswer(' + JSON.stringify(incomplete) + ')');
    assert(
      !/\{\{pair:[^|]+\|[^|]+\|phrase\}\}/.test(answer),
      'Une structure incomplète ou grammaticalement non établie ne doit pas produire de phrase complète : ' + incomplete
    );
    if (incomplete === 'Le vieux est malade') {
      assert(/La phrase n'est pas composée/.test(answer), 'La phrase avec copule ou lexique non confirmé doit être bloquée explicitement.');
      assert(!/xaase/i.test(answer), 'Ne jamais utiliser xaase (termitе) pour traduire « vieux ».');
    }
  }

  let remoteCalls = 0;
  sandbox.fetch = async () => {
    remoteCalls += 1;
    return {
      ok: true,
      json: async () => ({ answer: 'UNCONTROLLED REMOTE ANSWER' })
    };
  };

  for (const sentence of sentenceCases) {
    const expected = evaluate('generateResponse(' + JSON.stringify(sentence) + ')');
    const actual = await evaluate(
      'generateConversationResponse(' + JSON.stringify(sentence) + ', { messages: [] })'
    );
    assert.equal(
      actual,
      expected,
      'Le verdict du compositeur local ne doit pas être remplacé par le LLM distant : ' + sentence
    );
  }

  sandbox.window.SONINKEGPT_RESPONSE_LANGUAGE = 'en';
  for (const sentence of sentenceCases) {
    const expected = evaluate('formatControlledSentenceAnswerInEnglish(generateResponse(' + JSON.stringify(sentence) + '))');
    const actual = await evaluate(
      'generateConversationResponse(' + JSON.stringify(sentence) + ', { messages: [] })'
    );
    assert.equal(
      actual,
      expected,
      'La réponse anglaise doit conserver le résultat du compositeur local : ' + sentence
    );
    assert(!/à vérifier|Phrase soninké composée|traduction proposée/i.test(actual),
      'Les explications anglaises ne doivent pas contenir de fuite française : ' + sentence);
    if (expected.includes('{{pair:')) {
      assert(/\{\{pair:[^|]+\|Requested sentence\|phrase\}\}/.test(actual),
        'La réponse anglaise doit conserver les formes soninkées de la composition locale : ' + sentence);
    }
  }

  assert.equal(remoteCalls, 0, 'Aucune phrase française ne doit être remplacée par une composition distante non contrôlée.');

  // Un mot anglais isolé sans glose anglaise explicitement validée ne doit
  // jamais être traduit par le service distant (ex. « Tomorrow »).
  remoteCalls = 0;
  sandbox.window.SONINKEGPT_RESPONSE_LANGUAGE = 'en';
  const tomorrowAnswer = await evaluate('generateConversationResponse("Tomorrow", { messages: [] })');
  assert(/No confirmed English–Soninke dictionary entry/i.test(tomorrowAnswer),
    '« Tomorrow » doit rester sans traduction tant qu’aucune glose anglaise n’est validée.');
  assert.equal(remoteCalls, 0,
    'Un mot anglais isolé non vérifié ne doit jamais être envoyé au LLM distant.');

  // Les salutations reconnues ne doivent pas être classées comme mots anglais inconnus.
  let helloGreetingAnswer = '';
  for (const greeting of ['Hello', 'Bonjour']) {
    const greetingAnswer = await evaluate('generateConversationResponse(' + JSON.stringify(greeting) + ', { messages: [] })');
    assert(/Soninke greetings/.test(greetingAnswer),
      'Une salutation reconnue doit recevoir une réponse locale entièrement anglaise : ' + greeting);
    if (greeting === 'Hello') helloGreetingAnswer = greetingAnswer;
  }
  assert.equal(remoteCalls, 0, 'Les salutations en interface anglaise ne doivent pas appeler le LLM distant.');
  assert(helloGreetingAnswer.includes("\n") && !helloGreetingAnswer.includes("\\n"),
    'La réponse des salutations doit contenir de vrais retours à la ligne, pas les caractères littéraux \\n.');

  // Les formes soninkées exactes doivent rester consultables dans l’interface anglaise.
  remoteCalls = 0;
  const sireAnswer = await evaluate('generateConversationResponse("sire", { messages: [] })');
  assert(/Validated Soninke–English dictionary matches/.test(sireAnswer) && /good/.test(sireAnswer),
    'La forme soninkée sire doit retrouver uniquement sa glose anglaise explicitement validée.');
  const dagaAnswer = await evaluate('generateConversationResponse("Daga", { messages: [] })');
  assert(/Soninke dictionary entry found/.test(dagaAnswer) && /No confirmed English gloss/.test(dagaAnswer),
    'Une forme soninkée candidate doit être retrouvée sans inventer une glose anglaise.');
  assert.equal(remoteCalls, 0, 'Les recherches de formes soninkées exactes en interface anglaise doivent rester locales.');

  // Les seules gloses anglaises actives sont les deux équivalences validées
  // explicitement dans le registre principal : good et God.
  for (const [word, soninke] of [['good', 'sire'], ['God', 'Alla']]) {
    const answer = await evaluate('generateConversationResponse(' + JSON.stringify(word) + ', { messages: [] })');
    assert(answer.includes(soninke), 'La glose anglaise explicitement validée doit rester disponible : ' + word);
    assert(/Validated English–Soninke matches/.test(answer),
      'La correspondance anglaise doit provenir du dictionnaire local validé : ' + word);
  }
  assert.equal(remoteCalls, 0, 'Les mots anglais explicitement validés ne doivent pas appeler le LLM distant.');

  // Le statut doit être un jeton complet, pas une simple sous-chaîne.
  const entriesBeforeStatusProbe = evaluate('state.entries.length');
  evaluate('state.entries.push({ soninke: "FAUX-STATUS", english: "statusprobe", statut: "candidate;valide_par_referent_linguistique" })');
  assert.equal(evaluate('buildEnglishLocalFallback("statusprobe")'), '',
    'Un statut candidat contenant le jeton de validation ne doit pas être accepté.');
  evaluate('state.entries.splice(' + entriesBeforeStatusProbe + ')');

  // Bonjour et un mot soninké exact du lexique restent dans le moteur local.
  sandbox.window.SONINKEGPT_RESPONSE_LANGUAGE = 'fr';
  remoteCalls = 0;
  for (const word of ['Bonjour', 'Daga']) {
    const expected = evaluate('generateResponse(' + JSON.stringify(word) + ')');
    const actual = await evaluate('generateConversationResponse(' + JSON.stringify(word) + ', { messages: [] })');
    assert.equal(actual, expected, 'La recherche locale doit conserver sa réponse propre pour : ' + word);
  }
  assert.equal(remoteCalls, 0, 'Bonjour et Daga ne doivent pas être envoyés au LLM distant.');

  console.log('Controlled sentence routing regression passed: ' + sentenceCases.length + ' French sentence cases in FR and EN, confirmed English glosses, strict English single-word abstention, and local Bonjour/Daga routing.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
