const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  fetch: async (url) => {
    const clean = String(url).split('?')[0];
    try {
      const content = fs.readFileSync(clean, 'utf8');
      return { ok: true, text: async () => content, json: async () => JSON.parse(content) };
    } catch {
      return { ok: false, text: async () => '', json: async () => null };
    }
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = (expression) => vm.runInContext(expression, sandbox);

const REFUSAL = 'Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase.';

(async () => {
  await evaluate('loadAllData()');
  const trace = () => evaluate('state.lastLinguisticTrace');
  const guard = (text) => evaluate(`remoteAnswerHasUnvalidatedSoninke(${JSON.stringify(text)})`);

  // ── Étape 4 : compositions ambiguës interdites, correspondances séparées ──
  let reply = evaluate("generateResponse('Traduis « je mange du poisson » en soninké')");
  assert(reply.startsWith(REFUSAL), '« poisson » ambigu doit conduire au refus contractuel');
  assert(!reply.includes('{{pair:'), 'aucune paire composée ne doit être offerte pour « poisson »');
  assert.equal(trace().status, 'INDISPONIBLE');
  assert(/Ambiguïté non départagée/.test(reply), 'la raison du blocage doit être explicitée');
  assert(reply.includes('nexe') && reply.includes('fenin'),
    'les correspondances possibles doivent être présentées séparément, sans choix automatique');

  reply = evaluate("generateResponse('Traduis « je mange du riz » en soninké')");
  assert(reply.startsWith(REFUSAL), 'le riz indéfini (plusieurs formes de même glose en attente) doit être bloqué');
  assert(!reply.includes('{{pair:'), 'aucune paire composée pour le riz indéfini non départagé');
  assert.equal(trace().status, 'INDISPONIBLE');

  // ── Étape 5 : exemples déjà validés inchangés, octet pour octet ──
  const validatedCompositions = [
    ['je mange le riz chaque jour', 'N wa maro ke yigene koota su'],
    ['tu as bu le lait', "Anké n'di xati ke m'mini"],
    ["l'enfant a mangé le riz", "Lemine ke da maro ke n'yige"],
    ['je suis parti au marché hier', 'N daga saxa daru'],
    ['il est parti au marché hier', "Aké n'daga saxa daru"],
    ["nous ne travaillons pas aujourd'hui", 'O nta golini lenki'],
    ["elle n'a pas bu le lait", 'A ma xati ke mini'],
    ['je bois du lait', 'N wa xati minini'],
  ];
  for (const [french, soninke] of validatedCompositions) {
    const prompt = `Traduis « ${french} » en soninké`;
    reply = evaluate(`generateResponse(${JSON.stringify(prompt)})`);
    assert(reply.includes(`{{pair:${soninke}|`), `composition validée préservée : ${french} → ${soninke}`);
    assert.equal(trace().status, 'PROPOSITION', `statut PROPOSITION préservé : ${french}`);
    assert.equal(trace().sentence, soninke, `phrase tracée identique : ${french}`);
  }

  // ── Étape 5 : homonymes et variantes jamais fusionnés ──
  const poissonForms = evaluate(`[...new Set(lookupTerm('poisson').exact.map((e) => e.soninke))]`);
  assert(poissonForms.length >= 8,
    `les entrées distinctes pour « poisson » doivent rester séparées (trouvé : ${poissonForms.length})`);
  const variantEntry = evaluate(`state.entries.find((e) => String(e.variantes || '').trim())`);
  assert(variantEntry, 'le corpus doit contenir des variantes déclarées');
  const variantForm = String(variantEntry.variantes).split(/[;,|]/)[0].trim();
  const variantHits = evaluate(`indexedSoninkeMatches('entries', ${JSON.stringify(variantForm)})`);
  assert(variantHits.some((e) => String(e.id) === String(variantEntry.id)),
    'la variante déclarée doit être retrouvée par l’index : ' + variantForm);

  // ── Étape 3 (client) : formes distantes fabriquées rejetées ──
  const rejected = [
    'Voici : {{pair:Xa foobar baziri ketum|test}}',
    'La traduction serait « zorblax ketum pla » selon le contexte.',
    'On écrit « Ŋa foobar baziri » dans le corpus.',
    'Foobar baziri ketum.',
    'On salue par « \u0425a wouy Diom ».',
    'Voici : {{pair:Nawarix|Merci}}',
    'On trouve « maro yige koota » dans une phrase.',
    'La forme "zorblax ketum pla" est donnée.',
    'La forme Ŋazorbax ketum est employée.',
  ];
  for (const text of rejected) {
    assert.equal(guard(text), true, 'forme distante inventée rejetée : ' + text);
  }

  // ── Étape 3 (client) : français légitime et formes attestées acceptés ──
  const accepted = [
    'Le corpus distingue les variantes régionales car les formes peuvent différer selon les régions et les traditions orales.',
    'L\u2019utilisateur demande « je mange du poisson » avec une question courte.',
    'On salue par « Xa wouy Diom » quand on arrive.',
    'On remercie en disant « Nawari ».',
    'The corpus distinguishes regional variants because forms may differ across regions.',
    'Voici : {{pair:Nawari|Merci}}',
  ];
  for (const text of accepted) {
    assert.equal(guard(text), false, 'réponse légitime acceptée : ' + text);
  }

  // L'écho verbatim de la composition locale couramment tracée reste accepté.
  evaluate("generateResponse('Traduis « je mange le riz chaque jour » en soninké')");
  assert.equal(guard('Voici la phrase composée : N wa maro ke yigene koota su.'), false,
    'l’écho de la trace locale doit être accepté');

  // ── Étape 3 (client, bout en bout) : repli local sur fabrication distante ──
  const explPrompt = 'Explique pourquoi le corpus soninké distingue les variantes régionales dans les traductions proposées aux apprenants';
  const remoteCases = [
    ['La traduction serait « zorblax ketum pla » selon le contexte.', false],
    ['Foobar baziri ketum.', false],
    ['Le corpus distingue les variantes car les formes peuvent différer selon les régions.', true],
    ['Par exemple, on salue par « Xa wouy Diom ».', true],
  ];
  for (const [answer, acceptedRemote] of remoteCases) {
    sandbox.fetch = async () => ({ ok: true, json: async () => ({ answer }) });
    const remoteReply = await evaluate(`generateConversationResponse(${JSON.stringify(explPrompt)}, { messages: [] })`);
    assert.equal(remoteReply === answer, acceptedRemote,
      'réponse distante ' + (acceptedRemote ? 'acceptée verbatim' : 'remplacée par le repli local') + ' : ' + answer);
    if (!acceptedRemote) {
      assert(/réponse locale affichée/.test(remoteReply), 'le repli local doit être signalé');
    }
  }

  console.log('Phase 2.1 hardening tests passed');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
