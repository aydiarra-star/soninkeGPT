const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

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
  const checkTraceShape = (label) => {
    const t = trace();
    assert(t && ['VALIDÉ', 'PROPOSITION', 'INDISPONIBLE'].includes(t.status), label + ' : statut du contrat');
    assert(typeof t.indexVersion === 'string' && t.indexVersion.includes('corpus-'), label + ' : version d’index présente');
    assert(Array.isArray(t.entryIds) && Array.isArray(t.ruleIds), label + ' : listes d’identifiants présentes');
  };

  // ── VALIDÉ : formulations confirmées par le référent ──
  let reply = evaluate("grammarAnswer('Travail demain !')");
  assert(reply.includes('Kumbene n goli'), 'la paire confirmée « Travail demain ! » doit rester disponible');
  assert.equal(trace().status, 'VALIDÉ');
  assert.equal(trace().sentence, 'Kumbene n goli');
  checkTraceShape('temporelle 1');

  reply = evaluate("grammarAnswer('Je viendrais travailler demain')");
  assert(reply.includes('N yi rini goli kumbene'), 'la paire confirmée « Je viendrais travailler demain » doit rester disponible');
  assert.equal(trace().status, 'VALIDÉ');
  checkTraceShape('temporelle 2');

  // ── INDISPONIBLE : « Demain je travaille » ne reçoit ni l’une ni l’autre paire ──
  reply = evaluate("grammarAnswer('Demain je travaille')");
  assert.equal(trace().status, 'INDISPONIBLE');
  assert(reply.includes(REFUSAL), 'le refus contractuel doit figurer pour « Demain je travaille »');
  assert(!reply.includes('{{pair:Kumbene n goli|') && !reply.includes('{{pair:N yi rini goli kumbene|'),
    'aucune paire temporelle confirmée ne doit être détournée pour un autre sens');

  // ── PROPOSITION : composition uniquement par règles documentées validées ──
  reply = evaluate("generateResponse('Traduis « je mange le riz chaque jour » en soninké')");
  assert(reply.includes('{{pair:N wa maro ke yigene koota su|'), 'la composition inaccomplie attestée doit rester produite');
  assert(reply.includes('Statut : PROPOSITION'), 'la composition doit porter le statut PROPOSITION');
  assert.equal(trace().status, 'PROPOSITION');
  assert.equal(trace().sentence, 'N wa maro ke yigene koota su');
  assert(trace().ruleIds.includes('ongoing-variants'), 'la trace doit citer la règle utilisée');
  assert(trace().entryIds.length >= 2, 'la trace doit citer les entrées utilisées');
  checkTraceShape('proposition inaccompli');

  reply = evaluate("generateResponse('Traduis « tu as bu le lait » en soninké')");
  assert(reply.includes("{{pair:Anké n'di xati ke m'mini|"), 'la composition au passé doit rester produite');
  assert.equal(trace().status, 'PROPOSITION');
  assert(trace().ruleIds.includes('past-object'), 'la trace doit citer la règle du passé transitif');

  // Les identifiants tracés doivent correspondre à de vraies entrées du corpus.
  reply = evaluate("generateResponse('Traduis « je mange le riz chaque jour » en soninké')");
  for (const id of trace().entryIds) {
    assert(evaluate(`state.entries.some(e => String(e.id) === ${JSON.stringify(id)})`),
      'identifiant d’entrée réel dans la trace : ' + id);
  }

  // ── INDISPONIBLE : copule non documentée, aucun brouillon assemblé ──
  reply = evaluate("generateResponse('je suis à Dakar')");
  assert(reply.startsWith(REFUSAL), 'la copule non documentée doit conduire au refus contractuel');
  assert(!reply.includes('{{pair:'), 'aucun brouillon balisé ne doit être présenté pour la copule');
  assert.equal(trace().status, 'INDISPONIBLE');
  checkTraceShape('copule');

  // ── INDISPONIBLE : mot inconnu, correspondances séparées uniquement ──
  const lexical = evaluate("composeLexicalPhraseFallback('je mange un zorbax')");
  assert.equal(lexical.sentence, '', 'aucune phrase ne doit être assemblée par juxtaposition lexicale');
  assert.equal(lexical.diagnosticOnly, true, 'le fallback lexical ne doit produire qu’un diagnostic interne');
  assert(lexical.missingFrench.includes('zorbax'), 'le mot manquant doit être signalé');
  reply = evaluate("fallbackComposedPhrase('je mange un zorbax')");
  assert(reply.startsWith(REFUSAL), 'le refus contractuel doit ouvrir la réponse');
  assert(!reply.includes('{{pair:'), 'aucun assemblage ne doit être balisé dans le repli');
  assert(!/Essai de composition — brouillon/.test(reply), 'aucun brouillon ne doit être présenté');
  assert.equal(trace().status, 'INDISPONIBLE');

  // ── Aucune flexion fabriquée pour un radical inconnu ──
  assert.equal(evaluate("imperfectiveFormOf('zzzradicalinconnu')"), '',
    'la forme inaccomplie ne doit jamais être inventée');

  // ── Garde-fou des réponses distantes ──
  assert.equal(evaluate("remoteAnswerHasUnvalidatedSoninke('Réponse entièrement en français, sans forme soninkée.')"), false,
    'une explication sans forme soninkée ne doit pas être rejetée');
  assert.equal(evaluate("remoteAnswerHasUnvalidatedSoninke('Voici : {{pair:Xa foobar baziri|test}}')"), true,
    'une phrase soninkée distante inventée doit être rejetée');
  assert.equal(evaluate("remoteAnswerHasUnvalidatedSoninke('On dit « Xa wouy Diom » pour saluer.')"), false,
    'une forme attestée du répertoire local ne doit pas être rejetée');

  // ── Indexation : variantes déclarées retrouvées exactement ──
  const variantEntry = evaluate(`state.entries.find(e => String(e.variantes || '').trim())`);
  assert(variantEntry, 'le corpus doit contenir des variantes déclarées');
  const variantForm = String(variantEntry.variantes).split(/[;,|]/)[0].trim();
  const variantHits = evaluate(`indexedSoninkeMatches('entries', ${JSON.stringify(variantForm)})`);
  assert(variantHits.some(e => String(e.id) === String(variantEntry.id)),
    'la variante déclarée doit être retrouvée par l’index : ' + variantForm);

  // ── Recherche contextuelle : budget < 300 ms après chauffe ──
  evaluate("buildLocalCorpusContext('Le chien a mordu les enfants')");
  const times = [];
  for (let i = 0; i < 5; i += 1) {
    const t0 = Date.now();
    evaluate("buildLocalCorpusContext('Le chien a mordu les enfants')");
    times.push(Date.now() - t0);
  }
  times.sort((a, b) => a - b);
  assert(times[2] < 300, `buildLocalCorpusContext médian ${times[2]} ms doit rester sous 300 ms`);

  // ── Audio paresseux : métadonnées chargeables à la demande ──
  await evaluate('ensureAudioMetadataLoaded()');
  assert(evaluate('state.audioByWord.size') > 1000, 'les métadonnées audio doivent être indexables à la demande');
  assert.equal(evaluate('state.audioMetadataLoaded'), true);

  // ── parseCSV : guillemets, échappements et chemin rapide ──
  const quotedCsv = 'a;b\n"x;y";"il dit ""salut"""\nplain;simple\n';
  const parsed = evaluate(`parseCSV(${JSON.stringify(quotedCsv)}, ';')`);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].a, 'x;y');
  assert.equal(parsed[0].b, 'il dit "salut"');
  assert.equal(parsed[1].a, 'plain');
  assert.equal(parsed[1].b, 'simple');
  const plainCsv = 'a;b\n1;2\n3;4\n';
  const parsedPlain = evaluate(`parseCSV(${JSON.stringify(plainCsv)}, ';')`);
  assert.equal(parsedPlain.length, 2);
  assert.equal(parsedPlain[1].b, '4');

  // ── Projection grammaticale générée depuis la source canonique YAML ──
  const projection = JSON.parse(fs.readFileSync('data/grammaire/grammar-retrieval.json', 'utf8'));
  assert.equal(projection.version, 2, 'la projection doit porter la version 2');
  const seenRuleIds = new Set();
  for (const rule of projection.rules) {
    assert(rule.id && !seenRuleIds.has(rule.id), 'identifiant de règle unique : ' + rule.id);
    seenRuleIds.add(rule.id);
    assert(['validated', 'partially_validated', 'documented'].includes(rule.status),
      'statut explicite pour la règle ' + rule.id);
    assert(typeof rule.provenance === 'string' && rule.provenance.length > 0,
      'provenance explicite pour la règle ' + rule.id);
    assert(Array.isArray(rule.source_keys) && rule.source_keys.length > 0,
      'clés source YAML pour la règle ' + rule.id);
  }
  const generation = spawnSync('python3', ['scripts/build_grammar_retrieval.py', '--check'], { encoding: 'utf8' });
  assert.equal(generation.status, 0,
    'grammar-retrieval.json doit être la projection exacte de soninke.yaml : ' + (generation.stdout || '') + (generation.stderr || ''));

  console.log('Linguistic contract tests passed');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
