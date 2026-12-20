const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('styles.css', 'utf8');
const js = fs.readFileSync('app.js', 'utf8');

function extractElementById(markup, id) {
  const startRe = new RegExp(`<([a-z0-9-]+)\\b[^>]*\\bid="${id}"[^>]*>`, 'i');
  const m = markup.match(startRe);
  if (!m) return null;
  const tag = m[1];
  let idx = m.index + m[0].length;
  let depth = 1;
  const tokenRe = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  tokenRe.lastIndex = idx;
  while (depth > 0) {
    const next = tokenRe.exec(markup);
    assert(next, `Unclosed <${tag}> for id="${id}"`);
    depth += next[1] === '/' ? -1 : 1;
    idx = tokenRe.lastIndex;
  }
  return markup.slice(m.index, idx);
}

// 1. Page d'accueil épurée (#welcome-screen)
const welcomeScreen = extractElementById(html, 'welcome-screen');
assert(welcomeScreen, '#welcome-screen must exist');
assert(welcomeScreen.includes('Bienvenue sur SoninkeGPT'), 'Le titre Bienvenue sur SoninkeGPT doit être présent');
assert(welcomeScreen.includes("L'assistant vocal de la langue soninké"), 'La sous-description doit être présente');

for (const forbiddenInHome of [
  'Parlez en soninké',
  'Traduisez instantanément',
  'Apprenez la langue',
  'Écoutez la prononciation authentique',
  'Commencer à parler',
  'Écouter la voix de référence',
  "Niveau d'apprentissage",
  'Suggestions rapides',
  'Présente-toi',
  'Traduis cette phrase',
  'Apprends-moi 5 mots',
  'welcome-features',
  'welcome-actions',
  'level-section',
  'suggestion-card',
]) {
  assert(
    !welcomeScreen.includes(forbiddenInHome),
    `L'écran central #welcome-screen ne doit plus contenir : ${forbiddenInHome}`
  );
}

// Barre de saisie en bas conservée dans #main-area
const inputArea = extractElementById(html, 'input-area');
assert(inputArea, '#input-area doit être présent');
assert(inputArea.includes('id="message-input"'), 'Zone de texte requise');
assert(inputArea.includes('id="mic-btn"'), 'Bouton micro requis');
assert(inputArea.includes('id="send-btn"'), 'Bouton envoi requis');
assert(inputArea.includes('id="voice-reply-btn"'), 'Bouton voix requis');

// 2. Menu latéral & 4 onglets structurés
const sidebar = extractElementById(html, 'sidebar');
assert(sidebar, '#sidebar doit être présent');
for (const tabLabel of ['Assistant vocal', 'Lexique Audio', 'Favoris', 'Paramètres']) {
  assert(sidebar.includes(tabLabel), `L'onglet « ${tabLabel} » doit figurer dans la barre latérale`);
}

// Contenu déplacé dans chacun des 4 onglets
const voiceModal = extractElementById(html, 'voice-modal');
assert(voiceModal && voiceModal.includes('Commencer à parler'), 'Assistant vocal doit contenir « Commencer à parler »');
assert(voiceModal.includes('Parlez en soninké') && voiceModal.includes('Traduisez instantanément'), 'Assistant vocal doit regrouper parole et traduction');
assert(voiceModal.includes('Traduis cette phrase') && voiceModal.includes('Présente-toi en soninké'), 'Assistant vocal doit proposer les actions rapides vocales/traduction');

const dictModal = extractElementById(html, 'dictionary-modal');
assert(dictModal && dictModal.includes('Écouter la voix de référence'), 'Lexique Audio doit contenir « Écouter la voix de référence »');
assert(dictModal.includes('Apprenez la langue') && dictModal.includes('Écoutez la prononciation authentique'), 'Lexique Audio doit regrouper apprentissage et écoute authentique');
assert(dictModal.includes('Apprends-moi 5 mots'), 'Lexique Audio doit inclure les modules de vocabulaire');

const favModal = extractElementById(html, 'favorites-modal');
assert(favModal, '#favorites-modal doit exister');
for (const cat of ['Traductions', 'Phrases', 'Proverbes', 'Histoires']) {
  assert(favModal.includes(cat), `Favoris doit proposer le classement : ${cat}`);
}
assert(favModal.includes('Donne-moi un proverbe') && favModal.includes('Raconte une histoire'), 'Favoris doit permettre de retrouver proverbes et histoires');

