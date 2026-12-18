const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('app.js', 'utf8');
assert(!/speechSynthesis|SpeechSynthesisUtterance|speakUtterance/.test(source));
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    try {
      const txt = fs.readFileSync(url, 'utf8');
      return { ok: true, text: async () => txt, json: async () => JSON.parse(txt) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
vm.runInContext(`
state.audioByWord.set(normalizeWord('daga'), {url:'audio/daga.wav'});
state.audioByWord.set(normalizeWord('goli'), {url:'audio/goli.wav'});
`, sandbox);
const evaluate = text => vm.runInContext(text, sandbox);
assert.equal(evaluate("buildSoninkePhraseSegments('daga goli').length"), 2);
assert.equal(evaluate("buildSoninkePhraseSegments('daga inconnu').length"), 0);
assert.equal(evaluate("buildSoninkePhraseSegments('').length"), 0);
assert.equal(evaluate("buildAvailableAudioSegments('daga inconnu goli').length"), 2,
  'Les segments audio disponibles doivent être récupérés même si un mot manque');
assert.equal(evaluate("buildAvailableAudioSegments('daga inconnu daga').length"), 2,
  'La lecture partielle doit conserver les répétitions et leur ordre');
assert.equal(evaluate("renderSoninkePair('daga inconnu goli', 'phrase indicative', 'phrase').includes('Écouter les segments')"), true,
  'Une phrase composée avec des audios partiels doit proposer leur lecture');
assert.equal(evaluate("explainFrench('**Xa wouy Diom**').includes('bonjour')"), true);
assert.equal(evaluate("soninkeForms('**Titre inconnu**').length"), 0);

(async () => {
  await evaluate('loadAllData()');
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
  for (const e of entries) {
    assert(e.soninke && e.francais, `Incomplete entry: ${JSON.stringify(e)}`);
    assert(!seenIds.has(e.id), `Duplicate lexicon ID: ${e.id}`);
    seenIds.add(e.id);
    if (isValidatedHomonym(e)) validatedHomonymEntries++;
    const key = evaluate(`normalizeLexicalKey(${JSON.stringify(e.soninke)})`);
    const previous = seenWords.get(key) || [];
    if (previous.length) {
      assert(isValidatedHomonym(e) || previous.every(isValidatedHomonym),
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
  // ── Import documentaire du 18/12 : préserver les 485 lignes candidates ──
  const importedRows = evaluate(`parseCSV(${JSON.stringify(fs.readFileSync(
    'data/source/lexique-soninke-fr-base.csv', 'utf8'
  ))}, ';')`).filter(row =>
    String(row.source || "").startsWith("Mots soninké.docx — ")
  );
  assert.equal(importedRows.length, 485,
    "Les 485 lignes du document doivent rester dans le lexique source");
  const documentCandidates = entries.filter(e =>
    String(e.source || "").startsWith("Mots soninké.docx — ")
  );
  const runtimeKeys = new Set(entries.map(e =>
    evaluate(`normalizeLexicalKey(${JSON.stringify(e.soninke)})`)
  ));
  for (const row of importedRows) {
    const key = evaluate(`normalizeLexicalKey(${JSON.stringify(row.soninke)})`);
    assert(runtimeKeys.has(key),
      `La forme documentaire doit rester résoluble dans l'application : ${row.id} (${row.soninke})`);
    assert.match(row.statut || "", /a_verifier/i,
      `Statut candidat perdu dans le CSV pour ${row.id}`);
    assert(!/valide_par_referent|fourni_par_referent/i.test(row.statut || ""),
      `Une entrée documentaire ne doit pas être déclarée validée : ${row.id}`);
  }
  for (const entry of documentCandidates) {
    assert.match(entry.statut || "", /a_verifier/i,
      `Statut candidat perdu pour ${entry.id} (${entry.soninke})`);
    assert.equal(entry.isCandidate, true,
      `L'entrée documentaire doit rester candidate : ${entry.id}`);
    assert.equal(evaluate(`attestationOf(${JSON.stringify(entry.soninke)}).level`), "review",
      `Une entrée documentaire ne doit pas devenir attestée : ${entry.soninke}`);
  }

  // Les phrases documentaires candidates ne doivent jamais être promues par
  // la segmentation de phrases ni par la recherche exacte d'une glose française.
  assert.equal(evaluate("isAttestedSoninkeSpan('Yugon')"), false,
    "Un segment issu d'une entrée documentaire candidate ne doit pas compter comme attesté");
  assert.equal(evaluate("attestationOf('Yugon da alimaamin kuuñi').level"), "review",
    "La phrase documentaire complète doit conserver son statut à vérifier");
  const candidatePhraseReply = evaluate("generateResponse('Yugon a fait saluer l’imam')");
  assert(!/\{\{pair:Yugon da alimaamin kuuñi\|/.test(candidatePhraseReply),
    "Une glose candidate ne doit pas être présentée comme traduction complète attestée");

  // Une expression marquée comme issue d'une source externe à confirmer
  // ne doit pas être publiée comme équivalence française-soninké validée.
  assert.equal(evaluate("lookupPhrasebook('comment allez-vous').length"), 0,
    "Une expression externe à confirmer doit rester hors des correspondances affirmatives");
  const externalPhraseReply = evaluate("generateResponse('comment allez-vous')");
  assert(!/\{\{pair:qa moxo\|comment allez-vous\|/.test(externalPhraseReply),
    "La forme externe non confirmée ne doit pas être présentée comme traduction validée");

  // Les formes alternatives du livret ne sont pas toutes des synonymes.
  const fatherLookup = evaluate("lookupPhrasebook('père')");
  assert(fatherLookup.length === 1 && fatherLookup[0].alt.includes("baaba"),
    "Les formes associées au terme « père » doivent rester visibles sans fusion de sens");
  const fatherDisplay = evaluate("formatPhrasebookBullet(lookupPhrasebook('père')[0])");
  assert(/formes associées à distinguer/.test(fatherDisplay) && /baaba/.test(fatherDisplay),
    "Père/papa ne doivent pas être présentés comme des variantes interchangeables");
  const eatingDisplay = evaluate("formatPhrasebookBullet(lookupPhrasebook('manger')[0])");
  assert(/formes associées à distinguer/.test(eatingDisplay) && /yiga/.test(eatingDisplay),
    "yige/yiga doivent rester des formes associées à vérifier, pas des variantes validées");
  const thanksDisplay = evaluate("formatPhrasebookBullet(lookupPhrasebook('merci')[0])");
  assert(/variante explicitement signalée/.test(thanksDisplay),
    "Une variante ne doit être qualifiée ainsi que lorsque la note source le précise");
  assert.equal(evaluate("attestationOf('yiga').level"), "review",
    "Une forme alternative non qualifiée de variante ne doit pas recevoir le statut attesté");
  assert.equal(evaluate("isAttestedSoninkeSpan('yiga')"), false,
    "Une forme alternative incertaine ne doit pas servir de segment attesté dans une phrase composée");
  assert.equal(evaluate("lookupPhrasebook('yiga').length"), 0,
    "Une alternative incertaine ne doit pas déclencher une réponse affirmative du livret");
  assert.equal(evaluate("lookupPhrasebook('qa moxo').length"), 0,
    "Une forme citée comme usage associé ne doit pas devenir une traduction attestée");
  // Vérifier aussi la réponse finale : une forme associée ne doit pas être
  // réintroduite comme traduction autonome par une autre branche du moteur.
  const associatedGreetingReplies = ["an moxo", "qa moxo"].map(form =>
    evaluate(`generateResponse(${JSON.stringify(form)})`)
  );
  console.log("ASSOCIATED_GREETING_DEBUG", JSON.stringify(associatedGreetingReplies));
  for (const reply of associatedGreetingReplies) {
    assert(!/\\{\\{pair:(?:an moxo|qa moxo)\\|/.test(reply),
      "Une forme associée non attestée ne doit jamais devenir une traduction affirmative");
  }
  for (const form of ["an moxo", "qa moxo"]) {
    const reply = evaluate(`generateResponse(${JSON.stringify(form)})`);
    assert(/à confirmer/.test(reply),
      "Une forme associée doit être explicitement signalée comme restant à confirmer");
  }
  const greetingReply = evaluate("generateResponse('bonjour')");
  assert(/\\{\\{pair:Xa wouy Diom\\|bonjour(?: ·|\\|)/.test(greetingReply),
    "La salutation principale doit rester la correspondance affirmative du livret");
  assert(!/\\{\\{pair:(?:an moxo|qa moxo)\\|/.test(greetingReply),
    "Les formes de demande de nouvelles ne doivent pas être publiées comme synonymes de bonjour");
  const pardonReply = evaluate("generateResponse('pardon')");
  assert(/\\{\\{pair:mbaari\\|pardon(?: ·|\\|)/.test(pardonReply),
    "La formule de pardon doit rester mbaari dans la réponse finale");
  assert(!/\\{\\{pair:yampa\\|pardon\\|/.test(pardonReply),
    "Le verbe yampa ne doit pas remplacer la formule de pardon");
  const wellbeingReply = evaluate("generateResponse('tu vas bien')");
  assert(/\\{\\{pair:toora su nta\\|tu vas bien(?: ·|\\|)/.test(wellbeingReply),
    "La question tu vas bien doit garder sa forme dédiée dans la réponse finale");
  assert(!/\\{\\{pair:toora nta\\|tu vas bien\\|/.test(wellbeingReply),
    "La formule ça va ne doit pas absorber tu vas bien dans la réponse finale");
  assert.equal(evaluate("attestationOf('qa moxo').level"), "review",
    "Une forme associée mais non explicitement attestée doit rester à vérifier");
  assert.equal(evaluate("lookupPhrasebook('comment allez-vous').length"), 0,
    "Une expression issue d'une source externe à confirmer ne doit pas être publiée comme réponse");
  assert.equal(evaluate("lookupPhrasebook('yampa').length"), 0,
    "Le verbe associé yampa ne doit pas être assimilé automatiquement à la formule mbaari");
  assert.equal(evaluate("lookupPhrasebook('pardon').map(p => p.snk).join('|')"), "mbaari",
    "La formule de pardon doit conserver sa forme principale documentée");
  assert.equal(evaluate("lookupPhrasebook('ça va').map(p => p.snk).join('|')"), "toora nta",
    "Ça va doit conserver sa formulation principale sans absorber tu vas bien");
  assert.equal(evaluate("lookupPhrasebook('tu vas bien').map(p => p.snk).join('|')"), "toora su nta",
    "Tu vas bien doit conserver la formulation propre donnée par le référent");
  assert.equal(evaluate("lookupPhrasebook('nawaari').length"), 1,
    "Une variante explicitement documentée doit rester recherchable");
  assert.equal(evaluate("attestationOf('nawaari').level"), "review",
    "Une entrée lexicale déjà classée à vérifier doit garder priorité sur le livret");
  const greetingForms = evaluate("lookupPhrasebook('Xa wouy Diom').map(p => p.fr).sort().join('|')");
  assert.equal(greetingForms, "bonjour|salut",
    "Une salutation commune doit conserver les deux gloses documentées sans les fusionner");
  assert.equal(evaluate("lookupPhrasebook('an moxo').length"), 0,
    "Une forme associée à une salutation ne doit pas devenir une traduction autonome sans attestation");
  assert.equal(evaluate("lookupPhrasebook('haabe').map(p => p.fr).join('|')"), "père",
    "La forme haabe ne doit pas absorber automatiquement le sens papa");
  assert.equal(evaluate("lookupPhrasebook('baaba').map(p => p.fr).join('|')"), "papa",
    "La forme baaba ne doit pas absorber automatiquement le sens père");
  assert.equal(evaluate("lookupPhrasebook('comment vas-tu').map(p => p.snk).join('|')"), "i kera di",
    "La question comment vas-tu doit conserver sa formulation principale documentée");
  const dagaMeanings = evaluate("lookupPhrasebook('daga').map(p => p.fr).sort().join('|')");
  assert.equal(dagaMeanings, "aller|partir",
    "Les gloses « aller » et « partir » doivent rester deux correspondances distinctes");
  const dagaReply = evaluate("generateResponse('daga')");
  assert(/emplois à distinguer/.test(dagaReply),
    "La réponse sur daga doit signaler les emplois distincts au lieu de les fusionner");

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
  assert(lexicalFallback && lexicalFallback.sentence, 'Une phrase multi-mots doit être composée avec les mots disponibles');
  assert(/n|maro|yige|koota/i.test(lexicalFallback.sentence), `Les mots disponibles doivent être réutilisés : ${lexicalFallback.sentence}`);
  const repeatedFallback = evaluate("composeLexicalPhraseFallback('je mange le riz et je mange')");
  assert(repeatedFallback && repeatedFallback.mapped.filter(x => /^(je|je mange)$/i.test(x.token || '')).length >= 2,
    'La composition ne doit pas supprimer les répétitions de mots');
  const partialFallback = evaluate("composeLexicalPhraseFallback('je mange un zorbax')");
  assert(partialFallback && partialFallback.missingFrench.includes('zorbax'),
    'Les mots sans correspondance doivent être signalés sans bloquer toute la composition');
  const fallbackReply = evaluate("fallbackComposedPhrase('je mange le riz chaque jour')");
  assert(/Correspondances lexicales trouvées/i.test(fallbackReply),
    'Quand la grammaire est incertaine, la réponse doit présenter les correspondances lexicales');
  assert(!fallbackReply.includes(lexicalFallback.sentence),
    'Le fallback ne doit pas présenter l’assemblage dans l’ordre français comme une phrase soninkée');
  assert(/Je n'ai pas trouvé de phrase complète attestée/i.test(fallbackReply),
    'Le fallback doit expliciter que la phrase complète n’est pas attestée');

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
  assert(missingLexical && !missing.includes("{{pair:" + missingLexical.sentence + "|"),
    'Le fallback ne doit pas afficher l’assemblage lexical complet comme phrase soninkée');
  assert(!/phrase composée automatiquement/i.test(missing),
    'Un fallback lexical incertain ne doit pas être présenté comme une phrase composée');
  // Si les mots existent, la composition doit aboutir même quand un complément
  // lexical est encore candidat/externe à vérifier (ex. « prière »).
  const prayer = evaluate("generateResponse('Traduis « je vais à la prière » en soninké')");
  assert(/Phrase soninké composée à partir du lexique/.test(prayer) && /\{\{pair:/.test(prayer),
    `Les mots disponibles doivent être transformés en phrase indicative, obtenu : ${prayer.slice(0, 360)}`);
  assert(!/Correspondances lexicales trouvées — phrase non composée/.test(prayer),
    'Une entrée lexicale disponible ne doit pas provoquer un arrêt au stade des correspondances');
  assert(/daga/i.test(prayer) && /ɲaagaye|naagaye/i.test(prayer),
    `La phrase doit réutiliser le verbe « daga » et le complément lexical de prière, obtenu : ${prayer.slice(0, 360)}`);

  // Une phrase composée est reconnue comme « Composé · lexique attesté »
  assert.equal(evaluate("attestationOf('N wa maro ke yigene').level"), 'composed');
  assert.equal(evaluate("attestationOf('N daga saxa').level"), 'composed');

  // ── Import documentaire du 18 décembre : candidat ≠ attestation ──
  const candidateLookupEntries = entries.filter(e =>
    String(e.source || "").startsWith("Mots soninké.docx —") &&
    /2026-12-18/.test(String(e.source || ""))
  );
  // 485 lignes candidates sont conservées dans le CSV source ; le moteur
  // ne charge ici que 476 formes distinctes après son dédoublonnage prudent.
  assert.equal(candidateLookupEntries.length, 476,
    `Expected 476 distinct runtime entries from 485 document records, got ${candidateLookupEntries.length}`);
  assert(candidateLookupEntries.every(e => e.isCandidate && /candidat_document_a_verifier/.test(e.statut || "")),
    "Every imported document entry must retain its explicit candidate status");
  assert.equal(evaluate("attestationOf('Salaamu aleykum').level"), "review",
    "A document-only expression must remain under review, not become corpus-attested");
  const candidateLookup = evaluate("lookupTerm('Salaamu aleykum')");
  assert(candidateLookup.exact.some(e => e.soninke === "Salaamu aleykum" && e.isCandidate),
    "The candidate must remain searchable without losing its candidate flag");
  assert(/à vérifier/.test(evaluate("formatEntryBullet(lookupTerm('Salaamu aleykum').exact[0])")),
    "The user-facing lexical result must visibly retain the review warning");

  console.log(`Authentic voice, linguistic guard & lexicon tests passed (${entries.length} unique entries)`);
})();
