const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('app.js', 'utf8');
const storage = new Map();
// Le banc de couverture bilingue est exécuté avec la suite linguistique principale.
require('./reference-explanation-retrieval.test.cjs');
require('./retrieval-evaluation.test.cjs');
assert(!/speechSynthesis|SpeechSynthesisUtterance|speakUtterance/.test(source));
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  window: {},
  localStorage: { getItem: key => storage.has(key) ? storage.get(key) : null, setItem: (key, value) => storage.set(key, String(value)) },
  fetch: async (url) => {
    try {
      // Les URLs versionnées par query string désignent le même fichier local
      // dans ce banc Node que la ressource HTTP côté navigateur.
      const localPath = String(url).split('?')[0];
      const txt = fs.readFileSync(localPath, 'utf8');
      return { ok: true, text: async () => txt, json: async () => JSON.parse(txt) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
vm.runInContext(`
state.audioByWord.set(normalizeAudioKey('daga'), {url:'audio/daga.wav'});
state.audioByWord.set(normalizeAudioKey('goli'), {url:'audio/goli.wav'});
`, sandbox);
const evaluate = text => vm.runInContext(text, sandbox);

// Les 87 WAV validés du lot du 25 octobre sont indexés depuis un sidecar
// sans réécrire le manifeste historique de 4 Mo ni modifier les audios existants.
const recoveredAudio = JSON.parse(fs.readFileSync('data/voice-memory-recovered-2026-10-25.json', 'utf8'));
const baseVoiceMemory = JSON.parse(fs.readFileSync('data/voice-memory.json', 'utf8'));
assert.equal(recoveredAudio.audio.length, 87, 'Le sidecar doit contenir exactement les 87 WAV validés manquants');
assert.equal(new Set(recoveredAudio.audio.map(item => item.url)).size, 87, 'Les 87 chemins audio doivent être uniques');
assert(recoveredAudio.audio.every(item => fs.existsSync(item.url)), 'Chaque WAV réindexé doit exister dans main');
assert(recoveredAudio.audio.every(item => item.kind === 'voice_clone_validated' &&
  item.validation_date === '2026-10-25' &&
  item.pronunciation_validation === 'validated_by_linguistic_referent'),
  'Chaque enregistrement réindexé doit conserver la validation de prononciation du 25 octobre');
assert(recoveredAudio.audio.every(item =>
  item.translation_status === 'repris_du_lexique_source_a_preserver' &&
  !Object.prototype.hasOwnProperty.call(item, 'lexical_status') &&
  !Object.prototype.hasOwnProperty.call(item, 'traduction_statut')),
  'La validation audio ne doit pas promouvoir les traductions ni les statuts lexicaux');
assert(recoveredAudio.audio.every(item => !baseVoiceMemory.audio.some(base => base.url === item.url)),
  'Le sidecar ne doit pas dupliquer une URL déjà présente dans le manifeste principal');
// Identité orthographique stricte : ñ/ɲ, casse et Unicode NFC.
assert.notEqual(evaluate("normalizeWord('xaña')"), evaluate("normalizeWord('xaɲa')"),
  'La recherche lexicale ne doit pas fusionner ñ et ɲ');
assert.notEqual(evaluate("normalizeSoninkeOrtho('xaña')"), evaluate("normalizeSoninkeOrtho('xaɲa')"),
  'La recherche orthographique ne doit pas fusionner ñ et ɲ');
assert.notEqual(evaluate("normalizeAudioKey('xaña')"), evaluate("normalizeAudioKey('xaɲa')"));
assert.equal(evaluate("normalizeAudioKey('Xaña')"), evaluate("normalizeAudioKey('xaña')"));
assert.equal(evaluate("normalizeAudioKey('xaña')"), evaluate("normalizeAudioKey('xaña')"));
evaluate("state.audioByWord.set(normalizeAudioKey('xaña'), {url:'audio/xana.wav', text:'xaña'})");
evaluate("state.audioByWord.set(normalizeAudioKey('xaɲa'), {url:'audio/xanya.wav', text:'xaɲa'})");
assert.equal(evaluate("findAudioInfo('xaña').url"), 'audio/xana.wav');
assert.equal(evaluate("findAudioInfo('xaɲa').url"), 'audio/xanya.wav');
evaluate("state.audioByWord.delete(normalizeAudioKey('xaña')); state.audioByWord.delete(normalizeAudioKey('xaɲa'))");
// Les équivalences phonétiques concurrentes ne choisissent jamais un audio arbitraire.
evaluate("registerAudioOrtho(normalizeSoninkeOrtho('xaɲa'), {url:'audio/xanya.wav', text:'xaɲa'})");
evaluate("registerAudioOrtho(normalizeSoninkeOrtho('xanya'), {url:'audio/xanya-variant.wav', text:'xanya'})");
assert.equal(evaluate("findAudioInfo('xaɲa')"), null);
assert.equal(evaluate("findAudioInfo('xanya')"), null);
assert.equal(evaluate("buildSoninkePhraseSegments('daga goli').length"), 2);

// Chaque paire de réponse expose son propre audio, mot par mot.
const wordPairHtml = evaluate("renderSoninkePair('daga', 'aller', 'mot')");
assert(wordPairHtml.includes('data-audio-word="daga"'), 'Une paire lexicale doit exposer le bouton audio du mot');
assert(!/data-audio-word="daga"[\s\S]*?disabled/.test(wordPairHtml), 'Un mot avec audio de référence doit avoir un bouton actif');

// Une phrase attestée peut utiliser son enregistrement complet ou être assemblée
// à partir de tous ses mots enregistrés, jamais à partir d'une couverture partielle.
evaluate("PHRASEBOOK.push({fr:'aller travailler',snk:'daga goli',alt:[],note:'phrase attestée de test'})");
const fullPhrasePairHtml = evaluate("renderSoninkePair('daga goli', 'aller travailler', 'phrase')");
assert(fullPhrasePairHtml.includes('data-audio-word="daga goli"'), 'Une phrase attestée doit exposer son bouton audio');
assert(!/data-audio-word="daga goli"[\s\S]*?disabled/.test(fullPhrasePairHtml), 'Une phrase intégralement couverte doit avoir un bouton actif');

evaluate("PHRASEBOOK.push({fr:'aller inconnu',snk:'daga zorbax',alt:[],note:'phrase attestée de test'})");
const incompletePhrasePairHtml = evaluate("renderSoninkePair('daga zorbax', 'aller inconnu', 'phrase')");
assert(incompletePhrasePairHtml.includes('data-audio-word="daga zorbax"'), 'Une phrase sans couverture audio doit garder une indication audio');
assert(/data-audio-word="daga zorbax"[\s\S]*?disabled/.test(incompletePhrasePairHtml), 'Une phrase incomplète doit avoir un bouton désactivé');
assert.equal(evaluate("buildSoninkePhraseSegments('daga inconnu').length"), 0);
assert.equal(evaluate("buildSoninkePhraseSegments('').length"), 0);
assert.equal(evaluate("buildAvailableAudioSegments('daga inconnu goli').length"), 2,
  'Les segments audio disponibles doivent être récupérés même si un mot manque');
assert.equal(evaluate("buildAvailableAudioSegments('daga inconnu daga').length"), 2,
  'La lecture partielle doit conserver les répétitions et leur ordre');
assert.equal(evaluate("renderSoninkePair('daga inconnu goli', 'phrase indicative', 'phrase').includes('Forme non affichée')"), true,
  'Une phrase sans attestation exacte ne doit pas être présentée comme du soninké validé');
assert.equal(evaluate("renderSoninkePair('daga inconnu goli', 'phrase indicative', 'phrase').includes('daga inconnu goli')"), false,
  'Une forme inconnue doit être masquée plutôt que validée par la seule présence de segments audio');
assert.equal(evaluate("explainFrench('**Xa wouy Diom**').includes('bonjour')"), true);
assert.equal(evaluate("soninkeForms('**Titre inconnu**').length"), 0);

(async () => {
  await evaluate('loadAllData()');

  const inlineAudioHtml = evaluate("renderMarkdown('Daga goli')");
  assert.equal((inlineAudioHtml.match(/data-audio-word=/g) || []).length, 0,
    "Les réponses ne doivent plus afficher un bouton audio à côté de chaque mot");
  assert.equal(evaluate("soninkeForms('Daga goli').length"), 2,
    "Les mots soninkés avec WAV doivent rester détectés pour la lecture groupée");
  const quotedAudioHtml = evaluate("renderMarkdown('Le mot « daga » signifie partir.')");
  assert.equal((quotedAudioHtml.match(/data-audio-word=/g) || []).length, 0,
    "Un mot cité ne doit pas recevoir un bouton audio individuel");
  assert(evaluate("soninkeForms('Le mot « daga » signifie partir.').includes('daga')"),
    "Un mot cité doit rester disponible pour la lecture groupée");
  const markedAudioHtml = evaluate("renderMarkdown('{{pair:daga|partir|mot}}')");
  assert.equal((markedAudioHtml.match(/data-audio-word=/g) || []).length, 1,
    "Une carte balisée doit exposer le bouton audio de sa forme");
  assert.equal(evaluate("soninkeForms('{{pair:daga|partir|mot}}').length"), 1,
    "Une forme balisée doit rester disponible pour la commande unique");

  const wordCardHtml = evaluate("renderSoninkePair('daga', 'partir', 'mot')");
  assert(!wordCardHtml.includes('class="response-audio-player"'),
    "Une carte de mot utilise un bouton audio compact, pas un lecteur encombrant");
  assert(wordCardHtml.includes('data-audio-word="daga"'),
    "Une carte de mot doit exposer son propre bouton audio");
  const phraseCardHtml = evaluate("renderSoninkePair('daga goli', 'travailler en partant', 'phrase')");
  assert(!phraseCardHtml.includes('class="response-audio-player"'),
    "Une phrase utilise un bouton compact, pas un lecteur encombrant");
  assert(phraseCardHtml.includes('data-audio-word="daga goli"'),
    "Une phrase attestée et intégralement couverte doit exposer son bouton audio");

  // Les leçons et l'identité utilisent un rendu pédagogique sans Markdown brut.
  const lessonHtml = evaluate("renderMarkdown('## Leçon 1 : Exprimer son intention\\n\\n🇸🇳 N ga moula na Soninkanxannen xara\\n🔊 Écouter la prononciation\\n🇫🇷 Je veux apprendre la langue soninké.\\n\\n## 📖 Comprendre la phrase\\nExplication contrôlée.\\n\\n## 🎯 S’entraîner\\nRépète la phrase.')");
  assert(lessonHtml.includes('class="lesson-card"'), 'Une réponse structurée en leçon doit devenir une carte pédagogique');
  assert(lessonHtml.includes('class="lesson-card-title"') && !lessonHtml.includes('##'), 'Les titres Markdown doivent être rendus sans préfixes visibles');
  assert(lessonHtml.includes('N ga moula na Soninkanxannen xara') && lessonHtml.includes('Je veux apprendre la langue soninké.'), 'La paire soninké-français doit être rendue dans une fiche');
  assert.equal(evaluate("attestationOf('N ga moula na Soninkanxannen xara').level"), 'referent',
    'La phrase fournie par le référent doit conserver son statut exact de validation');
  assert.equal(evaluate("attestationOf('N toxo ...').level"), 'corpus',
    'La validation explicite d’une phrase ne doit pas être étendue aux autres phrases du livret');
  const safePairHtml = evaluate("renderSoninkePair('N ga moula na Soninkanxannen xara', 'glose \\\" onmouseover=\\\"alert(1)', 'phrase')");
  assert(!safePairHtml.includes(' onmouseover="alert(1)'), 'Les gloses des fiches ne doivent pas injecter d’attribut HTML');
  assert(safePairHtml.includes('&quot;'), 'Les attributs des fiches doivent échapper les guillemets');
  const identity = evaluate("generateResponse('Qui es-tu ?')");
  assert(identity.includes("Je suis SoninkeGPT, ton assistant dédié à la découverte et à l'apprentissage de la langue soninkée."),
    'La présentation officielle de SoninkeGPT doit être utilisée');
  assert(identity.includes("grâce à un corpus linguistique et audio authentique."),
    'La présentation doit rappeler le corpus linguistique et audio authentique');

  // Les formes soninkées exactes utilisent l'index lexical sans perdre les sens concurrents.
  const indexedTimi = evaluate("lookupTerm('Timi').exact.map(entry => entry.francais)");
  assert(indexedTimi.includes("Sentir") && indexedTimi.includes("Jouer un instrument de musique"),
    "L'accès indexé doit conserver les deux sens documentés de Timi");
  const indexedTa = evaluate("lookupTerm('Ta').exact.map(entry => entry.francais)");
  assert(indexedTa.includes("Une fois") && indexedTa.some(gloss => /jambe|pied/i.test(gloss)),
    "L'accès indexé doit conserver les sens distincts de Ta");

  // L'API d'attestation expose tous les sens correspondants sans les concaténer.
  const taAttestation = evaluate("attestationOf('Ta')");
  const taSenses = taAttestation.entryMatches.map(entry => entry.francais);
  assert(taSenses.includes("Une fois") && taSenses.some(gloss => /jambe|pied/i.test(gloss)),
    "L'attestation de Ta doit exposer séparément ses deux sens validés");
  assert(taAttestation.entryMatches.length >= 3,
    "L'attestation de Ta doit conserver les deux sens validés et toute entrée concurrente");
  assert(taAttestation.entryMatches.filter(entry => /valide_par_referent/i.test(entry.statut)).length >= 2,
    "Les deux sens validés de Ta doivent rester validés, variantes comprises");
  assert(taAttestation.entryMatches.some(entry => /source_externe_a_verifier|atteste_source_externe/i.test(entry.statut)),
    "L'entrée externe de Ta doit rester distincte et conserver son statut");
  assert.equal(taAttestation.entry.francais, "Membre inférieur, jambe + pied",
    "Le champ historique entry doit rester disponible pour compatibilité");

  const tiAttestation = evaluate("attestationOf('Ti')");
  const tiSenses = tiAttestation.entryMatches.map(entry => entry.francais);
  assert(tiSenses.includes("Dire") && tiSenses.some(gloss => /instrument/i.test(gloss)),
    "L'attestation de Ti doit exposer séparément « Dire » et « Avec (instrument) »");


  // Lot lexical utilisateur du 2026-12-20 : formes ajoutées sans écraser
  // les variantes préexistantes ni promouvoir les sens concurrents au rang validé.
  const userFForms = [
    ["fankalalle", "Eczéma / affection dermatologique"],
    ["fankaleele", "Eczéma / affection dermatologique"],
    ["fanqalaane", "Eczéma / affection dermatologique"],
    ["faqiile", "Conscience, intelligence"],
    ["faqire", "Pauvre, indigent"],
    ["faragi", "Soulagement, joie"],
    ["faranxansi", "Gratte"],
    ["faranxansiye", "Grattage"]
  ];
  for (const [form, gloss] of userFForms) {
    const matches = evaluate("state.entries.filter(entry => normalizeWord(entry.soninke) === " + JSON.stringify(form) + ")");
    assert.equal(matches.length, 1, "La forme " + form + " doit être indexée une seule fois");
    assert.equal(matches[0].francais, gloss, "La glose fournie pour " + form + " doit être conservée");
    assert.equal(matches[0].isCandidate, false, "La forme " + form + " doit être reconnue comme validée par le référent");
    assert.equal(matches[0].statut, "valide_par_referent_linguistique", "Le statut validé de " + form + " doit être conservé");
  }
  assert(evaluate("lookupTerm('faranxansi').exact.length") > 0,
    "La recherche exacte doit retrouver faranxansi sans supprimer les variantes documentées concurrentes");

  // Banc de rappel sur des entrées réellement présentes dans le corpus validé.
  const realCorpusCases = [
    ["professeur", "Xaranmoxo"],
    ["bicyclette", "Welo"],
    ["mardi", "Talaata"],
    ["Ñiine", "Ñiine"]
  ];
  for (const [query, expectedForm] of realCorpusCases) {
    const result = evaluate("buildLocalCorpusContext(" + JSON.stringify(query) + ")");
    assert(result.context.includes("Soninké: " + expectedForm),
      "La recherche réelle « " + query + " » doit retrouver " + expectedForm);
    assert(result.sources.length <= 10,
      "La recherche réelle doit respecter le plafond API de 10 références");
  }
  // Les commandes de traduction doivent être retirées avant le rapprochement exact des phrases.
  evaluate(`PHRASEBOOK.push({
    fr: "tu as mangé le riz",
    snk: "qzáritest phrase wrapper fixture",
    alt: [],
    note: "fixture de recherche"
  })`);
  const wrappedExactPhrase = evaluate("buildLocalCorpusContext('Traduis « tu as mangé le riz » en soninké')");
  assert(wrappedExactPhrase.context.includes("Soninké: qzáritest phrase wrapper fixture"),
    "Une phrase entre guillemets doit être recherchée sans le préfixe et le suffixe de commande");
  const wrappedExactLine = wrappedExactPhrase.context.split("\n").find((line) =>
    line.includes("Soninké: qzáritest phrase wrapper fixture"));
  const wrappedExactScore = Number.parseInt((wrappedExactLine || "").split("Score de recherche: ")[1], 10);
  assert(wrappedExactScore >= 1200,
    "Une phrase exacte doit recevoir un score prioritaire, même avec les bonus de séquence");
  evaluate("PHRASEBOOK.pop()");
  const unquotedNaturalCommand = evaluate("buildLocalCorpusContext('comment dit-on bonjour maman en soninké')");
  assert(unquotedNaturalCommand.context.includes("Soninké: an wouydiom ma"),
    "Une question naturelle sans guillemets doit aussi être ramenée à l'expression recherchée");

  // Les flexions régulières françaises améliorent le rappel sans modifier les graphies du corpus.
  evaluate(`state.entries.push({
    soninke: "qzáritest flexion fixture",
    francais: "je mange une pomme",
    variantes: "",
    definition: "",
    exemple_original: "",
    categorie: "expression",
    statut: "validated corpus source"
  })`);
  const inflectedFrenchQuery = evaluate("buildLocalCorpusContext('manger pommes').context");
  assert(inflectedFrenchQuery.includes("Soninké: qzáritest flexion fixture"),
    "La recherche doit rapprocher « manger » de « mange » et « pommes » de « pomme »");
  evaluate("state.entries.pop()");

  // Les synonymes français ne sont recherchables que s'ils sont explicitement renseignés.
  evaluate(`state.entries.push({
    soninke: "qzáritest synonym fixture",
    francais: "professeur",
    synonymes_fr: "enseignant; instituteur",
    variantes: "",
    definition: "",
    exemple_original: "",
    categorie: "nom",
    statut: "validated corpus source"
  })`);
  const explicitSynonymContext = evaluate("buildLocalCorpusContext('enseignant').context");
  assert(explicitSynonymContext.includes("Soninké: qzáritest synonym fixture"),
    "Un synonyme français explicite doit retrouver l'entrée liée");
  assert(explicitSynonymContext.includes("Synonymes français attestés: enseignant; instituteur"),
    "Le contexte doit préserver le champ de synonymes sans créer de relation implicite");
  assert(evaluate("lookupTerm('enseignant').exact.some(entry => entry.soninke === 'qzáritest synonym fixture')"),
    "La recherche locale du lexique doit aussi retrouver un synonyme français explicite");
  evaluate("state.entries.pop()");

  // Les variantes partagées par plusieurs entrées ne doivent jamais fusionner
  // des sens distincts ni effacer leurs statuts de validation.
  const ambiguousVariantContext = evaluate("buildLocalCorpusContext('gomme').context");
  assert(ambiguousVariantContext.includes("Soninké: noxo | Français: ventre"),
    "La variante « gomme » doit conserver le sens associé à noxo");
  assert(ambiguousVariantContext.includes("Soninké: gonme | Français: estomac"),
    "La même variante « gomme » doit aussi conserver le sens associé à gonme");
  assert(ambiguousVariantContext.includes("Validation: à vérifier"),
    "Le statut de la relation source externe doit rester visible");
  assert(ambiguousVariantContext.includes("Validation: à concilier"),
    "Le statut de la relation à concilier doit rester distinct et visible");

  // Une définition peut avoir un statut de validation distinct de celui de l'entrée.
  // Le contexte IA doit conserver cette nuance au lieu de présenter la définition comme confirmée.
  const provisionalDefinitionContext = evaluate("buildLocalCorpusContext('tewe').context");
  assert(provisionalDefinitionContext.includes("Définition (a_clarifier): Assister à un événement, y être présent."),
    "La définition réelle SNK-LEX-0026 doit transmettre son statut propre « a_clarifier » au modèle");
  const draftedDefinitionContext = evaluate("buildLocalCorpusContext('daga').context");
  assert(draftedDefinitionContext.includes("Définition (redigee_a_valider): Partir, quitter un lieu pour aller ailleurs."),
    "La définition réelle SNK-LEX-0001 doit transmettre le statut redigee_a_valider");
  const draftedDefinitionBullet = evaluate("formatEntryBullet(state.entries.find(entry => entry.id === 'SNK-LEX-0001'))");
  assert(draftedDefinitionBullet.includes("sens à confirmer"),
    "Une définition rédigée à valider ne doit pas être présentée comme une glose confirmée");
  const validatedDerivedBullet = evaluate("formatEntryBullet(state.entries.find(entry => entry.id === 'SNK-LEX-0965'))");
  assert(!validatedDerivedBullet.includes("glose à vérifier"),
    "Le statut forme_derivee_du_verbe ne doit pas être confondu avec une définition non validée");
  assert.equal(evaluate("lookupPhrasebook('comment allez-vous').length > 0 && lookupPhrasebook('comment allez-vous').every(phrase => isPhrasebookPending(phrase))"), true,
    "La formule « comment allez-vous » issue d'une source externe doit rester candidate après le rappel du phrasebook");
  const externalPhraseResponse = evaluate("formatRichTermResponse('comment allez-vous', { exact: [], starts: [], contains: [] }, lookupPhrasebook('comment allez-vous'), 'auto')");
  assert(externalPhraseResponse.includes("sens à confirmer"),
    "Une expression candidate ne doit pas être présentée comme une traduction confirmée dans la réponse");
  const homographicVariantContext = evaluate("buildLocalCorpusContext('bogu').context");
  assert(homographicVariantContext.includes("Soninké: bugu | Français: sortir"),
    "La variante partagée « bogu » doit retrouver l'entrée bugu");
  assert(homographicVariantContext.includes("Soninké: bukku | Français: fermenter"),
    "La variante partagée « bogu » doit aussi retrouver l'entrée bukku sans fusionner les sens");

  for (const pronoun of ["A", "I", "O"]) {
    const result = evaluate("buildLocalCorpusContext(" + JSON.stringify(pronoun) + ")");
    assert(result.context.includes("Soninké: " + pronoun),
      "Le pronom validé du corpus " + pronoun + " doit être retrouvable seul");
  }

  // À recouvrement de mots égal, la relation dont le sens français conserve
  // la séquence de la question doit précéder une relation aux mots dispersés.
  evaluate(`state.entries.push(
    { soninke: "qzáritest sequence exact", francais: "professeur de mathématiques", variantes: "", definition: "", exemple_original: "", categorie: "nom", statut: "validated corpus source" },
    { soninke: "qzáritest sequence diffuse", francais: "professeur passionné de langues et mathématiques", variantes: "", definition: "", exemple_original: "", categorie: "nom", statut: "validated corpus source" }
  )`);
  const orderedPhraseContext = evaluate("buildLocalCorpusContext('professeur mathématiques').context");
  const orderedPhraseIndex = orderedPhraseContext.indexOf("Soninké: qzáritest sequence exact");
  const diffusePhraseIndex = orderedPhraseContext.indexOf("Soninké: qzáritest sequence diffuse");
  assert(orderedPhraseIndex >= 0 && diffusePhraseIndex >= 0 && orderedPhraseIndex < diffusePhraseIndex,
    "À couverture lexicale comparable, la séquence française cohérente doit être classée avant les mots dispersés");
  evaluate("state.entries.splice(-2, 2)");

  evaluate(`state.entries.push({ soninke: "qzáritest noteonly fixture", francais: "objet lexical fixture", categorie: "nom", definition: "", exemple_original: "", statut: "validated corpus source" })`);
  assert.equal(evaluate("buildLocalCorpusContext('nom').context.includes('qzáritest noteonly fixture')"), false,
    "Une catégorie grammaticale est une métadonnée, pas un sens lexical qui doit déclencher une recherche");
  assert.equal(evaluate("buildLocalCorpusContext('objet lexical fixture').context.includes('qzáritest noteonly fixture')"), true,
    "Le sens français de l’entrée doit rester recherchable sans utiliser sa catégorie");
  evaluate("state.entries.pop()"); // Ne pas laisser la fixture influencer les tests suivants.

  evaluate(`state.entries.push({ soninke: "qzáritest example-note fixture", francais: "sens lexical neutre fixture", definition: "", exemple_original: "motrare provenance import uniquement", categorie: "nom", statut: "validated corpus source" })`);
  assert.equal(evaluate("buildLocalCorpusContext('motrare provenance import uniquement').context.includes('qzáritest example-note fixture')"), false,
    "Une note d'import dans exemple_original ne doit pas être interprétée comme une traduction");
  assert.equal(evaluate("buildLocalCorpusContext('sens lexical neutre fixture').context.includes('qzáritest example-note fixture')"), true,
    "Le sens français réel reste recherchable lorsque la note d'import est exclue");
  evaluate("state.entries.pop()");

  // Fixtures synthétiques : les tons et le statut s'appliquent à chaque relation,
  // pas à la forme agrégée ni à la première ligne rencontrée.
  evaluate(`PHRASEBOOK.push(
    { fr: "sens confirmé fixture", snk: "qzáritest", alt: [], note: "forme confirmée par le référent" },
    { fr: "deuxième sens confirmé fixture", snk: "qzáritest", alt: [], note: "forme confirmée par le référent" },
    { fr: "sens candidat fixture", snk: "qzáritest", alt: [], note: "source externe à confirmer" },
    { fr: "autre ton fixture", snk: "qzàritest", alt: [], note: "forme confirmée par le référent" },
    { fr: "expression sens partagé fixture", snk: "qzári test", alt: [], note: "forme confirmée par le référent" },
    { fr: "expression sens partagé fixture", snk: "qzàri test", alt: [], note: "forme confirmée par le référent" },
    { fr: "expression sens partagé fixture", snk: "qzári test", alt: [], note: "source externe à confirmer" },
    { fr: "sens neutre fixture", snk: "qzáritest noteonly fixture", alt: [], note: "motrare provenance uniquement" }
  )`);
  assert.equal(evaluate("buildLocalCorpusContext('motrare provenance uniquement').context.includes('qzáritest noteonly fixture')"), false,
    "Une note de provenance ne doit pas faire remonter une expression comme si elle contenait ce sens");
  assert.equal(evaluate("buildLocalCorpusContext('sens neutre fixture').context.includes('qzáritest noteonly fixture')"), true,
    "Le sens français réel de l'expression doit rester recherchable");

  // Une marque tonale reste explicite même au milieu d'une question française.
  // Le mot français « signifie » ne doit pas neutraliser le contraste kàri/kári.
  evaluate(`state.entries.push(
    { soninke: "qzáritest", francais: "sens avec ton aigu fixture", variantes: "", definition: "", exemple_original: "", categorie: "nom", statut: "validated corpus source" },
    { soninke: "qzàritest", francais: "sens avec ton grave fixture", variantes: "", definition: "", exemple_original: "", categorie: "nom", statut: "validated corpus source" }
  )`);
  const tonedFrenchQuestion = evaluate("buildLocalCorpusContext('Que signifie qzàritest ?').context");
  assert(tonedFrenchQuestion.includes("Soninké: qzàritest"),
    "Une question française doit retrouver la forme portant le ton explicitement saisi");
  assert(!tonedFrenchQuestion.includes("Soninké: qzáritest"),
    "Le contexte français ne doit pas neutraliser le ton et faire remonter une forme concurrente");
  evaluate("state.entries.splice(-2, 2)");
  assert(evaluate("lookupPhrasebook('qzáritest').length") >= 2,
    "Une requête tonalisée doit conserver les relations confirmée et candidate de qzáritest");
  assert.equal(evaluate("lookupPhrasebook('qzáritest').some(p => isPhrasebookPending(p))"), true,
    "Le statut candidat doit rester attaché à sa relation");
  assert.equal(evaluate("lookupPhrasebook('qzáritest').some(p => !isPhrasebookPending(p))"), true,
    "La relation confirmée de la même forme doit rester confirmée");
  assert.equal(evaluate("lookupPhrasebook('qzáritest').some(p => p.fr === 'sens confirmé fixture')"), true,
    "Le premier sens doit rester une relation indépendante");
  assert.equal(evaluate("lookupPhrasebook('qzáritest').some(p => p.fr === 'deuxième sens confirmé fixture')"), true,
    "Un deuxième sens confirmé de la même forme doit rester séparé");
  assert.equal(evaluate("lookupPhrasebook('qzáritest').some(p => p.fr.includes('deuxième sens confirmé fixture, sens confirmé fixture'))"), false,
    "Les sens distincts ne doivent pas être concaténés dans une seule traduction");
  assert.equal(evaluate("lookupPhrasebook('qzàritest').some(p => p.fr.includes('autre ton fixture'))"), true,
    "Une marque tonale explicite doit retrouver la forme correspondante");
  assert.equal(evaluate("lookupPhrasebook('qzàritest').some(p => p.fr.includes('sens confirmé fixture'))"), false,
    "Une marque tonale explicite ne doit pas fusionner qzàritest avec qzáritest");
  assert.equal(evaluate("lookupPhrasebook('qzaritest').some(p => p.fr.includes('sens confirmé fixture'))"), true,
    "Une requête sans ton peut retrouver une forme candidate sans arbitrage");
  assert.equal(evaluate("lookupPhrasebook('qzaritest').some(p => p.snk === 'qzàritest')"), true,
    "Une requête sans ton doit pouvoir proposer une seconde forme tonale comme candidate distincte");
  assert.equal(evaluate("isAttestedSoninkeSpan('qzáritest')"), true,
    "Une relation confirmée ne doit pas être déclassée par une relation candidate homonyme");
  assert.equal(evaluate("attestationOf('qzáritest').level"), "corpus",
    "L'attestation doit préférer la relation confirmée à la relation candidate");
  assert.equal(evaluate("attestationOf('qzáritest').phrase.snk"), "qzáritest",
    "L'attestation d'une forme tonalisée doit conserver sa graphie exacte");
  // Une relation candidate du livret ne doit pas masquer une attestation indépendante.
  evaluate(`PHRASEBOOK.push({ fr: "relation livret candidate cross-source fixture", snk: "qzári cross evidence fixture", alt: [], note: "source externe à confirmer" });
    state.samples.push({ soninke: "qzári cross evidence fixture", french: "exemple corpus confirmé cross-source fixture", project_status: "validated corpus source" });`);
  assert.equal(evaluate("isAttestedSoninkeSpan('qzári cross evidence fixture')"), true,
    "Une relation candidate du livret ne doit pas bloquer un exemple confirmé indépendant");
  assert.equal(evaluate("attestationOf('qzári cross evidence fixture').level"), "corpus",
    "Un exemple confirmé indépendant peut établir l'attestation de la forme");
  assert.equal(evaluate("attestationOf('qzári cross evidence fixture').sample.french"), "exemple corpus confirmé cross-source fixture",
    "L'attestation doit identifier l'exemple indépendant, sans modifier la relation candidate du livret");
  assert.equal(evaluate("lookupPhrasebook('qzári cross evidence fixture').some(p => isPhrasebookPending(p))"), true,
    "La relation du livret doit rester candidate même si une autre source atteste la forme");

  assert.equal(evaluate("attestationOf('qzàritest').phrase.snk"), "qzàritest",
    "Une autre forme tonale doit garder sa propre relation d'attestation");
  assert.equal(evaluate("matchesSoninkeForm('qzáritest', 'qzàritest')"), false,
    "Les formes lexicales portant des tons différents ne doivent pas partager une attestation exacte");
  assert.equal(evaluate("matchesSoninkeForm('qzáritest', 'qzaritest')"), true,
    "Une requête sans ton peut rester compatible avec une forme tonalisée");
  assert.equal(evaluate("hasExplicitToneMark('á')"), true,
    "Une marque tonale explicite doit être reconnue");
  assert.equal(evaluate("hasExplicitToneMark('ñ')"), false,
    "Le tilde de ñ est orthographique et ne doit pas être traité comme un ton");
  assert.equal(evaluate("isSamplePending({project_status: 'source not independently revalidated; no TTS audio'})"), true,
    "Un exemple non revalidé ne doit pas devenir une traduction confirmée par la recherche exacte");
  assert.equal(evaluate("isEntryPending({statut: 'source_externe_a_confirmer'})"), true,
    "Une entrée lexicale externe doit conserver son statut candidat dans les réponses");
  assert(evaluate("formatEntryBullet({soninke:'qzáritest', francais:'glose candidate fixture', statut:'a_verifier'})").includes("sens à confirmer"),
    "Une glose lexicale candidate doit être signalée dans les résultats lexicaux");
  assert(!evaluate("formatRichTermResponse('fixture', { exact: [{ id: 'candidate-fixture', soninke: 'qzáritest', francais: 'glose candidate fixture', statut: 'a_verifier' }], starts: [], contains: [] }, [], 'all')").includes("glose candidate fixture"),
    "Le résultat lexical principal doit afficher le statut candidat, pas seulement la liste secondaire");
  evaluate(`state.entries.push({ soninke: "qzáritest lexstatus fixture", francais: "glose candidate", statut: "a_verifier" })`);
  assert.equal(evaluate("isAttestedSoninkeSpan('qzáritest lexstatus fixture')"), false,
    "Une entrée lexicale candidate ne doit pas suffire à confirmer une forme");
  assert.equal(evaluate("attestationOf('qzáritest lexstatus fixture').level"), "review",
    "Une forme issue uniquement d'une entrée candidate doit rester à vérifier");
  evaluate(`state.entries.push({ soninke: "qzáritest lexstatus fixture", francais: "glose confirmée", statut: "valide_par_referent_linguistique" })`);
  assert.equal(evaluate("isAttestedSoninkeSpan('qzáritest lexstatus fixture')"), true,
    "Une entrée confirmée doit primer sur une entrée candidate de même forme");
  assert.equal(evaluate("attestationOf('qzáritest lexstatus fixture').level"), "referent",
    "L'attestation confirmée doit primer sur une candidate homonyme");
  evaluate("state.entries.splice(state.entries.length - 2, 2)");
  assert.equal(evaluate("matchesSoninkeForm('ɲa', 'ña')"), true,
    "L'équivalence ñ/ɲ doit rester disponible sans perdre l'identité consonantique");
  evaluate(`state.samples.push({ soninke: "qzáritest sample", french: "phrase échantillon à vérifier fixture", project_status: "source not independently revalidated; no TTS audio" })`);
  assert.equal(evaluate("isAttestedSoninkeSpan('qzáritest sample')"), false,
    "Un exemple non revalidé ne doit pas suffire à attester une forme complète");
  assert.equal(evaluate("attestationOf('qzáritest sample').level"), "review",
    "Une forme issue uniquement d'un exemple non revalidé doit rester à vérifier");
  evaluate(`state.samples.push({ soninke: "qzáritest sample", french: "phrase échantillon confirmée fixture", project_status: "validated by independent referent" })`);
  assert.equal(evaluate("isAttestedSoninkeSpan('qzáritest sample')"), true,
    "Une relation d'exemple confirmée doit primer sur une relation candidate distincte");
  assert.equal(evaluate("attestationOf('qzáritest sample').level"), "corpus",
    "Une relation d'exemple confirmée doit rétablir l'attestation sans effacer la candidate");
  const sampleStatusReply = evaluate("generateResponse('phrase échantillon à vérifier fixture')");
  assert(sampleStatusReply.includes("reste à confirmer avant toute traduction"),
    "Une paire d'exemple non revalidée doit rester signalée dans une recherche française exacte");
  const lexicalSampleReply = evaluate("formatRichTermResponse('qzáritest', { exact: [], starts: [], contains: [] }, [], 'all')");
  assert(!lexicalSampleReply.includes("phrase échantillon à vérifier fixture") && lexicalSampleReply.includes("phrase échantillon confirmée fixture"),
    "Une recherche lexicale doit aussi conserver le statut des exemples non revalidés");
  const phraseSampleReply = evaluate("buildSingleOrPhraseAnswer('', ['qzáritest', 'sample'], 'all')");
  assert(phraseSampleReply.includes("sens à confirmer"),
    "Une recherche de phrase doit conserver le statut des exemples non revalidés");
  const grammarPhraseReply = evaluate("grammarAnswer('expression sens partagé fixture')");
  assert(grammarPhraseReply.includes("qzári test") && grammarPhraseReply.includes("qzàri test"),
    "La réponse grammaticale exacte doit afficher toutes les formes concurrentes du répertoire");
  assert(grammarPhraseReply.includes("à vérifier avec le référent"),
    "La réponse grammaticale exacte doit conserver le statut candidat de chaque relation");
  assert.equal(grammarPhraseReply.includes(String.fromCharCode(92) + "n"), false,
    "Les annotations de statut doivent utiliser de vrais retours à la ligne, pas le texte littéral \\n");

  evaluate(`state.samples.push(
    { soninke: "qzári phrase fixture", french: "phrase complète multi-sens fixture", project_status: "validated corpus source" },
    { soninke: "qzàri phrase fixture", french: "phrase complète multi-sens fixture", project_status: "source not independently revalidated" }
  )`);
  const grammarSampleReply = evaluate("grammarAnswer('phrase complète multi-sens fixture')");
  assert(grammarSampleReply.includes("qzári phrase fixture") && grammarSampleReply.includes("qzàri phrase fixture"),
    "La réponse grammaticale exacte doit conserver plusieurs exemples français identiques");
  assert(grammarSampleReply.includes("validation linguistique reste à confirmer"),
    "Un exemple non revalidé doit rester explicitement candidat dans la réponse grammaticale");
  const richAmbiguousReply = evaluate("formatRichTermResponse('expression sens partagé fixture', { exact: [], starts: [], contains: [] }, lookupPhrasebook('expression sens partagé fixture'), 'all')");
  assert(richAmbiguousReply.includes("qzári test") && richAmbiguousReply.includes("qzàri test"),
    "La réponse lexicale riche doit afficher toutes les formes concurrentes du livret");
  assert(richAmbiguousReply.includes("plusieurs formulations possibles"),
    "La première forme affichée ne doit pas sembler être l'unique traduction préférée");
  const exactPhraseReply = evaluate("generateResponse('expression sens partagé fixture')");
  assert(exactPhraseReply.includes("qzári test") && exactPhraseReply.includes("qzàri test"),
    "Une traduction française exacte doit conserver deux formes soninkées tonalement distinctes");
  assert(exactPhraseReply.includes("sens à confirmer"),
    "Une correspondance candidate doit rester signalée dans la réponse française exacte");
  const phraseFallback = evaluate("composeLexicalPhraseFallback('expression sens partagé fixture')");
  assert(phraseFallback.mapped.some(item => item.snk === "qzári test") &&
    phraseFallback.mapped.some(item => item.snk === "qzàri test"),
    "Une expression incluse dans une phrase plus longue doit conserver toutes ses formes possibles");
  assert(phraseFallback.mapped.filter(item => item.ambiguous).length >= 2,
    "Les alternatives lexicales doivent être explicitement signalées comme ambiguës");
  assert.equal(phraseFallback.sentence, "",
    "Aucune phrase ne doit être composée en concaténant des alternatives concurrentes");
  const sentenceRecall = evaluate("buildSingleOrPhraseAnswer('', ['expression sens partagé fixture', 'bonus'], 'all')");
  assert(sentenceRecall.includes("qzári test") && sentenceRecall.includes("qzàri test"),
    "La recherche d'une phrase plus longue doit conserver toutes les correspondances d'expression concurrentes");
  assert(sentenceRecall.includes("plusieurs formulations possibles"),
    "La recherche de phrase doit signaler explicitement les correspondances concurrentes");

  await evaluate('ensureAudioMetadataLoaded()');
  assert.equal(evaluate("findAudioInfo('biyaade').url"), 'audio/generated/cee7cea09cda9330428fe61d.wav',
    'Le WAV cloné validé du lot du 25 octobre doit devenir l’audio de référence par défaut');
  assert.equal(evaluate("findAudioInfo('biyaade').kind"), 'voice_clone_validated',
    'La sélection par défaut doit préférer le clone vocal explicitement validé');
  assert(evaluate("state.audioList.some(item => item.url === 'audio/lots/lot-100-2026-10-24/001_biyaade.wav')"),
    'L’ancien enregistrement doit rester conservé dans la liste audio');
  assert(evaluate("state.audioList.some(item => item.url === 'audio/generated/cee7cea09cda9330428fe61d.wav')"),
    'Le nouveau WAV validé doit être visible dans le Lexique Audio');
  const entries = evaluate('state.entries');
  assert(evaluate('state.audioList.length') > 1500,
    `Les 1 635 entrées audio restaurées doivent être indexées, obtenu : ${evaluate('state.audioList.length')} audios`);
  const corpusContext = evaluate("buildLocalCorpusContext('Traduis « tu as mangé le riz » en soninké')");
  assert(/PHRASE\/EXEMPLE ATTESTÉ|PHRASEBOOK/.test(corpusContext.context),
    'La recherche corpus-first doit inclure les phrases ou exemples pertinents');
  assert(/AUDIO LIÉ À UNE FORME/.test(corpusContext.context),
    'La recherche corpus-first doit inclure les audios associés aux formes retrouvées');
  assert(entries.length > 1300, `Expected >1300 lexicon entries, got ${entries.length}`);
  const seenIds = new Set();
  const seenWords = new Map();
  let validatedHomonymEntries = 0;
  const isValidatedHomonym = e => /Arbitrage d’homonymes validé par le référent linguistique/.test(e.source || "");
  const isLot22XosoValidatedListEntry = e => String(e.soninke || "").trim().toLowerCase() === "xoso" && /Liste lexicale fournie et explicitement validée par le référent linguistique, 2026-10-25/.test(e.source || "") && /valide_par_referent_linguistique/.test(e.statut || "");
  const isApprovedHomonymOccurrence = e => isValidatedHomonym(e) || isLot22XosoValidatedListEntry(e);
  const isApprovedTWEntry = e => /Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22/.test(e.source || "");
  const isDocumentCandidate = e => String(e.source || "").startsWith("Mots soninké.docx — ") && /candidat_document_a_verifier/.test(e.statut || "");
  const isResearchCandidate = e => evaluate(`state.researchLexicalRecords.some(row => row.soninke === ${JSON.stringify(e.soninke)} && row.source === ${JSON.stringify(e.source)} && row.statut === "a_verifier")`);
  const isFaunaCollisionCandidate = e => evaluate(`state.faunaCollisionCandidateRecords.some(row => row.candidate_id === ${JSON.stringify(e.id)} && row.soninke === ${JSON.stringify(e.soninke)} && row.statut === "a_verifier")`);
  const isCentralResearchRecord = e => /^SNK-(?:ETH|RES)-\d+$/.test(String(e.id || "")) && /(?:RES|ETHNO)-\d{3,4}/.test(e.source || "") && /(?:a_verifier|a_clarifier|valide_par_referent|valide_par_referent_linguistique)/.test(e.statut || "");
  const isExternalGlossaryCandidate = e => /candidate_id=EXT-(?:CNRS2|SONINKARA2|SONINKARA3)-/.test(e.source || "") && /a_verifier/.test(e.statut || "");
  const isL57L70Entry = e => String(e.source || "").includes("Lot lexical L57–L70 fourni par le référent — 2026-12-19");
  const isEthnobotanyHomonym = e => evaluate(`normalizeLexicalKey(${JSON.stringify(e.soninke)})`) === evaluate('normalizeLexicalKey("ñambi")') && /Attestation directe du référent/.test(e.source || "");
  for (const e of entries) {
    assert(e.soninke && e.francais, `Incomplete entry: ${JSON.stringify(e)}`);
    assert(!seenIds.has(e.id), `Duplicate lexicon ID: ${e.id}`);
    seenIds.add(e.id);
    if (isValidatedHomonym(e)) validatedHomonymEntries++;
    const key = evaluate(`normalizeLexicalKey(${JSON.stringify(e.soninke)})`);
    const previous = seenWords.get(key) || [];
    if (previous.length) {
      assert(isApprovedHomonymOccurrence(e) || isApprovedTWEntry(e) || isDocumentCandidate(e) || isResearchCandidate(e) || isFaunaCollisionCandidate(e) || isCentralResearchRecord(e) || isExternalGlossaryCandidate(e) || isL57L70Entry(e) || isEthnobotanyHomonym(e) || previous.every(item => isApprovedHomonymOccurrence(item) || isApprovedTWEntry(item) || isDocumentCandidate(item) || isResearchCandidate(item) || isFaunaCollisionCandidate(item) || isCentralResearchRecord(item) || isExternalGlossaryCandidate(item) || isL57L70Entry(item) || isEthnobotanyHomonym(item)),
        `Unexpected duplicate Soninke headword outside approved homonym groups: ${e.soninke} (${key})`);
    }
    previous.push(e);
    seenWords.set(key, previous);
  }
  assert.equal(validatedHomonymEntries, 380, `Expected all 380 entries from the 169 validated homonym groups, got ${validatedHomonymEntries}`);
  // Pronoms personnels validés explicitement par le référent linguistique.
  const expectedPronouns = { In: "je", An: "tu", A: "il / elle", O: "nous", I: "vous", Iku: "ils / elles" };
  for (const [form, french] of Object.entries(expectedPronouns)) {
    const key = evaluate(`normalizeLexicalKey(${JSON.stringify(form)})`);
    const entry = entries.find(e => evaluate(`normalizeLexicalKey(${JSON.stringify(e.soninke)})`) === key);
    assert(entry, `Missing validated personal pronoun: ${form}`);
    assert.equal(entry.soninke, form, `Validated pronoun must preserve canonical source casing: ${form}`);
    assert.equal(entry.francais, french, `Wrong validated French gloss for ${form}`);
    assert.equal(entry.categorie, "pronom_personnel");
    assert.equal(entry.statut, "valide_par_referent_linguistique");
  }
  assert.equal(evaluate("findAudioInfo('i').francais"), "vous",
    "La glose audio de I doit suivre la validation du référent");
  assert.equal(evaluate("findAudioInfo('iku').francais"), "ils / elles",
    "La glose audio de Iku doit rester ils / elles");

  // Liste lexicale validée après comparaison des 113 formes fournies avec le lexique de base.
  const expectedValidatedList = {
    "Ala": "Allah, Dieu",
    "Anmiina": "Amen",
    "Annebi": "Le prophète Mahomet",
    "Araba": "Mercredi",
    "Arijanna": "Paradis",
    "Ayiwa !": "D'accord !",
    "Buki": "Livre, bouquin",
    "Daqqu": "Soif",
    "Due": "Accepter",
    "Faccari": "Traduire",
    "Haqqile": "Intelligence, conscience",
    "Hattaye": "Thé vert",
    "Kaaduuro": "Zéro",
    "Menjanne": "Ami",
    "Ñaaye": "Prince",
    "Ñiine": "Terre, sol",
    "Orege": "Thé",
    "Sare": "Être humain",
    "Talaata": "Mardi",
    "Tenenne": "Lundi",
    "Tonnu": "Vérité",
    "Wallahi": "Au nom de Dieu",
    "Welo": "Bicyclette",
    "Woto": "Automobile",
    "Xaranmoxo": "Professeur",
    "Xatti": "Lait",
    "Xoso": "Mois, lune",
    "Alikeebu": "Étrier",
    "Alimaami": "Imam ; Alimamy (prénom masculin)",
    "Aliyatiime": "Orphelin",
    "Anniye": "Souhait",
  };
  for (const [form, french] of Object.entries(expectedValidatedList)) {
    const key = evaluate(`normalizeLexicalKey(${JSON.stringify(form)})`);
    const matches = entries.filter(e => evaluate(`normalizeLexicalKey(${JSON.stringify(e.soninke)})`) === key && e.francais === french);
    assert(matches.length >= 1, `Missing validated lexical entry: ${form} → ${french}`);
    assert(matches.some(e => e.statut === "valide_par_referent_linguistique" || /valide_par_referent_linguistique/.test(e.statut || "")),
      `Entry not marked as validated: ${form}`);
  }
  // Traductions des 17 formes audio : variantes reliées au lemme canonique, sans doublon.
  const expectedAudioTranslations = {
    "Beniyaamina": ["Benjamin", "valide_par_referent_linguistique"],
    "burugutu": ["Passer à la flamme (une tête de mouton ou de poulet)", "valide_par_referent_linguistique"],
    "burunqu": ["Destruction, effacement", "valide_par_referent_linguistique"],
    "buya": ["Brûler, griller", "valide_par_referent_linguistique"],
    "bunanbuna": ["Guêpe qui fait des nids en banco aux murs", "valide_par_referent_linguistique"],
    "buruxu": ["Destruction, effacement", "valide_par_referent_linguistique"],
    "bugunde": ["Soustraction", "valide_par_referent_linguistique"],
    "burubule": ["Brûlure, brûlis", "valide_par_referent_linguistique"],
    "buxutindaana": ["Arracheur", "valide_par_referent_linguistique"],
    "buyaade": ["Fer à marquer ; moule métallique pour marquer le bétail ou imprimer le cuir ; grillage à griller", "valide_par_referent_linguistique"],
    "buxuti": ["Arracher, déraciner", "valide_par_referent_linguistique"],
    "buugu": ["Fermenter, enfler, gonfler", "valide_par_referent_linguistique"],
    "bukku": ["Sortir, partir", "valide_par_referent_linguistique"],
    "buxutinde": ["Arrachage, déracinement", "valide_par_referent_linguistique"],
    "buyi": ["Brûler, griller", "valide_par_referent_linguistique"],
    "bulunŋe": ["Petite rue, ruelle ; vestibule", "valide_par_referent_linguistique"],
    "bugundi": ["Enlever", "valide_par_referent_linguistique"],
  };
  for (const [form, [french, status]] of Object.entries(expectedAudioTranslations)) {
    const audio = evaluate("findAudioInfo(" + JSON.stringify(form) + ")");
    assert(audio && audio.url, "Missing audio mapping for " + form);
    assert.equal(evaluate("state.audioList.some(a => normalizeWord(a.text) === normalizeWord(" + JSON.stringify(form) + "))"), true,
      "Audio not visible in Lexique Audio for " + form);
    assert.equal(audio.traduction_statut, status, "Wrong translation status for " + form);
    assert.equal(audio.francais || "", french, "Wrong French translation for " + form);
  }
  assert.equal(Object.keys(expectedAudioTranslations).length, 17);
  assert.equal(evaluate("lookupTerm('buxutin').exact.some(e => e.francais === 'Arraché' && e.statut === 'valide_par_referent_linguistique')"), true,
    "La définition validée buxutin → arraché doit être accessible dans le lexique");
  // Les deux traductions déjà validées restent rattachées aux lemmes existants, sans doublons.
  assert.equal(evaluate("lookupTerm('biyaade').exact.filter(e => normalizeWord(e.soninke) === 'biyaade').length"), 1,
    "La forme canonique biyaade doit rester une seule entrée");
  assert.equal(evaluate("lookupTerm('bolonŋe').exact.filter(e => normalizeWord(e.soninke) === 'bolonŋe').length"), 1,
    "La forme canonique bolonŋe doit rester une seule entrée");

  assert.equal(evaluate("lookupTerm('baano-ye').exact[0].soninke"), 'baano-ye');
  assert.equal(evaluate("lookupTerm('segeñe').exact[0].francais"), 'ongle');
  assert(evaluate("lookupTerm('segene').exact[0].francais").includes('monter'));

  // ── Contrôle linguistique : aucune forme étrangère présentée comme soninké ──
  assert(evaluate('state.guard.size') >= 4, 'La liste d’exclusion linguistique doit être chargée');
  assert.equal(evaluate("isExcludedForm('i ni ce')"), true);
  assert.equal(evaluate("isExcludedForm('ni barka')"), true);
  assert.equal(evaluate("isExcludedForm('Xa wouy Diom')"), false);
  assert.equal(evaluate("isExcludedForm('i kera di')"), true,
    'La forme explicitement exclue par le référent doit être bloquée');
  const excludedIkerasReply = evaluate("generateResponse('i kera di')");
  assert(!/\{\{pair:i kera di/.test(excludedIkerasReply),
    'La forme exclue ne doit jamais apparaître comme réponse soninké');
  const firstLesson = evaluate("generateResponse('On commence vas-y')");
  assert(firstLesson.includes("Étape 1/3") && firstLesson.includes("Saluer et demander des nouvelles"),
    'Une demande de démarrage doit lancer une seule première leçon structurée');
  const secondLesson = evaluate("generateResponse('leçon suivante')");
  assert(secondLesson.includes("Étape 2/3") && secondLesson.includes("Répondre et remercier"),
    'La progression doit avancer vers une nouvelle leçon sur demande explicite');
  const excludedReply = evaluate("generateResponse('i ni ce')");
  assert(!/\{\{pair:i ni ce/.test(excludedReply), 'Une forme écartée ne doit jamais être présentée en soninké');
  assert(/Nawari/.test(excludedReply), 'La forme soninké attestée doit être proposée');

  // ── Ordre SONINKÉ ↓ FRANÇAIS ──
  const greeting = evaluate("generateResponse('bonjour')");
  assert(/\{\{pair:Xa wouy Diom\|/.test(greeting), 'Le bloc doit commencer par la forme soninké');
  const rendered = evaluate("renderMarkdown(generateResponse('bonjour'))");
  assert(!/\{\{pair:/.test(rendered), 'Tous les blocs doivent être rendus');
  assert(/pair-snk[^>]*>Xa wouy Diom<[\s\S]*pair-fr[^>]*>Bonjour/.test(rendered), 'Ordre soninké puis traduction');

  // ── Attestation linguistique ──
  assert.equal(evaluate("attestationOf('Xa wouy Diom').level"), 'referent');
  assert.equal(evaluate("attestationOf('an moxo').level"), 'review');
  assert.equal(evaluate("attestationOf('forme totalement inconnue').level"), 'unknown');

  // ── Voix de référence : tous les audios passent par le même index ──
  const refAudio = evaluate("findAudioInfo('baano-ye')");
  assert(refAudio && refAudio.url === 'audio/snk-00006.wav', 'Audio de référence attendu pour baano-ye');
  assert.equal(evaluate("isExcludedForm('baano-ye')"), false);

  // ── Niveaux et favoris ──
  evaluate("setLevel('avance', false)");
  assert.equal(evaluate('state.level'), 'avance');
  evaluate("setLevel('debutant', false)");
  evaluate("toggleFavorite({ snk: 'Xa wouy Diom', fr: 'Bonjour', type: 'expression' })");
  assert.equal(evaluate('state.favorites.length'), 1);
  assert.equal(evaluate("isFavorite('Xa wouy Diom', 'Bonjour')"), true);
  evaluate("toggleFavorite({ snk: 'Xa wouy Diom', fr: 'Bonjour', type: 'expression' })");
  assert.equal(evaluate('state.favorites.length'), 0);

  // ── Aucun emoji décoratif dans les réponses générées ──
  for (const prompt of ["bonjour", "aide", "famille", "apprends-moi 5 mots", "Raconte une histoire"]) {
    const reply = evaluate(`generateResponse(${JSON.stringify(prompt)})`);
    assert(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(reply), `Emoji décoratif dans la réponse : ${prompt}`);
  }

  // ── Composition lexicale de secours : garder l'ordre, les répétitions et signaler les mots absents ──
  const lexicalFallback = evaluate("composeLexicalPhraseFallback('je mange le riz chaque jour')");
  assert.equal(lexicalFallback.sentence, '', 'Aucune phrase soninkée ne doit être assemblée par juxtaposition lexicale');
  assert.equal(lexicalFallback.diagnosticOnly, true, 'Le fallback lexical ne doit produire qu’un diagnostic interne');
  assert(lexicalFallback.mapped.some(item => /maro|yige/i.test(item.snk)), 'Les correspondances trouvées doivent rester disponibles séparément');
  const repeatedFallback = evaluate("composeLexicalPhraseFallback('je mange le riz et je mange')");
  assert(repeatedFallback && repeatedFallback.mapped.filter(x => {
    const token = String(x.token || '').toLocaleLowerCase('fr');
    return token === 'je' || token.startsWith('je ');
  }).length >= 2,
    'La composition ne doit pas supprimer les répétitions de mots, y compris lorsqu’elles sont retrouvées comme expressions documentaires');
  const partialFallback = evaluate("composeLexicalPhraseFallback('je mange un zorbax')");
  assert(partialFallback && partialFallback.missingFrench.includes('zorbax'),
    'Les mots sans correspondance doivent être signalés sans bloquer toute la composition');
  const fallbackReply = evaluate("fallbackComposedPhrase('je mange le riz chaque jour')");
  assert(fallbackReply.startsWith('Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase.'),
    'Sans construction justifiée, la réponse doit refuser explicitement avec le message contractuel');
  assert(!/Essai de composition — brouillon lexical/i.test(fallbackReply),
    'Aucun brouillon assemblé ne doit être présenté, même à titre indicatif');
  assert(/Correspondances lexicales trouvées/.test(fallbackReply) && /ne constituent pas une phrase soninkée composée/.test(fallbackReply),
    'Les correspondances doivent être présentées séparément, sans phrase composée');
  assert(!/\{\{pair:/i.test(fallbackReply),
    'Aucune forme assemblée ne doit être balisée comme phrase prononçable/validée');
  assert.equal(evaluate('state.lastLinguisticTrace.status'), 'INDISPONIBLE',
    'Le refus doit être tracé avec le statut INDISPONIBLE');

  // Une structure française avec « être » ne doit plus interrompre l'essai lexical.
  const copulaDraft = evaluate("grammarAnswer('je suis à Dakar')");
  assert(/structure française avec « être »/i.test(copulaDraft),
    'La limite grammaticale de la copule doit être explicitée');
  assert(copulaDraft.startsWith('Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase.'),
    'La copule non documentée doit conduire au refus contractuel, sans brouillon');
  assert(!/\{\{pair:/i.test(copulaDraft),
    'Aucune phrase copule assemblée ne doit être présentée');

  // ── Composition grammaticale : Sujet + Auxiliaire + Objet + Verbe (corpus attesté) ──
  // Inaccompli transitif : S + wa + O + V(-na/-ne/-ni)
  const pres = evaluate("generateResponse('Traduis « je mange le riz chaque jour » en soninké')");
  assert(/\{\{pair:N wa maro ke yigene koota su\|/.test(pres), `Inaccompli attendu « N wa maro ke yigene koota su », obtenu : ${pres.slice(0, 200)}`);
  // Accompli transitif : S + n'di + O + n'V (attesté : « Anké n'di maro n'yiga »)
  const past = evaluate("generateResponse('Traduis « l\\'enfant a mangé le riz » en soninké')");
  assert(/\{\{pair:Lemine ke da maro ke n'yige\|/.test(past), `Accompli nominal attendu, obtenu : ${past.slice(0, 200)}`);
  const past2 = evaluate("generateResponse('Traduis « tu as bu le lait » en soninké')");
  assert(/\{\{pair:Anké n'di xati ke m'mini\|/.test(past2), `Accompli 2s attendu « Anké n'di xati ke m'mini », obtenu : ${past2.slice(0, 240)}`);
  // Accompli intransitif : S + V + complément (attesté : « N daga » / « Aké n'daga sakha lenki »)
  const intrans = evaluate("generateResponse('Traduis « je suis parti au marché hier » en soninké')");
  assert(/\{\{pair:N daga saxa daru\|/.test(intrans), `Accompli intransitif attendu, obtenu : ${intrans.slice(0, 200)}`);
  const intrans3 = evaluate("generateResponse('Traduis « il est parti au marché hier » en soninké')");
  assert(/\{\{pair:Aké n'daga saxa daru\|/.test(intrans3), `Accompli intransitif 3s attendu « Aké n'daga saxa daru », obtenu : ${intrans3.slice(0, 240)}`);
  // Priorité absolue au corpus : la phrase enregistrée prime sur la recomposition
  const corpusHit = evaluate("generateResponse('Traduis « tu as mangé le riz » en soninké')");
  assert(/\{\{pair:anké n'di maro n'yiga\|/.test(corpusHit) && /Phrase attestée dans le corpus/.test(corpusHit),
    `La phrase attestée du corpus doit primer, obtenu : ${corpusHit.slice(0, 240)}`);
  assert.equal(evaluate('state.lastLinguisticTrace.status'), 'INDISPONIBLE',
    'L’exemple candidat du corpus ne doit pas être tracé comme VALIDÉ');
  // Négation de l'inaccompli : nta + verbe inaccompli
  const neg = evaluate("generateResponse('Traduis « nous ne travaillons pas aujourd\\'hui » en soninké')");
  assert(/\{\{pair:O nta golini lenki\|/.test(neg), `Négation inaccompli attendue, obtenu : ${neg.slice(0, 200)}`);
  // Négation du passé : ma + verbe à sa base
  const negPast = evaluate("generateResponse('Traduis « elle n\\'a pas bu le lait » en soninké')");
  assert(/\{\{pair:A ma xati ke mini\|/.test(negPast), `Négation du passé attendue, obtenu : ${negPast.slice(0, 200)}`);
  // Mot manquant signalé, jamais inventé
  const missing = evaluate("generateResponse('Traduis « je mange du poisson avec le chat » en soninké')");
  assert(/sans correspondance lexicale|éléments sans correspondance|poisson/i.test(missing),
    `Le mot manquant doit être signalé sans l’inventer, obtenu : ${missing.slice(0, 240)}`);
  const missingLexical = evaluate("composeLexicalPhraseFallback('je mange du poisson avec le chat')");
  assert.equal(missingLexical.sentence, '', 'Le diagnostic lexical ne doit contenir aucune phrase assemblée');
  assert(missing.includes('Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase.'),
    'La phrase non construisible doit recevoir le refus contractuel');
  assert(!/phrase composée automatiquement/i.test(missing),
    'Un fallback lexical incertain ne doit pas être présenté comme une phrase composée');
  // Si les mots existent, la composition doit aboutir même quand un complément
  // lexical est encore candidat/externe à vérifier (ex. « prière »).
  const prayer = evaluate("generateResponse('Traduis « je vais à la prière » en soninké')");
  assert(/\{\{pair:N wa dagana ɲaagaye\|/.test(prayer) && /Statut : PROPOSITION/.test(prayer),
    `La composition justifiée doit être présentée comme PROPOSITION, obtenu : ${prayer.slice(0, 360)}`);
  assert.equal(evaluate('state.lastLinguisticTrace.status'), 'PROPOSITION',
    'La composition à partir de règles validées doit être tracée comme PROPOSITION');
  assert(evaluate('state.lastLinguisticTrace.ruleIds').includes('ongoing-variants'),
    'La trace doit citer la règle grammaticale utilisée');

  // Une glose française pouvant correspondre à plusieurs formes soninkées ne doit jamais
  // être résolue silencieusement en choisissant la première ligne du lexique.
  const ambiguousFish = evaluate("composeLexicalPhraseFallback('je mange du poisson')");
  const fishCandidates = (ambiguousFish?.mapped || []).filter((item) => item.token === 'poisson');
  assert(fishCandidates.length >= 2 && fishCandidates.every((item) => item.ambiguous),
    `Les correspondances concurrentes de « poisson » doivent rester visibles : ${JSON.stringify(fishCandidates)}`);
  assert.equal(ambiguousFish.sentence, '',
    'Une phrase ne doit pas être composée lorsqu’un mot possède plusieurs formes concurrentes');
  // Une phrase composée est reconnue comme « Composé · lexique attesté »
  assert.equal(evaluate("attestationOf('N wa maro ke yigene').level"), 'composed');
  assert.equal(evaluate("attestationOf('N daga saxa').level"), 'composed');


  // ── Banc de robustesse bilingue : rappel, ambiguïté et abstention ──
  const benchmarkCases = [
    ["professeur", "Xaranmoxo"],
    ["bicyclette", "Welo"],
    ["mardi", "Talaata"],
    ["Ñiine", "Ñiine"]
  ];
  let benchmarkHits = 0;
  for (const [query, expectedForm] of benchmarkCases) {
    const result = evaluate("buildLocalCorpusContext(" + JSON.stringify(query) + ")");
    assert(result.context.includes("Soninké: " + expectedForm),
      "Le banc bilingue doit retrouver la forme attestée pour « " + query + " »");
    assert(result.sources.length > 0 && result.sources.length <= 10,
      "Chaque résultat doit exposer au moins une source et respecter le plafond de 10");
    benchmarkHits += 1;
  }
  assert.equal(benchmarkHits, benchmarkCases.length,
    "Tous les cas positifs attestés du banc doivent être retrouvés");

  // L'expression validée sans traduction n'est retrouvable que par sa forme,
  // jamais par la note descriptive ou une traduction reconstruite.
  const referenceCorpusSource = JSON.parse(fs.readFileSync(
    "data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json", "utf8"
  ));
  const sourceExpression = referenceCorpusSource.expressions[0];
  const untranslatedExpressionRecord = evaluate("state.referenceCorpusRecords.find(record => record.type === 'expression')");
  assert(untranslatedExpressionRecord,
    "L'expression validée sans traduction doit être chargée depuis le corpus de référence");
  const untranslatedExpression = evaluate(
    "buildLocalCorpusContext(" + JSON.stringify(sourceExpression.soninke) + ")"
  );
  assert(untranslatedExpression.context.includes("EXPRESSION ATTESTÉE — TRADUCTION NON FOURNIE"),
    "L'expression source doit être retrouvée avec son statut explicite ; contexte obtenu : " + untranslatedExpression.context);
  assert(untranslatedExpression.context.includes(sourceExpression.continuation),
    "La suite originale doit être conservée exactement");
  assert.equal(untranslatedExpressionRecord.french, "",
    "L'expression source doit rester sans glose française dans l'index");
  assert.equal(untranslatedExpressionRecord.translationMissing, true,
    "L'index doit signaler explicitement l'absence de traduction");
  const untranslatedByNote = evaluate(
    "buildLocalCorpusContext(" + JSON.stringify(sourceExpression.note) + ")"
  );
  assert(!untranslatedByNote.sources.some((item) => item.type === "expression"),
    "La note d'une expression non traduite ne doit pas déclencher son résultat");

  const unhunResult = evaluate("buildLocalCorpusContext('Unhun')");
  assert(unhunResult.context.includes("Murmure d'approbation dans une réunion"),
    "Unhun doit être retrouvé avec sa glose validée exacte");
  assert(unhunResult.sources.some(item => item.type === "lexique"),
    "Unhun doit être attribué au lexique validé");

  const untranslatedTinte = evaluate("buildLocalCorpusContext('Tinte')");
  assert(untranslatedTinte.context.includes("LEXIQUE-T ATTESTÉ — TRADUCTION NON FOURNIE"),
    "La forme Tinte doit être retrouvable comme entrée lexicale sans traduction");
  assert(untranslatedTinte.context.includes("Forme soninké conservée: Tinte"),
    "La graphie source de Tinte doit être conservée exactement");
  assert(untranslatedTinte.context.includes("Paradigme: (a, o)"),
    "Le paradigme source doit rester visible sans être transformé en traduction");
  const untranslatedByParadigm = evaluate("buildLocalCorpusContext('(a, o)')");
  assert(!untranslatedByParadigm.context.includes("LEXIQUE-T ATTESTÉ"),
    "Le paradigme d'une entrée sans glose ne doit pas servir de traduction");

  // Une requête inconnue doit rester sans résultat plutôt que recevoir une
  // correspondance approximative fabriquée.
  const unknownQuery = evaluate("buildLocalCorpusContext('zorbaxqzx')");
  assert.equal(unknownQuery.context, "",
    "Une requête sans correspondance ne doit pas produire de résultat inventé");
  assert.equal(unknownQuery.sources.length, 0,
    "Une requête inconnue ne doit déclarer aucune source");

  // Une demande ouverte d'enseignement doit sélectionner une forme connue du corpus,
  // et les diagnostics techniques ne doivent pas être rendus dans la conversation.
  const teachingContext = evaluate("buildLocalCorpusContext('Nawari').context");
  assert(teachingContext.toLowerCase().includes("nawari"),
    "Le corpus local doit retrouver Nawari comme point de départ d'une leçon");
  const thankYouLesson = evaluate("generateResponse('merci')");
  assert(/\{\{pair:Nawari\|Merci\.\|mot\}\}/.test(thankYouLesson),
    "La leçon « merci » doit enseigner la forme confirmée Nawari");
  assert(!/nawaari/i.test(thankYouLesson),
    "La leçon confirmée ne doit pas fusionner nawaari avec Nawari");
  const candidateFormReply = evaluate("generateResponse('nawaari')");
  assert(/entrée lexicale candidate|à vérifier/i.test(candidateFormReply),
    "nawaari doit conserver son statut candidat à vérifier");
  assert(!/\{\{pair:nawaari\|/i.test(candidateFormReply),
    "Une forme candidate ne doit pas être rendue comme forme attestée");
  assert(source.includes('alt: [], note: "forme de remerciement confirmée'),
    "Le livret local ne doit plus déclarer nawaari comme variante de Nawari");
  assert(teachingContext.toLowerCase().includes("merci"),
    "Le corpus doit fournir le sens français associé à Nawari");
  assert(source.includes("function buildTeachingCorpusQuery(conversation, fallbackQuery)") &&
    source.includes("buildTeachingCorpusQuery(conversation, message)"),
    "Une demande ouverte d'enseignement doit choisir un terme confirmé nouveau depuis le lexique et l'historique, sans imposer Nawari");
  assert(!source.includes("if (payload.warning)"),
    "Les avertissements techniques ne doivent plus être ajoutés au texte visible");


  // Audit des 250 audios écoutés et explicitement validés le 2026-12-27.
  // La validation audio ne doit jamais promouvoir les quatre candidats lexicaux externes.
  function parseDelimitedCsv(input, delimiter) {
    const rows = [];
    let row = [], value = "", quoted = false;
    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (quoted) {
        if (ch === '"' && input[i + 1] === '"') { value += '"'; i++; }
        else if (ch === '"') quoted = false;
        else value += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === delimiter) { row.push(value); value = ""; }
      else if (ch === "\n") { row.push(value.replace(/\r$/, "")); rows.push(row); row = []; value = ""; }
      else value += ch;
    }
    if (value.length || row.length) { row.push(value); rows.push(row); }
    return rows;
  }
  const reviewedRows = [];
  for (let lot = 1; lot <= 10; lot++) {
    const path = `data/candidates/audio-review-lot-${String(lot).padStart(2, "0")}-25.csv`;
    const parsed = parseDelimitedCsv(fs.readFileSync(path, "utf8"), ";");
    assert.equal(parsed.length, 26, `${path}: 25 enregistrements attendus`);
    const header = parsed[0];
    for (const cells of parsed.slice(1)) {
      const row = Object.fromEntries(header.map((key, index) => [key, cells[index] || ""]));
      assert.equal(row.statut_ecoute, "ecoute_confirmee_par_utilisateur", `${row.soninke}: écoute utilisateur manquante`);
      assert.equal(row.validation_utilisateur, "valide_par_utilisateur", `${row.soninke}: validation utilisateur manquante`);
      assert(fs.existsSync(row.audio_path), `${row.soninke}: WAV absent (${row.audio_path})`);
      reviewedRows.push(row);
    }
  }
  assert.equal(reviewedRows.length, 250, "Les dix lots doivent contenir exactement 250 enregistrements");
  assert.equal(new Set(reviewedRows.map(row => row.soninke.normalize("NFC").toLowerCase())).size, 250,
    "Les 250 formes doivent être distinctes");
  assert.equal(new Set(reviewedRows.map(row => row.audio_id)).size, 250,
    "Les 250 identifiants audio doivent être distincts");
  assert.equal(new Set(reviewedRows.map(row => row.audio_path)).size, 250,
    "Les 250 chemins WAV doivent être distincts");

  const voiceMemory = JSON.parse(fs.readFileSync("data/voice-memory.json", "utf8"));
  const memoryByWord = new Map(voiceMemory.audio.map(item => [item.text.normalize("NFC").toLowerCase(), item]));
  for (const row of reviewedRows) {
    const key = row.soninke.normalize("NFC").toLowerCase();
    const memoryEntry = memoryByWord.get(key);
    assert(memoryEntry, `${row.soninke}: absent de voice-memory.json`);
    assert.equal(memoryEntry.kind, "voice_clone_validated", `${row.soninke}: type audio non validé`);
    assert.equal(memoryEntry.publication_status, "imported_to_main", `${row.soninke}: statut de publication incorrect`);
    assert.equal(memoryEntry.url, row.audio_path, `${row.soninke}: chemin manifeste/lot différent`);
    assert.equal(evaluate("findAudioInfo(" + JSON.stringify(row.soninke) + ")?.url || null"), row.audio_path,
      `${row.soninke}: l'index audio de l'application ne retrouve pas le bon WAV`);
    const responseForm = "{{pair:" + row.soninke + "|glose de contrôle|mot}}";
    assert(evaluate("soninkeForms(" + JSON.stringify(responseForm) + ").includes(" + JSON.stringify(row.soninke) + ")"),
      `${row.soninke}: forme non détectée par la lecture groupée des réponses`);
  }

  const centralRows = parseDelimitedCsv(fs.readFileSync("data/source/lexique-soninke-fr-base.csv", "utf8"), ";");
  const centralHeader = centralRows[0];
  const central = centralRows.slice(1).map(cells => Object.fromEntries(centralHeader.map((key, index) => [key, cells[index] || ""])));
  const normalize = value => String(value || "").normalize("NFC").trim().toLowerCase();
  const exactWords = new Set(central.map(entry => normalize(entry.soninke)));
  const variantWords = new Set(central.flatMap(entry => String(entry.variantes || "").split(/[;,|]/).map(normalize).filter(Boolean)));
  const exactCount = reviewedRows.filter(row => exactWords.has(normalize(row.soninke))).length;
  const variantOnly = reviewedRows.filter(row => !exactWords.has(normalize(row.soninke)) && variantWords.has(normalize(row.soninke)));
  const absentWords = reviewedRows.filter(row => !exactWords.has(normalize(row.soninke)) && !variantWords.has(normalize(row.soninke)));
  assert.equal(exactCount, 243, "243 formes doivent être des entrées exactes du lexique central, Aliyatiime correspondant à aliyatiime sans distinction de casse");
  assert.deepEqual(variantOnly.map(row => row.soninke).sort(), ["baaga", "baananbe", "bataaxe", "battamaxe"].sort(),
    "Les quatre variantes doivent rester reliées à leurs entrées, sans fusion destructive");
  assert.deepEqual(absentWords.map(row => row.soninke).sort(), ["Ala", "Alikeebu", "Alimaami"].sort(),
    "Seuls les trois candidats externes sans entrée correspondante doivent rester absents du lexique central");

  const candidateRows = parseDelimitedCsv(fs.readFileSync("data/candidates/external-lexicon-candidates.csv", "utf8"), ",");
  const candidateHeader = candidateRows[0];
  const externalCandidates = candidateRows.slice(1).map(cells => Object.fromEntries(candidateHeader.map((key, index) => [key, cells[index] || ""])));
  const aliyatiimeCandidate = externalCandidates.find(item => normalize(item.soninke) === normalize("Aliyatiime"));
  assert(aliyatiimeCandidate, "Aliyatiime must remain documented as an external candidate");
  assert.equal(aliyatiimeCandidate.validation_status, "a_verifier", "The external Aliyatiime record must retain its review-only status");
  assert.equal(aliyatiimeCandidate.license_status, "rights_to_verify", "The external Aliyatiime record must retain its rights review");
  for (const word of absentWords) {
    const candidate = externalCandidates.find(item => normalize(item.soninke) === normalize(word.soninke));
    assert(candidate, `${word.soninke}: candidat externe non conservé`);
    assert.equal(candidate.validation_status, "a_verifier", `${word.soninke}: ne pas promouvoir automatiquement un candidat`);
    assert.equal(candidate.license_status, "rights_to_verify", `${word.soninke}: droits de source à vérifier`);
  }

  console.log(`Authentic voice, linguistic guard & lexicon tests passed (${entries.length} unique entries)`);
})();