const settingsModal = extractElementById(html, 'settings-modal');
assert(settingsModal && settingsModal.includes("Niveau d'apprentissage"), 'Paramètres doit contenir « Niveau d\'apprentissage »');
for (const lvl of ['Débutant', 'Intermédiaire', 'Avancé']) {
  assert(settingsModal.includes(lvl), `Paramètres doit contenir le niveau : ${lvl}`);
}
assert(settingsModal.includes('id="voice-replies-switch"'), 'Paramètres doit contenir les réglages audio');

// 3. Charte graphique crème / marron / doré intacte
assert(css.includes('--primary: #B8860B'), 'Teinte dorée #B8860B conservée');
assert(css.includes('--bg: #FAF6E9'), 'Teinte crème #FAF6E9 conservée');
assert(css.includes('--primary-ink: #5E4517') && css.includes('--primary-deep: #3B2C12'), 'Teintes marron conservées');

// 3b. Intégrité 100 % des IDs DOM référencés entre index.html et app.js
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
const jsIds = [...new Set([...js.matchAll(/["']#([a-zA-Z0-9_-]+)["']/g)].map(m => m[1]))];
const missingIds = jsIds.filter(id => !htmlIds.has(id) && !['audio-notice', 'typing-indicator'].includes(id));
assert.deepEqual(missingIds, [], `Aucun ID manquant entre app.js et index.html (manquants : ${missingIds.join(', ')})`);

// 4. Exécution JS des filtres de favoris, niveaux et init() complet sur DOM simulé
function makeMockEl(id = '') {
  const classes = new Set();
  const attrs = new Map();
  return {
    id,
    value: '',
    textContent: '',
    innerHTML: '',
    hidden: false,
    disabled: false,
    style: {},
    dataset: { dir: 'all', favFilter: 'all', level: 'debutant', openPanel: 'voice-modal', theme: 'light', prompt: 'Bonjour' },
    classList: {
      add: (...c) => c.forEach(x => classes.add(x)),
      remove: (...c) => c.forEach(x => classes.delete(x)),
      toggle: (x, force) => {
        const next = force !== undefined ? !!force : !classes.has(x);
        if (next) classes.add(x); else classes.delete(x);
        return next;
      },
      contains: (x) => classes.has(x),
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    addEventListener: () => {},
    removeEventListener: () => {},
    querySelector: () => null,
    querySelectorAll: () => [],
    append: () => {},
    appendChild: () => {},
    remove: () => {},
    focus: () => {},
    select: () => {},
    closest: () => null,
  };
}
const elCache = new Map();
const getEl = (sel) => {
  if (!elCache.has(sel)) elCache.set(sel, makeMockEl(sel.replace(/^#/, '')));
  return elCache.get(sel);
};

const sandbox = {
  assert,
  console,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  requestAnimationFrame: (fn) => fn(),
  document: {
    documentElement: makeMockEl('html'),
    body: makeMockEl('body'),
    createElement: (tag) => makeMockEl(tag),
    querySelector: (sel) => getEl(sel),
    querySelectorAll: (sel) => [getEl(sel)],
    addEventListener: () => {},
    removeEventListener: () => {},
  },
  window: { matchMedia: () => ({ matches: false, addEventListener: () => {} }) },
  navigator: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async () => ({ ok: false, text: async () => '' }),
};
vm.createContext(sandbox);
vm.runInContext(js, sandbox);

assert.equal(vm.runInContext("matchesFavoriteFilter({ type: 'mot' }, 'traduction')", sandbox), true);
assert.equal(vm.runInContext("matchesFavoriteFilter({ type: 'proverbe' }, 'proverbe')", sandbox), true);
assert.equal(vm.runInContext("matchesFavoriteFilter({ type: 'histoire' }, 'histoire')", sandbox), true);
assert.equal(vm.runInContext("matchesFavoriteFilter({ type: 'phrase' }, 'phrase')", sandbox), true);
assert.equal(vm.runInContext("favoriteTypeLabel('proverbe')", sandbox), 'Proverbe');
assert.equal(vm.runInContext("favoriteTypeLabel('histoire')", sandbox), 'Histoire');


/* 5. Rappel lexical bilingue : exact Soninké, variante orthographique,
   français exact, couverture multi-mots et conservation des statuts. */
vm.runInContext(`
  state.entries = [
    { id: 'retrieval-exact', soninke: 'xari', francais: 'pierre', variantes: 'khari', statut: 'validé', categorie: 'nom', source: 'fixture-test', definition: 'pierre noire' },
    { id: 'retrieval-candidate', soninke: 'xaraxu', francais: 'rocher', variantes: '', statut: 'candidat_a_verifier', categorie: 'nom', source: 'fixture-test', definition: '' },
    // Formes synthétiques de test : elles vérifient le traitement technique des tons,
    // sans prétendre fournir des traductions ou des entrées lexicales réelles.
    { id: 'tone-high', soninke: 'kári', francais: 'forme test haute', variantes: '', statut: 'fixture', categorie: 'test', source: 'fixture-test' },
    { id: 'tone-low', soninke: 'kàri', francais: 'forme test basse', variantes: '', statut: 'fixture', categorie: 'test', source: 'fixture-test' },
    { id: 'short-form', soninke: 'di', francais: 'forme test courte', variantes: '', statut: 'fixture', categorie: 'test', source: 'fixture-test' },
    { id: 'short-pronoun-a', soninke: 'A', francais: 'il / elle', variantes: '', statut: 'valide_par_referent_linguistique', categorie: 'pronom_personnel', source: 'fixture-test' },
    { id: 'short-pronoun-i', soninke: 'I', francais: 'vous', variantes: '', statut: 'valide_par_referent_linguistique', categorie: 'pronom_personnel', source: 'fixture-test' },
    { id: 'short-pronoun-o', soninke: 'O', francais: 'nous', variantes: '', statut: 'valide_par_referent_linguistique', categorie: 'pronom_personnel', source: 'fixture-test' },
    { id: 'known-soninke-verb', soninke: 'yige', francais: 'manger', variantes: '', statut: 'fixture', categorie: 'verbe', source: 'fixture-test' }
  ];
  state.samples = [];
  state.audioList = [];
  // Une mention « source externe à confirmer » reste une candidate,
  // même si la forme est présente dans le livret local.
  const sharedForm = attestationOf('qa moxo');
  assert.equal(sharedForm.level, 'corpus', 'Une relation à vérifier ne doit pas dégrader une autre relation de sens attestée');
  assert.equal(isAttestedSoninkeSpan('qa moxo'), true, 'Une forme confirmée dans une relation reste attestée malgré une autre relation à vérifier');
  const pendingRelation = lookupPhrasebook('comment allez-vous');
  assert.equal(pendingRelation.some(p => isPhrasebookPending(p)), true, 'La relation française externe doit garder son statut à vérifier');
  assert.match(formatPhrasebookBullet(pendingRelation[0]), /à vérifier avec le référent/i, 'Le statut de la relation à vérifier doit être visible');
  const pendingGrammarReply = grammarAnswer('comment allez-vous');
  assert.match(pendingGrammarReply, /à vérifier avec le référent/i, 'La réponse grammaticale doit signaler une traduction en attente');
  assert(!pendingGrammarReply.includes('source externe à confirmer'), 'Les notes internes de provenance ne doivent pas être exposées dans la réponse');
  assert(explainFrench('{{pair:qa moxo|comment ça va|expression}}').includes('comment allez-vous (à vérifier avec le référent)'), 'L’explication du soninké doit distinguer la relation de traduction en attente');
  const pendingFallback = fallbackComposedPhrase('comment allez-vous');
  assert(pendingFallback && /correspondance à vérifier avec le référent/i.test(pendingFallback), 'Le repli lexical doit conserver le statut de la correspondance');
  assert.equal(isPhrasebookPending(PHRASEBOOK.find(p => p.fr === 'comment allez-vous')), true, 'Le marqueur de provenance à confirmer doit être reconnu');
  PHRASEBOOK.splice(0, PHRASEBOOK.length);
`, sandbox);

const orthographicMatch = vm.runInContext("buildLocalCorpusContext('khari')", sandbox);
assert(orthographicMatch.context.includes('Soninké: xari'), 'Une variante orthographique documentée doit retrouver la forme originale');
assert(orthographicMatch.context.includes('Validation: confirmée'), 'Le statut de validation doit être conservé');
assert(!Object.prototype.hasOwnProperty.call(orthographicMatch, 'sources'), 'Les correspondances ne doivent pas exposer de références documentaires');

const frenchExactMatch = vm.runInContext("buildLocalCorpusContext('pierre')", sandbox);
assert(frenchExactMatch.context.includes('Soninké: xari'), 'Une recherche française exacte doit retrouver son entrée soninkée');

const multiWordMatch = vm.runInContext("buildLocalCorpusContext('pierre noire')", sandbox);
assert(multiWordMatch.context.includes('Soninké: xari'), 'Une recherche française multi-mots doit exploiter la définition');

const candidateMatch = vm.runInContext("buildLocalCorpusContext('xaraxu')", sandbox);
assert(candidateMatch.context.includes('Validation: à vérifier'), 'Une entrée candidate doit garder son statut non validé');

const shortPrefix = vm.runInContext("buildLocalCorpusContext('xar')", sandbox);
assert(!shortPrefix.context.includes('Soninké: xari'), 'Un préfixe court ne doit pas créer un faux rapprochement lexical');

// Les marques tonales saisies explicitement doivent être respectées.
// Les fixtures kári/kàri sont synthétiques et ne sont pas des affirmations lexicales.
const explicitToneMatch = vm.runInContext("buildLocalCorpusContext('kàri')", sandbox);
assert(explicitToneMatch.context.includes('Soninké: kàri'), 'La forme portant le ton saisi doit être retrouvée');
assert(!explicitToneMatch.context.includes('Soninké: kári'), 'Une requête avec ton explicite ne doit pas fusionner deux formes distinctes');

const tonelessMatch = vm.runInContext("buildLocalCorpusContext('kari')", sandbox);
assert(tonelessMatch.context.includes('Soninké: kàri') && tonelessMatch.context.includes('Soninké: kári'), 'Une saisie sans ton peut retrouver plusieurs formes candidates sans en imposer une');

const shortSoninkeMatch = vm.runInContext("buildLocalCorpusContext('di')", sandbox);
assert(shortSoninkeMatch.context.includes('Soninké: di'), 'Les formes soninkées courtes ne doivent pas être éliminées par le filtre de tokens français');

for (const [form, id] of [['A', 'short-pronoun-a'], ['I', 'short-pronoun-i'], ['O', 'short-pronoun-o']]) {
  const match = vm.runInContext("buildLocalCorpusContext(" + JSON.stringify(form) + ")", sandbox);
  assert(match.context.includes("Soninké: " + form), "Le pronom soninké autonome " + form + " doit être recherché");
  assert(!Object.prototype.hasOwnProperty.call(match, "sources"), "La recherche du pronom ne doit pas exposer de références documentaires " + form);
}
const frenchAuxiliary = vm.runInContext("buildLocalCorpusContext('a mangé')", sandbox);
assert(!frenchAuxiliary.context.includes('Soninké: A'),
  "L’auxiliaire français « a » ne doit pas déclencher seul le pronom soninké A");
const soninkePronounPhrase = vm.runInContext("buildLocalCorpusContext('A xari')", sandbox);
assert(soninkePronounPhrase.context.includes('Soninké: A'),
  "Le pronom court A doit rester recherchable dans une séquence contenant une autre forme soninkée connue");
assert(soninkePronounPhrase.context.includes('Soninké: xari'),
  "La recherche d’une séquence soninkée doit conserver l’autre forme connue");

console.log('UI minimalist redesign, 4-tab reorganization & color palette tests passed!');


// 6. Contrat structurel de l'Académie Soninké (sans modifier son interface).
const academyModal = extractElementById(html, 'academy-modal');
assert(academyModal, 'La fenêtre Académie doit exister');
assert.match(academyModal, /role="dialog"[^>]*aria-modal="true"/,
  'La fenêtre Académie doit être annoncée comme dialogue modal accessible');
assert(academyModal.includes('aria-labelledby="academy-title"'),
  'Le dialogue doit être relié à son titre accessible');
for (const id of [
  'academy-title', 'academy-close', 'academy-progress-label', 'academy-progress-bar',
  'academy-note', 'academy-lessons', 'academy-prev', 'academy-next',
  'academy-page-label', 'academy-quiz', 'academy-quiz-step', 'academy-quiz-question',
  'academy-quiz-options', 'academy-quiz-feedback', 'academy-quiz-next'
]) {
  assert(academyModal.includes('id="' + id + '"'), 'Élément Académie requis : ' + id);
}
for (const level of ['debutant', 'elementaire', 'intermediaire', 'avance', 'maitrise']) {
  assert(academyModal.includes('data-academy-level="' + level + '"'),
    'Le parcours doit conserver le niveau : ' + level);
}
assert.match(academyModal, /aria-live="polite"/,
  'La progression et les retours du quiz doivent être annoncés aux technologies d’assistance');
assert.match(css, /@media\s*\(max-width:\s*560px\)\s*\{[^}]*\.academy-levels\s*\{[^}]*repeat\(3,minmax\(0,1fr\)\)/s,
  'Les niveaux doivent passer sur une grille adaptée aux petits écrans');
assert(css.includes('@media (max-width:560px)') &&
  css.includes('.academy-lesson { grid-template-columns:1fr; }'),
  'Les cartes de leçon doivent s’empiler sur petit écran');
assert.match(css, /\.academy-lesson\s*\{[^}]*grid-template-columns:\s*minmax\(0,1fr\)\s+auto/s,
  'La carte de leçon doit autoriser le rétrécissement du contenu sans débordement horizontal');


// 7. Régressions d'ouverture de l'Académie et de disponibilité du chargement.
const academyJs = fs.readFileSync('academy.js', 'utf8');
assert.match(academyJs, /button\.addEventListener\(["']click["']/,
  'Le bouton Académie doit recevoir directement son gestionnaire de clic');

// 7b. Test comportemental : un clic simulé doit rendre la modale visible.
function academyMockElement(id = '') {
  const classes = new Set();
  const attrs = new Map();
  const listeners = new Map();
  const element = {
    id, textContent: '', innerHTML: '', disabled: false, style: {},
    classList: {
      add: (...values) => values.forEach(value => classes.add(value)),
      remove: (...values) => values.forEach(value => classes.delete(value)),
      contains: value => classes.has(value),
      toggle: (value, force) => {
        const enabled = force === undefined ? !classes.has(value) : !!force;
        if (enabled) classes.add(value); else classes.delete(value);
        return enabled;
      }
    },
    setAttribute: (name, value) => attrs.set(name, String(value)),
    getAttribute: name => attrs.get(name) ?? null,
    addEventListener: (name, callback) => {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(callback);
    },
    dispatch: (name, event = {}) => {
      for (const callback of listeners.get(name) || []) {
        callback({ preventDefault() {}, target: element, currentTarget: element, ...event });
      }
    },
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  return element;
}
const academyElements = new Map();
const academyDocument = {
  readyState: 'complete',
  querySelector(selector) {
    if (!academyElements.has(selector)) academyElements.set(selector, academyMockElement(selector.replace(/^#/, '')));
    return academyElements.get(selector);
  },
  querySelectorAll: () => [],
  addEventListener: () => {},
};
const academySandbox = {
  document: academyDocument,
  localStorage: { getItem: () => null, setItem: () => {} },
  console,
};
vm.createContext(academySandbox);
vm.runInContext(academyJs, academySandbox);
const academyButton = academyDocument.querySelector('#academy-btn');
const academyDialog = academyDocument.querySelector('#academy-modal');
academyButton.dispatch('click');
assert.equal(academyDialog.classList.contains('visible'), true,
  'Un clic sur le bouton doit rendre la modale Académie visible');
assert.equal(academyDialog.getAttribute('aria-hidden'), 'false',
  'La modale doit être exposée après le clic');
assert.equal(academyButton.getAttribute('aria-expanded'), 'true',
  'Le bouton doit refléter l’ouverture de la modale');
assert.match(academyJs, /modal\.classList\.add\("visible"\)/,
  "L'ouverture de l'Académie doit rendre sa modale visible");
assert.match(academyJs, /modal\.setAttribute\("aria-hidden", "false"\)/,
  "La modale doit être annoncée comme visible aux technologies d'assistance");
assert.match(js, /AbortController[\s\S]*?setTimeout\(\(\) => controller\.abort\(\), 10000\)/,
  'Le chargement d’une ressource statique ne doit pas rester bloqué indéfiniment');


// 6. Le référentiel sénégalais distingue strictement ñ et ɲ ; les sources restent internes.
assert.notEqual(
  vm.runInContext("normalizeLexicalKey('xaña')", sandbox),
  vm.runInContext("normalizeLexicalKey('xaɲa')", sandbox),
  'La graphie sénégalaise ñ ne doit pas être fusionnée avec la graphie ɲ'
);
const approvedLexiconText = fs.readFileSync('data/source/liste-lexicale-validee-2026-10-25.csv', 'utf8');
const approvedLexiconRows = vm.runInContext(`parseCSV(${JSON.stringify(approvedLexiconText)}, ';')`, sandbox);
for (const form of ['befe','buki','toori','xamu','xayi','bori','burunjaaji','joppe','tene','jin-xulle','xaye','tinne','yogo','baawo','tugume','aliyatiime','tone','teppu','buga','bexiile','toxono','xaña','yaxi']) {
  assert(approvedLexiconRows.some(row => row.soninke === form), `La forme validée ${form} doit être présente dans le flux lexical actif`);
}
const approvedHomonymsText = fs.readFileSync('data/source/lexique-homonymes-valides-2026-10-25.csv', 'utf8');
const approvedHomonymsRows = vm.runInContext(`parseCSV(${JSON.stringify(approvedHomonymsText)}, ';')`, sandbox);
assert(approvedHomonymsRows.some(row => row.soninke === 'texe' && /natte/i.test(row.francais)), 'Le sens nominal de texe doit rester dans le registre d’homonymes déjà validé');
assert(approvedHomonymsRows.some(row => row.soninke === 'texe' && /fermer/i.test(row.francais)), 'Le sens verbal de texe doit rester dans le registre d’homonymes déjà validé');
assert(approvedHomonymsRows.some(row => row.soninke === 'timi' && /jouer un instrument/i.test(row.francais)), 'Le sens musical de timi doit rester dans le registre d’homonymes déjà validé');
const sourceHiddenMarkup = vm.runInContext("formatEntryBullet({ soninke: 'buki', francais: 'livre', categorie: 'objet', statut: 'valide_par_referent_linguistique', source: 'INTERNAL_SOURCE_SECRET' })", sandbox);
assert(!sourceHiddenMarkup.includes('INTERNAL_SOURCE_SECRET'), 'La provenance ne doit jamais apparaître dans l’interface publique');


// Public responses must never expose document sources or provenance.
const hiddenSample = { id: 'hidden-source-test', soninke: 'Nawari', french: 'Merci', source: 'INTERNAL_SOURCE_SECRET', project_status: 'source not independently revalidated' };
const hiddenSampleBlock = vm.runInContext("formatSampleBlock(" + JSON.stringify(hiddenSample) + ")", sandbox);
assert(!/source|provenance|INTERNAL_SOURCE_SECRET/i.test(hiddenSampleBlock), 'Les fiches de phrases ne doivent pas afficher les sources');
const previousSamples = vm.runInContext('state.samples', sandbox);
vm.runInContext("state.samples = [" + JSON.stringify(hiddenSample) + "]", sandbox);
const hiddenCorpusContext = vm.runInContext("buildLocalCorpusContext('Merci')", sandbox).context;
assert(!/source|provenance|INTERNAL_SOURCE_SECRET/i.test(hiddenCorpusContext) && !hiddenCorpusContext.includes('http://') && !hiddenCorpusContext.includes('https://'), 'Le contexte transmis au modèle ne doit pas contenir de provenance ni d’URL');
const hiddenGrammarAnswer = vm.runInContext("grammarAnswer('Merci')", sandbox);
assert(!/source|provenance|INTERNAL_SOURCE_SECRET/i.test(hiddenGrammarAnswer), 'Les réponses de grammaire ne doivent pas mentionner les sources');
vm.runInContext("state.samples = " + JSON.stringify(previousSamples), sandbox);
assert(!js.includes('sources: retrieved.sources'), 'Le client ne doit pas envoyer les références documentaires à l’API');
assert(!js.includes('**Sources Web :**'), 'L’interface ne doit pas afficher de bibliographie Web');

assert(!js.includes('source lexicale ne fournit pas de glose exploitable'), 'Le dictionnaire public ne doit pas mentionner les sources');
assert(!js.includes('Traduction du dictionnaire · à confirmer'), 'Les statuts publics ne doivent pas nommer les sources documentaires');


// Groupes Sénégal : importés dans le corpus comme candidats, sans exposer la provenance.
const seedPath = 'data/seed/soninke-senegal-groups-v1.jsonl';
const seedRows = fs.readFileSync(seedPath, 'utf8').trim().split(/\r?\n/).map(line => JSON.parse(line));
assert.equal(seedRows.length, 272, 'Le lot initial doit contenir les 272 formes et expressions préparées');
assert.equal(seedRows.filter(row => row.record_type === 'entry').length, 162);
assert.equal(seedRows.filter(row => row.record_type === 'sample').length, 110);
for (const row of seedRows.filter(row => row.record_type === 'entry')) {
  const variants = String(row.variantes || '').split(/[;,|]/).map(value => value.trim().toLocaleLowerCase('fr')).filter(Boolean);
  assert.equal(new Set(variants).size, variants.length, `Les variantes exactes ne doivent pas être répétées (${row.id})`);
}
assert.equal(seedRows.find(row => row.id === 'snk-fam-0011').variantes, 'renme; lenme; leminu');
assert.equal(seedRows.find(row => row.id === 'snk-fam-0033').variantes, 'ñino');
assert(seedRows.every(row => row.statut === 'a_verifier' || row.project_status === 'a_verifier'), 'Aucune entrée du lot ne doit être publiée comme validée sans arbitrage linguistique');
assert(!seedRows.some(row => row.soninke === 'I' && /ils|elles/.test(row.francais)), 'Le candidat pronominal I contradictoire ne doit pas être importé');
assert(seedRows.every(row => row.source_id && row.ref), 'Les métadonnées internes doivent permettre de retrouver la fiche de travail');
assert.equal(seedRows.find(row => row.soninke === 'kaaduuro').source_id, 'UNVERIFIED', 'Le zéro ne doit pas être faussement attribué à une référence qui ne le contient pas');
assert(seedRows.some(row => /ñ/.test(row.soninke)) && seedRows.some(row => /ŋ/.test(row.soninke)), 'La graphie sénégalaise ñ et ŋ doit être conservée');
assert(!seedRows.some(row => /ɲ/.test(row.soninke)), 'Aucune graphie malienne ɲ ne doit être introduite dans le lot Sénégal');
assert(js.includes('const SEED_GROUPS_URL = "data/seed/soninke-senegal-groups-v1.jsonl"'), 'Le lot Sénégal doit être chargé par l’application');
assert(js.includes('fetchTextSafe(SEED_GROUPS_URL)'), 'Le chargement du lot Sénégal doit être effectué avec les autres données du corpus');
assert.equal(vm.runInContext("isEntryPending({ statut: 'a_verifier' })", sandbox), true);
assert.equal(vm.runInContext("isSamplePending({ project_status: 'a_verifier' })", sandbox), true);
const seedPreview = vm.runInContext("formatSampleBlock({soninke:'ñaxamala', french:'artisans', project_status:'a_verifier', source_id:'INTERNAL_SOURCE_SECRET'})", sandbox);
assert(!/source|provenance|INTERNAL_SOURCE_SECRET/i.test(seedPreview), 'Aucune provenance ne doit apparaître dans les fiches du nouveau lot');


// Les variantes lexicales et les sens documentés restent recherchables sans dupliquer les entrées.
vm.runInContext(`
  state.entries = [{ id: 'alias-lemine', soninke: 'lemine', francais: 'enfant', variantes: 'renme; lenme; leminu', statut: 'a_verifier', isCandidate: true }];
  state.samples = [{ id: 'alias-greeting', soninke: 'An wuyi jam', french: 'Bonjour (le matin)', alternatives: ['An wujomu'], project_status: 'a_verifier' }];
  buildAttestationIndexes();
  assert.equal(indexedSoninkeMatches('entries', 'renme')[0].soninke, 'lemine');
  assert.equal(indexedSoninkeMatches('entries', 'leminu')[0].soninke, 'lemine');
  assert.equal(indexedSoninkeMatches('samples', 'An wujomu')[0].soninke, 'An wuyi jam');
`, sandbox);

const hiddenExampleEntry = vm.runInContext("formatEntryBullet({soninke:'kala', francais:'école', exemple_original:'Source: dictionnaire interne, lignes source: 42, https://example.invalid'}, true)", sandbox);
assert(!/source|provenance|dictionnaire|https?:/i.test(hiddenExampleEntry), 'Les notes de provenance ne doivent pas apparaître dans les exemples avancés');
const safeExampleEntry = vm.runInContext("formatEntryBullet({soninke:'kala', francais:'école', exemple_original:'N telle xaran-ra n ya'}, true)", sandbox);
assert(safeExampleEntry.includes('Exemple : N telle xaran-ra n ya'), 'Un véritable exemple linguistique peut rester visible');
