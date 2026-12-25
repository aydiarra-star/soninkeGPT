/* SoninkeGPT — Académie progressive. Les contenus viennent exclusivement du corpus chargé. */
(function (root, factory) {
  const core = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  if (root) globalThis.SoninkeAcademyCore = core;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const LEVELS = ["debutant", "elementaire", "intermediaire", "avance", "maitrise"];
  const LEVEL_LABELS = {
    debutant: "Débutant", elementaire: "Élémentaire",
    intermediaire: "Intermédiaire", avance: "Avancé", maitrise: "Maîtrise"
  };

  // Plans pédagogiques des niveaux suivants : objectifs et séquences de travail,
  // sans fabriquer de formes soninké. Les leçons détaillées dépendront du corpus validé.
  const LEVEL_PATHWAYS = [
    {
      id: "debutant",
      purpose: "Acquérir les premiers repères de lecture, de compréhension et d’expression en soninké à partir des contenus de référence disponibles.",
      units: [
        "Découvrir les cinq voyelles et les vingt-et-une consonnes de l’alphabet de référence",
        "Distinguer les graphèmes ɲ et ŋ et connaître la notation ñ lorsqu’elle est utilisée",
        "Lire des syllabes et des formes attestées en respectant les voyelles longues et les consonnes doubles",
        "Reconnaître les nombres documentés et leurs formes principales, sans évaluer le zéro à confirmer",
        "Découvrir les premières situations de communication à partir des formulations réellement validées",
        "Réviser les leçons, vérifier les acquis et identifier les points à retravailler"
      ],
      skills: [
        "Identifier les 26 graphèmes de référence et retrouver leur repère de prononciation documenté",
        "Lire des formes du corpus sans confondre les variantes ni généraliser les correspondances",
        "Associer les valeurs numériques aux formes principales évaluables",
        "Comprendre les premières expressions et formulations uniquement lorsqu’elles sont attestées"
      ],
      entry: "Aucun prérequis linguistique : le parcours commence par l’alphabet et les repères de lecture.",
      completion: "Valider les étapes disponibles sur l’alphabet, la numération confirmée et les contenus débutants effectivement couverts, sans considérer les contenus absents comme acquis.",
      successCriteria: [
        "Obtenir au moins 80 % à chaque étape d’évaluation disponible, en commençant par l’alphabet puis la numération confirmée.",
        "Reconnaître les graphèmes et lire les formes étudiées en s’appuyant sur les repères et audios de référence disponibles.",
        "Distinguer les formes principales, les variantes documentées et les éléments explicitement laissés à confirmer."
      ]
    },
    {
      id: "elementaire",
      purpose: "Consolider les bases et commencer à communiquer dans des situations familières.",
      units: [
        "Révision de la lecture, de la prononciation et de l’orthographe",
        "Vocabulaire de la vie quotidienne organisé par thèmes",
        "Décrire les personnes, les objets et les lieux",
        "Exprimer des actions et construire des phrases simples",
        "Poser des questions et répondre dans des échanges courts",
        "Comprendre de courts dialogues et textes adaptés"
      ],
      skills: [
        "Retrouver une forme connue à partir de son sens et inversement",
        "Comprendre des phrases simples construites avec des formes attestées",
        "Participer à un échange familier à partir de modèles validés",
        "Lire un court texte en repérant les mots déjà étudiés"
      ],
      entry: "Avoir acquis les fondamentaux du parcours débutant et pouvoir reconnaître les formes essentielles.",
      completion: "Réussir des évaluations de vocabulaire, de compréhension et de production simple, puis une mise en situation fondée sur des dialogues validés.",
      successCriteria: [
        "Obtenir au moins 80 % aux évaluations lexicales proposées, dans les deux sens lorsque les traductions sont non ambiguës.",
        "Comprendre un court support composé uniquement de formes et de modèles validés.",
        "Réaliser une courte interaction guidée sans aide sur les éléments déjà étudiés."
      ]
    },
    {
      id: "intermediaire",
      purpose: "Comprendre des phrases plus élaborées et raconter des faits de la vie courante.",
      units: [
        "Approfondissement de la structure de la phrase",
        "Temps, aspect et repères temporels à partir d’exemples vérifiés",
        "Négation, interrogation et possession en contexte",
        "Relations entre les mots et organisation de l’information",
        "Raconter une expérience avec des phrases attestées",
        "Compréhension de textes et d’échanges plus longs"
      ],
      skills: [
        "Identifier les éléments qui organisent une phrase",
        "Comprendre les contrastes grammaticaux effectivement documentés",
        "Suivre un échange suivi et en restituer le sens",
        "Produire un court récit en s’appuyant sur des modèles vérifiés"
      ],
      entry: "Maîtriser les bases lexicales et les structures simples avant d’aborder les contrastes grammaticaux.",
      completion: "Valider la compréhension de textes, l’analyse de structures attestées et la production guidée d’un récit cohérent.",
      successCriteria: [
        "Obtenir au moins 80 % aux évaluations lexicales et de compréhension effectivement disponibles.",
        "Repérer correctement les structures grammaticales uniquement lorsqu’elles sont documentées et enseignées.",
        "Produire un court récit guidé à partir de modèles linguistiques validés."
      ]
    },
    {
      id: "avance",
      purpose: "Développer une expression nuancée, comprendre des discours variés et adapter son langage au contexte.",
      units: [
        "Structures de phrase complexes et enchaînement des idées",
        "Expressions figées, locutions et proverbes dont le sens est confirmé",
        "Registres de langue et situations de communication",
        "Récits détaillés, explications et argumentation",
        "Compréhension de discours oraux authentiques",
        "Reformulation et traduction contextualisée"
      ],
      skills: [
        "Comprendre les nuances d’une expression dans son contexte",
        "Organiser une explication ou un récit développé",
        "Adapter son expression à l’interlocuteur et à la situation",
        "Reformuler un message sans en perdre le sens"
      ],
      entry: "Maîtriser les structures intermédiaires et comprendre des textes suivis.",
      completion: "Réussir des tâches de compréhension approfondie, de reformulation et d’expression contextualisée à partir de contenus validés.",
      successCriteria: [
        "Obtenir au moins 80 % aux évaluations avancées réellement alimentées par des entrées explicitement validées à ce niveau.",
        "Justifier une reformulation par le sens et le contexte documentés, sans substituer une variante non confirmée.",
        "Adapter une production à la situation lorsque des modèles authentifiés sont disponibles."
      ]
    },
    {
      id: "maitrise",
      purpose: "Atteindre une maîtrise autonome et critique du soninké dans des situations variées.",
      units: [
        "Lecture approfondie de textes longs et de documents authentiques",
        "Discours spontanés, prise de parole et interaction soutenue",
        "Analyse des nuances, des proverbes et des références culturelles contextualisés",
        "Écriture structurée et argumentation développée",
        "Traduction et interprétation en tenant compte du contexte",
        "Variations régionales documentées et comparaison des usages"
      ],
      skills: [
        "Comprendre un discours long et en dégager les idées implicites",
        "S’exprimer avec précision et autonomie dans différents contextes",
        "Analyser les choix de formulation et les nuances culturelles",
        "Traduire ou reformuler en préservant le sens et le registre"
      ],
      entry: "Avoir validé les compétences avancées de compréhension, d’expression et de reformulation.",
      completion: "Présenter un dossier final combinant compréhension approfondie, expression orale, rédaction et traduction contextualisée.",
      successCriteria: [
        "Obtenir au moins 80 % aux évaluations de maîtrise constituées exclusivement de contenus validés à ce niveau.",
        "Démontrer une compréhension autonome sur des supports authentifiés et suffisamment documentés.",
        "Présenter une production orale ou écrite et une reformulation contextualisée évaluées humainement."
      ]
    }
  ];

  // Programme détaillé des niveaux : compétences et activités, sans fabriquer de formes soninkées.
  const LEVEL_LESSON_PLANS = {
  "elementaire": [
    [
      "Révision de l’alphabet et de la lecture",
      "Lire les graphèmes, distinguer les voyelles et consonnes et repérer les lettres propres à l’orthographe soninké.",
      "Graphèmes et sons validés; syllabes déjà attestées; lecture guidée de formes du corpus.",
      "Lecture à voix haute uniquement avec les enregistrements de référence disponibles.",
      "Lecture exacte des formes étudiées; aucune prononciation générée."
    ],
    [
      "Se présenter et présenter quelqu’un",
      "Réutiliser les éléments confirmés pour identifier une personne et présenter son prénom et son nom.",
      "Lexique de l’identité; modèles de présentation confirmés; repérage des pronoms sans généralisation.",
      "Reconnaissance, association forme-sens et répétition audio si disponible.",
      "Réponses fondées sur les modèles confirmés de l’Académie."
    ],
    [
      "Famille et entourage",
      "Comprendre et classer les termes familiaux déjà validés, en distinguant les relations documentées.",
      "Lexique familial; distinctions de parenté attestées; variantes à conserver séparément.",
      "Classement thématique et compréhension de fiches lexicales.",
      "Aucune relation familiale déduite d’un terme non confirmé."
    ],
    [
      "Nombres et quantités",
      "Reconnaître les nombres validés et distinguer les variantes enregistrées.",
      "Nombres confirmés; variantes graphiques; lecture et reconnaissance des valeurs disponibles.",
      "Association nombre-forme et révision espacée.",
      "Les valeurs absentes de la série restent signalées comme non étudiées."
    ],
    [
      "Vie quotidienne et environnement",
      "Étendre le vocabulaire des objets, lieux et activités à partir des entrées contrôlées du lexique.",
      "Objets et lieux; activités quotidiennes; regroupement par catégories attestées.",
      "Recherche lexicale, reconnaissance et réemploi des formes composées déjà présentes.",
      "Pas de phrase libre produite par substitution de mots."
    ],
    [
      "Comprendre des messages courts",
      "Lire et comprendre des expressions et phrases complètes déjà validées.",
      "Lecture de modèles; repérage des mots connus; compréhension globale sans extrapolation grammaticale.",
      "Questions de compréhension sur les contenus publiés.",
      "Seuls les textes dont chaque forme et traduction sont validées sont évalués."
    ]
  ],
  "intermediaire": [
    [
      "Consolider la structure de la phrase",
      "Analyser l’ordre des constituants dans les phrases complètes confirmées.",
      "Sujet et marqueurs; objet; forme verbale; comparaison de modèles attestés.",
      "Repérage des constituants dans des phrases publiées.",
      "Aucune permutation ni substitution non attestée."
    ],
    [
      "Actions, temps et aspect",
      "Comparer les constructions temporelles effectivement documentées.",
      "Action en cours; futur lointain; imminence; limites entre formes confirmées et hypothèses.",
      "Classement des modèles selon leur sens français validé.",
      "Les catégories ne sont enseignées que si les modèles correspondants sont validés."
    ],
    [
      "Négation en contexte",
      "Reconnaître les constructions négatives confirmées et leurs contextes d’emploi.",
      "Impératif négatif; autres formes négatives à reconnaître; comparaison avec modèles affirmatifs sûrs.",
      "Identification et comparaison guidées; production seulement pour les modèles traduits avec certitude.",
      "Les formes sans traduction complète restent en reconnaissance passive."
    ],
    [
      "Questions et réponses",
      "Comprendre les formes interrogatives complètes lorsque des paires question-réponse fiables sont disponibles.",
      "Inventaire des formes; vérification de phrases complètes; distinction entre mot interrogatif isolé et question.",
      "Compréhension de paires validées, sans dialogue fabriqué.",
      "La production est désactivée tant qu’un modèle complet n’est pas confirmé."
    ],
    [
      "Possession et nombre",
      "Étudier les relations de possession et les variations de nombre à partir d’exemples concordants.",
      "Possessifs; relations entre possesseur et possédé; singulier/pluriel documenté.",
      "Repérage dans des exemples validés et comparaison de formes.",
      "Pas de paradigme reconstruit à partir de mots isolés."
    ],
    [
      "Lire et restituer un échange",
      "Comprendre un dialogue ou texte court suivi et restituer uniquement les informations explicites.",
      "Textes authentifiés; vocabulaire connu; liens entre propositions déjà attestés.",
      "Questions de compréhension et résumé français contrôlé.",
      "Pas de dialogue pédagogique inventé."
    ]
  ],
  "avance": [
    [
      "Syntaxe et enchaînement",
      "Analyser les phrases longues et leurs relations internes à partir de données complètes.",
      "Constituants; enchaînement; subordination si attestée; comparaison de structures.",
      "Annotation de textes authentifiés et analyse guidée.",
      "Aucune règle générale tirée d’un exemple unique."
    ],
    [
      "Expressions, locutions et proverbes",
      "Interpréter les expressions figées en tenant compte du sens et du contexte établis.",
      "Expressions multi-mots; sens contextuel; variantes; proverbes documentés.",
      "Association expression-contexte et interprétation contrôlée.",
      "Une interprétation culturelle non confirmée est exclue."
    ],
    [
      "Registres et situations",
      "Comparer les usages selon les contextes réellement documentés.",
      "Formules de politesse; interjections; registres; contexte d’énonciation.",
      "Classement d’exemples authentifiés par situation.",
      "Pas d’étiquette familier/formel sans preuve contextuelle."
    ],
    [
      "Récit et explication",
      "Comprendre l’organisation d’un récit ou d’une explication à partir de textes validés.",
      "Chronologie; reprises; informations explicites; connecteurs attestés.",
      "Analyse de texte et restitution structurée en français.",
      "La production soninkée longue attend des modèles suffisants."
    ],
    [
      "Compréhension orale approfondie",
      "Comprendre des enregistrements authentiques et distinguer les formes réellement prononcées.",
      "Écoute intégrale; segments disponibles; comparaison audio/graphie; variantes.",
      "Écoute et identification uniquement avec audios validés.",
      "Aucun audio synthétique ni prononciation reconstruite."
    ],
    [
      "Reformulation et traduction contextualisée",
      "Comparer les sens et les nuances sans imposer d’équivalence hors contexte.",
      "Sens principaux; polysémie; expressions; contexte de la phrase.",
      "Choix de traduction motivé et reformulation française.",
      "Les traductions incertaines sont marquées et non notées."
    ]
  ],
  "maitrise": [
    [
      "Lecture critique de documents authentiques",
      "Analyser des textes longs en séparant compréhension, interprétation et incertitude lexicale.",
      "Textes authentifiés; vocabulaire; structure; références explicites.",
      "Dossier de lecture avec justification des interprétations.",
      "Les passages ambigus restent explicitement ambigus."
    ],
    [
      "Écoute et interaction soutenue",
      "Comprendre des échanges naturels et suivre plusieurs tours de parole.",
      "Enregistrements de référence; segmentation; tours de parole; variantes attestées.",
      "Écoute détaillée et restitution du contenu.",
      "Interaction orale évaluée seulement avec corpus de dialogues suffisant."
    ],
    [
      "Nuances et contexte culturel",
      "Étudier les proverbes et expressions avec leurs usages et contextes documentés.",
      "Locutions; proverbes; contexte; sens littéral et sens établi.",
      "Analyse contextualisée de cas attestés.",
      "Aucune explication culturelle spéculative."
    ],
    [
      "Écriture structurée",
      "Observer l’organisation des textes écrits et préparer des productions guidées par des modèles validés.",
      "Cohérence; progression; reprises; structures longues attestées.",
      "Plan, analyse de modèle et rédaction guidée lorsque les patrons sont disponibles.",
      "Pas de correction automatique fondée sur une grammaire non validée."
    ],
    [
      "Traduction et médiation",
      "Traduire en préservant le sens, le registre et les limites de l’information disponible.",
      "Équivalences; polysémie; expressions; contexte et variantes.",
      "Traduction commentée et comparaison de solutions attestées.",
      "Les alternatives non vérifiées ne sont pas présentées comme équivalentes."
    ],
    [
      "Variation et autonomie linguistique",
      "Distinguer les variantes documentées et savoir qualifier le degré de certitude d’une forme.",
      "Variantes régionales; graphies; provenance interne; certitude et validation.",
      "Audit d’une fiche lexicale et justification des choix.",
      "Ne jamais fusionner deux variantes sans preuve."
    ]
  ]
};

  // Enrichissement progressif : quatre unités supplémentaires par niveau, sans ajouter de formes soninkées non validées.
  LEVEL_LESSON_PLANS.elementaire.push(
    ["Compréhension et mémorisation thématique", "Organiser les formes déjà étudiées par domaines de la vie quotidienne et retrouver leur sens sans confondre les variantes.", "Fiches thématiques; familles de sens; variantes graphiques distinctes; formes dont le statut est confirmé.", "Classement, rappel actif et association forme-traduction à partir des entrées disponibles.", "Une forme n’est intégrée qu’avec une traduction et un statut suffisamment confirmés."],
    ["Décrire et comparer à partir de modèles", "Repérer les mots descriptifs et les oppositions réellement illustrées dans le corpus.", "Adjectifs attestés; oppositions documentées; exemples complets lorsqu’ils existent; limites des généralisations.", "Repérage des éléments descriptifs et comparaison de fiches lexicales validées.", "Aucune opposition ni phrase descriptive n’est créée par simple substitution."],
    ["Lire des consignes et des textes courts", "Développer une lecture autonome de contenus courts dont les formes et le sens sont contrôlés.", "Mots connus; expressions complètes; segmentation prudente; compréhension explicite.", "Lecture silencieuse, repérage des informations et restitution en français.", "Le texte doit être complet et validé; les lacunes ne sont jamais reconstituées."],
    ["Réemploi et bilan élémentaire", "Réinvestir les acquis dans des tâches de reconnaissance, de compréhension et de restitution adaptées.", "Révision cumulative; formes maîtrisées; erreurs fréquentes; disponibilité audio réelle.", "Évaluation mixte de vocabulaire, lecture, écoute disponible et restitution guidée.", "Le niveau est validé sur les compétences effectivement évaluables, sans pénaliser les contenus absents."]
  );

  LEVEL_LESSON_PLANS.intermediaire.push(
    ["Comparer des variantes et des constructions", "Distinguer les variantes lexicales et grammaticales sans les considérer automatiquement comme interchangeables.", "Formes parallèles; contextes d’emploi; contrastes attestés; divergences encore ouvertes.", "Tableaux de comparaison construits uniquement à partir de paires confirmées.", "Aucune variante n’est fusionnée et aucune règle n’est déduite d’un seul exemple."],
    ["Développer la compréhension de dialogues", "Suivre plusieurs interventions et identifier les informations explicites, les reprises et les changements de sujet.", "Dialogues complets; tours de parole; lexique connu; enregistrements de référence disponibles.", "Écoute ou lecture guidée, identification des interlocuteurs et restitution structurée.", "Aucun dialogue pédagogique n’est fabriqué pour combler une lacune du corpus."],
    ["Raconter et ordonner des faits", "Comprendre l’organisation temporelle d’un récit à partir de constructions et de repères attestés.", "Repères temporels; enchaînement des faits; marqueurs confirmés; modèles narratifs complets.", "Remise en ordre d’informations explicitement présentes et résumé en français.", "La production soninkée est limitée aux patrons narratifs suffisamment documentés."],
    ["Évaluation intégrée intermédiaire", "Combiner compréhension lexicale, analyse grammaticale et restitution cohérente sur des contenus plus longs.", "Révision des structures confirmées; compréhension écrite et orale; analyse de formes; autoévaluation.", "Étude d’un texte ou dialogue validé, questions de compréhension et analyse de modèles.", "Les notions en attente de validation ne sont ni notées ni présentées comme acquises."]
  );

  LEVEL_LESSON_PLANS.avance.push(
    ["Cohésion et organisation du discours", "Étudier les relations entre propositions et les moyens de continuité du discours lorsqu’ils sont attestés.", "Reprises lexicales; connecteurs documentés; progression thématique; structures complexes confirmées.", "Annotation de textes authentifiés et repérage des liens explicitement exprimés.", "Aucun connecteur ni schéma syntaxique n’est extrapolé à partir d’une traduction française."],
    ["Nuances lexicales et polysémie", "Interpréter une forme selon son contexte et distinguer ses sens confirmés de ses emplois encore incertains.", "Entrées polysémiques; exemples contextualisés; expressions figées; variantes de sens.", "Étude de cas, choix du sens adapté et justification à partir du contexte disponible.", "Un sens secondaire n’est enseigné que s’il est documenté et suffisamment confirmé."],
    ["Argumenter et expliquer", "Analyser la construction d’une explication ou d’une argumentation sans inventer de patrons de phrase.", "Textes explicatifs; prises de position authentifiées; enchaînement des idées; vocabulaire abstrait validé.", "Plan de discours, repérage des arguments et restitution structurée en français.", "La production longue reste guidée par des modèles complets et validés."],
    ["Évaluation de compréhension avancée", "Mesurer la capacité à interpréter, reformuler et comparer des contenus authentiques complexes.", "Textes et audios validés; implicite seulement lorsqu’il est établi; nuances; variation documentée.", "Dossier de compréhension, reformulation contextualisée et justification des choix lexicaux.", "Les interprétations discutables sont signalées et ne deviennent pas des réponses uniques imposées."]
  );

  LEVEL_LESSON_PLANS.maitrise.push(
    ["Analyse linguistique autonome", "Examiner les structures, les variantes et les choix de formulation en distinguant faits observés et hypothèses.", "Corpus de textes; structures récurrentes; variantes; limites des généralisations; terminologie contrôlée.", "Annotation argumentée d’un extrait et formulation de constats appuyés sur plusieurs occurrences.", "Toute règle générale doit reposer sur plusieurs exemples concordants et rester révisable."],
    ["Médiation interculturelle contextualisée", "Expliquer les références, expressions et usages culturels sans détacher une forme de sa situation.", "Expressions contextualisées; proverbes confirmés; interlocuteurs; situation et intention documentées.", "Étude de situations authentifiées et comparaison de reformulations possibles.", "Aucune interprétation culturelle spéculative n’est présentée comme une vérité."],
    ["Production écrite et orale encadrée", "Préparer des productions longues en s’appuyant sur des modèles et des structures dont l’usage est confirmé.", "Organisation du texte; cohérence; structures complexes disponibles; vocabulaire validé; audio de référence.", "Préparation, rédaction ou prise de parole guidée, puis révision avec critères explicites.", "La correction automatique ne sanctionne jamais une construction qui n’a pas été documentée."],
    ["Projet final de maîtrise", "Mobiliser les compétences de lecture, d’écoute, d’analyse, de rédaction et de médiation dans un dossier cohérent.", "Sélection de contenus authentifiés; analyse des variantes; traduction contextualisée; bilan des incertitudes.", "Dossier final avec compréhension, restitution, analyse linguistique et production encadrée.", "La validation porte sur les compétences démontrées et distingue clairement les éléments certains des éléments à confirmer."]
  );

  function getLevelLessonPlan(level) {
    return LEVEL_LESSON_PLANS[level] || [];
  }

  function getLevelPathway(level) {
    return LEVEL_PATHWAYS.find(pathway => pathway.id === level) || null;
  }

  // Identifiant stable pour suivre l'étude des unités sans confondre
  // progression pédagogique et validation linguistique.
  function levelUnitKey(level, index) {
    if (!LEVEL_LESSON_PLANS[level] || !Number.isInteger(index) || index < 0 ||
        index >= LEVEL_LESSON_PLANS[level].length) return null;
    return `${level}:${index}`;
  }

  function getLevelUnitProgress(level, completedKeys = []) {
    const units = getLevelLessonPlan(level);
    const completed = new Set(Array.isArray(completedKeys) ? completedKeys : []);
    const count = units.reduce((sum, _, index) =>
      sum + (completed.has(levelUnitKey(level, index)) ? 1 : 0), 0);
    return {
      total: units.length,
      completed: count,
      percent: units.length ? Math.round(count / units.length * 100) : 0
    };
  }
  const FOUNDATION_MODULES = [
    {
      id: "alphabet",
      title: "1. Alphabet soninké",
      vowels: ["a", "e", "i", "o", "u"],
      consonants: ["b", "c", "d", "f", "g", "h", "j", "k", "l", "m", "n", "ɲ", "ŋ", "p", "q", "r", "s", "t", "w", "x", "y"],
      sounds: [
        ["a", "a", "Alla", "Dieu"], ["b", "b", "barama", "marmite"], ["c", "th / ti / tch", "ceero", "perroquet"],
        ["d", "d", "dala", "mare"], ["e", "é", "gesere", "généalogiste"], ["f", "f (ou h selon les parlers)", "fare", "âne"],
        ["g", "g dur", "gede", "puits"], ["h", "h aspiré", "hoore", "noble"], ["i", "i", "iyo", "oui"],
        ["j", "di / dj", "jaare", "griot"], ["k", "k", "ka", "maison"], ["l", "l", "labo", "couteau"],
        ["m", "m", "ma", "mère"], ["n", "n", "na", "vache"], ["ɲ", "gn / ny", "ɲogome", "chameau"],
        ["ŋ", "ng", "fanŋe", "fleuve"], ["o", "o", "orodoome", "bouteille"], ["p", "p", "pandi", "pioche"],
        ["q", "q uvulaire", "samaqe", "serpent"], ["r", "r roulé", "renme", "enfant"], ["s", "s", "sere", "personne"],
        ["t", "t", "te", "champ"], ["u", "ou", "unmu", "Oumou"], ["w", "w / ou", "waaga", "l’an prochain"],
        ["x", "kh uvulaire", "xaaxo", "hivernage"], ["y", "y", "yaaxe", "œil"]
      ],
      note: "L’alphabet de référence compte 26 lettres : 5 voyelles et 21 consonnes. ɲ et ŋ sont des lettres à part entière. Selon les usages régionaux, ɲ peut aussi s’écrire ñ."
    },
    {
      id: "names",
      title: "2. Se présenter : prénom",
      vocabulary: [
        { form: "toxo", french: "prénom individuel" },
        { form: "janmu", french: "nom de famille" }
      ],
      examples: [
        { form: "An toxo", french: "Quel est ton prénom ?" },
        { form: "N toxo …", french: "Mon prénom est …" }
      ],
      note: "Remplace les points par ton prénom. Les noms propres (Moussa, Aïssata, etc.) gardent leur identité : cette leçon apprend à les présenter, elle ne leur invente pas de traduction."
    },
    {
      id: "pronouns",
      title: "3. Les pronoms sujets",
      shortSeries: [
        { form: "n", french: "je" }, { form: "an", french: "tu" },
        { form: "a", french: "il / elle" }, { form: "o", french: "nous" },
        { form: "xa", french: "vous" }, { form: "i", french: "ils / elles" }
      ],
      longSeries: [
        { form: "nke", french: "je / moi" }, { form: "anke", french: "tu / toi" },
        { form: "ake", french: "il / elle" }, { form: "oku", french: "nous" },
        { form: "xaku", french: "vous" }, { form: "iku", french: "ils / elles" }
      ],
      note: "Le corpus du projet distingue une série brève et une série longue. La série longue peut avoir une valeur de sujet ou d’emphase selon le contexte ; ne les mélange pas automatiquement."
    },
    {
      id: "numbers",
      title: "4. Compter et comprendre les nombres",
      numbers: [
        { value: "0", forms: ["xafu", "duuro"], french: "zéro", status: "à confirmer", note: "Deux formes sont rapportées, mais leur distinction et leur emploi exact doivent être confirmés avant une évaluation." },
        { value: "1", forms: ["baane"], french: "un" },
        { value: "2", forms: ["fillo"], variants: ["filli", "hillo"], french: "deux" },
        { value: "3", forms: ["sikko"], variants: ["sikki"], french: "trois" },
        { value: "4", forms: ["naxato"], variants: ["naxati"], french: "quatre" },
        { value: "5", forms: ["karago"], variants: ["karagi"], french: "cinq" },
        { value: "6", forms: ["tunmu"], variants: ["tunmi"], french: "six" },
        { value: "7", forms: ["ɲeru"], variants: ["ñeru"], french: "sept" },
        { value: "8", forms: ["segu"], variants: ["seegu", "segi"], french: "huit" },
        { value: "9", forms: ["kabu"], variants: ["kabi"], french: "neuf" },
        { value: "10", forms: ["tanmu"], variants: ["tanmi"], french: "dix" },
        { value: "11", forms: ["tanmu do baane"], french: "onze" },
        { value: "12", forms: ["tanmu do fillo"], french: "douze" },
        { value: "13", forms: ["tanmu do sikko"], french: "treize" },
        { value: "14", forms: ["tanmu do naxato"], french: "quatorze" },
        { value: "15", forms: ["tanmu do karago"], french: "quinze" },
        { value: "16", forms: ["tanmu do tunmu"], french: "seize" },
        { value: "17", forms: ["tanmu do ɲeru"], french: "dix-sept" },
        { value: "18", forms: ["tanmu do segu"], french: "dix-huit" },
        { value: "19", forms: ["tanmu do kabu"], french: "dix-neuf" },
        { value: "20", forms: ["tanpille"], french: "vingt" },
        { value: "30", forms: ["tanjikke"], french: "trente" },
        { value: "40", forms: ["tannaxate"], french: "quarante" },
        { value: "50", forms: ["tankarage"], french: "cinquante" },
        { value: "60", forms: ["tandume"], french: "soixante" },
        { value: "70", forms: ["tanɲere", "tanñere"], french: "soixante-dix" },
        { value: "80", forms: ["tansege"], french: "quatre-vingts" },
        { value: "90", forms: ["tankabe"], french: "quatre-vingt-dix" },
        { value: "100", forms: ["kame"], variants: ["keme"], french: "cent" },
        { value: "200", forms: ["kamo filli"], french: "deux cents" },
        { value: "300", forms: ["kamo sikki"], french: "trois cents" },
        { value: "400", forms: ["kamo naxati"], french: "quatre cents" },
        { value: "500", forms: ["kamo karagi"], french: "cinq cents" },
        { value: "600", forms: ["kamo tunmi"], french: "six cents" },
        { value: "700", forms: ["kamo ɲeeri"], french: "sept cents" },
        { value: "800", forms: ["kamo seegi"], french: "huit cents" },
        { value: "900", forms: ["kamo kabi"], french: "neuf cents" },
        { value: "1 000", forms: ["wujune"], french: "mille" },
        { value: "2 000", forms: ["wujunu filli"], french: "deux mille" }
      ],
      compositionRules: [
        {
          title: "Former les nombres de 11 à 19",
          explanation: "La dizaine tanmu est suivie de do puis du nombre de 1 à 9.",
          examples: ["11 = tanmu do baane", "15 = tanmu do karago", "19 = tanmu do kabu"]
        },
        {
          title: "Former les nombres entre les dizaines",
          explanation: "La dizaine est suivie de do puis de l’unité. Les multiples de dix gardent leur graphie propre.",
          examples: ["21 = tanpille do baane", "25 = tanpille do karago", "99 = tankabe do kabu"]
        },
        {
          title: "Former les centaines",
          explanation: "Cent se dit kame. À partir de deux cents, le modèle documenté emploie kamo suivi de la forme numérique correspondante.",
          examples: ["100 = kame", "200 = kamo filli", "500 = kamo karagi"]
        },
        {
          title: "Former les milliers",
          explanation: "Mille se dit wujune. Les formes composées au-delà de mille suivent les modèles documentés, sans extrapolation automatique.",
          examples: ["1 000 = wujune", "2 000 = wujunu filli", "1 234 = wujune do kamo filli do tanjikke do naxato"]
        }
      ],
      learningSequence: [
        "Reconnaître les chiffres de 0 à 9 et associer chaque nombre à sa forme soninkée.",
        "Mémoriser les nombres de 1 à 10, puis construire 11 à 19 avec le modèle documenté.",
        "Apprendre les dizaines de 20 à 90 et former les nombres intermédiaires.",
        "Découvrir les centaines de 100 à 900 et les formes de mille.",
        "Lire un nombre écrit en chiffres et retrouver sa forme soninkée documentée.",
        "Comparer, classer et compter des quantités avec les formes dont l’emploi est confirmé."
      ],
      note: "Les formes principales suivent l’orthographe latine de référence. Les variantes présentes dans les ressources sont conservées côte à côte pour comparaison, sans être déclarées automatiquement interchangeables. Le zéro reste en attente de clarification. Les formes des nombres abstraits ne doivent pas être confondues avec le comptage concret après un nom.",
      countingNote: "Le comptage concret des objets peut employer des constructions différentes du simple énoncé abstrait d’un nombre. Les modèles et variations régionales doivent être validés séparément avant de proposer des exercices de production.",
      arithmeticNote: "Les premiers exercices peuvent porter sur la reconnaissance des chiffres, l’ordre croissant et décroissant, les quantités illustrées et les opérations écrites avec des chiffres. Les mots soninkés pour les opérations ne sont pas inventés."

    }
  ];

  const BEGINNER_GUIDES = {
  "alphabet-vowels": [
    "Reconnaître les cinq voyelles et leur graphie.",
    "Repérer chaque voyelle dans la fiche alphabet ; les lire séparément ; retrouver celles qui apparaissent dans les formes du corpus.",
    "L’apprenant reconnaît et recopie les cinq voyelles sans les confondre."
  ],
  "alphabet-consonants": [
    "Identifier les consonnes et les lettres particulières.",
    "Lire les consonnes de la fiche ; distinguer les lettres simples de ɲ et ŋ ; retrouver les graphies dans les exemples affichés.",
    "L’apprenant reconnaît les 21 consonnes de la fiche, notamment ɲ et ŋ."
  ],
  "syllables": [
    "Observer comment les lettres se combinent dans les formes écrites.",
    "Repérer les groupes de lettres ; segmenter uniquement les formes dont la lecture est établie ; recopier sans ajouter de syllabe supposée.",
    "L’apprenant sait observer et recopier une forme sans modifier son orthographe."
  ],
  "length-tone": [
    "Prendre conscience de la durée et des tons en soninké.",
    "Écouter les enregistrements disponibles ; comparer les différences réellement audibles ; noter les cas à revoir avec un locuteur compétent.",
    "L’apprenant sait que durée et ton peuvent distinguer des formes et évite de les neutraliser."
  ],
  "numbers": [
    "Lire les chiffres et mémoriser les nombres disponibles.",
    "Associer chaque chiffre aux formes affichées ; lire dans les deux sens ; réviser les variantes sans les mélanger.",
    "L’apprenant reconnaît les nombres enseignés et leurs variantes présentées."
  ],
  "identity": [
    "Demander et donner son prénom et son nom.",
    "Étudier les mots de la fiche ; lire les deux formulations validées ; remplacer uniquement l’emplacement prévu par son propre prénom.",
    "L’apprenant comprend les formulations et sait où placer son prénom."
  ],
  "greetings": [
    "Reconnaître les salutations selon le contexte.",
    "Classer les formes disponibles ; écouter celles qui ont un audio complet ; distinguer salutation et réponse quand le corpus le permet.",
    "L’apprenant reconnaît les salutations réellement présentes et leur traduction."
  ],
  "courtesy": [
    "Comprendre les expressions de politesse et les réponses sociales.",
    "Repérer les remerciements, excuses, accords et refus attestés ; écouter les audios disponibles ; réviser chaque expression avec son sens.",
    "L’apprenant reconnaît les expressions de politesse présentes dans la leçon."
  ],
  "pronouns": [
    "Distinguer les formes brèves et longues des pronoms.",
    "Mémoriser les séries séparément ; observer leurs emplois dans les exemples validés ; ne pas substituer une forme à l’autre sans contexte.",
    "L’apprenant reconnaît les deux séries et sait que leur emploi dépend du contexte."
  ],
  "people": [
    "Désigner des personnes avec le vocabulaire disponible.",
    "Repérer les mots désignant des personnes ; distinguer les catégories de personnes ; réviser les formes et traductions attestées.",
    "L’apprenant identifie les mots de personne présents dans le corpus."
  ],
  "family": [
    "Nommer les membres de la famille et préciser les relations.",
    "Étudier séparément père, famille, épouse, aîné(e) et oncle maternel ; distinguer les liens de parenté ; ne pas généraliser un terme à une relation qu’il ne désigne pas.",
    "L’apprenant associe chaque forme à la relation familiale indiquée dans sa traduction."
  ],
  "people-description": [
    "Comprendre les mots qui décrivent une personne.",
    "Repérer les adjectifs disponibles ; associer chaque forme à son sens ; observer les éventuelles oppositions seulement lorsqu’elles sont attestées.",
    "L’apprenant reconnaît les adjectifs présents et leur traduction."
  ],
  "home": [
    "Nommer la maison, les pièces et quelques éléments de l’habitation.",
    "Distinguer le mot général pour maison, le terme désignant une pièce ou une case, la cuisine et le battant de porte ; écouter l’enregistrement uniquement lorsqu’il correspond à la traduction affichée.",
    "L’apprenant distingue les quatre formes de la fiche et leur sens."
  ],
  "food": [
    "Reconnaître les aliments, les repas et les actions de manger et boire.",
    "Étudier les verbes séparément des noms ; distinguer le riz, le lait, le colostrum, le repas d’accueil et le couscous sans sauce ; ne pas fabriquer de recette ni de dialogue.",
    "L’apprenant reconnaît les formes de la fiche et distingue les actions des noms."
  ],
  "body-health": [
    "Nommer les parties du corps et les besoins essentiels.",
    "Repérer les parties du corps ; distinguer partie du corps, état et besoin ; apprendre uniquement les formes et sens vérifiés.",
    "L’apprenant distingue les catégories et reconnaît les mots enseignés."
  ],
  "days-time": [
    "Se repérer dans le temps quotidien.",
    "Regrouper les moments de la journée et les repères calendaires ; comparer les formes disponibles ; réviser les traductions sans compléter les séries absentes.",
    "L’apprenant reconnaît les repères temporels présents dans le corpus."
  ],
  "places": [
    "Nommer les lieux de la vie quotidienne.",
    "Classer les lieux par type ; identifier les lieux familiers ; réviser les formes attestées et leurs traductions.",
    "L’apprenant reconnaît les lieux proposés et leur sens."
  ],
  "directions": [
    "Comprendre les indications spatiales.",
    "Distinguer direction, position et distance ; observer les formes disponibles ; ne pas construire d’itinéraire verbal sans phrase modèle vérifiée.",
    "L’apprenant identifie les indications spatiales présentes."
  ],
  "market": [
    "Reconnaître les mots utiles au marché et aux échanges commerciaux.",
    "Distinguer le lieu du marché, vendre, montrer sa marchandise, la quantité et le prix ; comparer les verbes sans construire une phrase non attestée ; aucun montant ni dialogue n’est inventé.",
    "L’apprenant reconnaît les formes commerciales disponibles et leur traduction."
  ],
  "verbs": [
    "Reconnaître les verbes fréquents.",
    "Repérer les verbes dans la liste ; apprendre leur sens ; observer leurs emplois uniquement dans les phrases attestées.",
    "L’apprenant reconnaît les verbes proposés et leur traduction."
  ],
  "sentence-order": [
    "Observer l’ordre des mots dans une phrase simple.",
    "Lire les phrases complètes attestées ; repérer les éléments récurrents ; comparer plusieurs exemples avant de formuler une règle.",
    "L’apprenant décrit un ordre observé sans généraliser à partir d’un exemple unique."
  ],
  "present-future": [
    "Découvrir les repères temporels et aspectuels.",
    "Comparer les phrases attestées ; identifier les marqueurs explicitement présents ; distinguer ce qui est observé de ce qui reste à confirmer.",
    "L’apprenant repère les contrastes enseignés sans inventer de conjugaison."
  ],
  "negation": [
    "Reconnaître la négation dans une phrase.",
    "Comparer des exemples affirmatifs et négatifs uniquement lorsqu’ils existent ; repérer les éléments qui changent ; vérifier le sens global.",
    "L’apprenant reconnaît une négation dans les exemples étudiés."
  ],
  "questions": [
    "Comprendre les questions simples.",
    "Repérer les mots interrogatifs attestés ; distinguer question ouverte et question oui/non si des exemples existent ; écouter les formulations disponibles.",
    "L’apprenant identifie les formes interrogatives étudiées."
  ],
  "possession": [
    "Comprendre comment l’appartenance est exprimée.",
    "Observer les exemples complets ; repérer le possesseur et l’élément possédé ; ne pas appliquer un modèle sans plusieurs exemples concordants.",
    "L’apprenant repère les relations de possession dans les exemples validés."
  ],
  "singular-plural": [
    "Distinguer singulier et pluriel.",
    "Comparer les formes attestées au singulier et au pluriel ; noter les alternances ; éviter de supposer une marque unique pour tous les noms.",
    "L’apprenant reconnaît les oppositions effectivement illustrées."
  ],
  "reading": [
    "Lire et comprendre un court texte accessible.",
    "Lire le texte disponible ; repérer les mots déjà étudiés ; vérifier le sens phrase par phrase sans compléter les passages absents.",
    "L’apprenant comprend les éléments du texte qui sont couverts par le vocabulaire appris."
  ],
  "dialogue": [
    "Suivre un premier échange entre deux personnes.",
    "Lire les répliques disponibles ; identifier qui parle et l’intention de chaque réplique ; écouter les audios complets lorsqu’ils existent.",
    "L’apprenant comprend l’enchaînement des répliques réellement disponibles."
  ],
  "review": [
    "Faire le bilan des acquis du niveau débutant.",
    "Reprendre les formes marquées comme acquises ; tester la reconnaissance et la traduction ; réécouter les audios de référence ; noter les thèmes à retravailler.",
    "L’apprenant identifie ses acquis et les points qui nécessitent encore de la pratique."
  ]
};

  const BEGINNER_CURRICULUM = [
    ["alphabet-vowels", "Lire les voyelles", "Reconnaître les cinq voyelles, leur qualité et leur place dans les mots.", "lecture", [], "alphabet"],
    ["alphabet-consonants", "Lire les consonnes", "Identifier les consonnes, y compris ɲ et ŋ, et distinguer les sons proches.", "lecture", [], "alphabet"],
    ["syllables", "Former et lire des syllabes", "Assembler consonnes et voyelles, repérer les syllabes et lire des mots courts attestés.", "lecture", [], "alphabet"],
    ["length-tone", "Voyelles longues, consonnes doubles et tons", "Écouter les différences de durée, de gémination et de hauteur sans confondre les mots.", "écoute", [], "alphabet"],
    ["numbers", "Compter et reconnaître les nombres", "Mémoriser les nombres confirmés, lire les chiffres et compter dans des situations simples.", "vocabulaire", [], "numbers"],
    ["identity", "Dire son prénom et son nom", "Demander et donner son prénom et son nom avec les formulations déjà validées.", "conversation", ["prénom", "nom de famille"], "names"],
    ["greetings", "Saluer et prendre des nouvelles", "Reconnaître les salutations et étudier les réponses disponibles dans le corpus.", "conversation", ["bonjour", "salut", "bonsoir", "bienvenue", "salutation"], ""],
    ["courtesy", "Politesse et vie sociale", "Étudier les remerciements, les excuses, l’accord et le refus lorsqu’ils sont attestés.", "conversation", ["merci", "pardon", "excuse", "s'il vous plaît", "s'il te plaît", "oui", "non"], ""],
    ["pronouns", "Les pronoms personnels", "Distinguer les formes brèves et les formes longues/emphatiques selon leur emploi.", "grammaire", [], "pronom|pronoun"],
    ["people", "Présenter une autre personne", "Nommer une personne et comprendre les entrées lexicales relatives aux personnes.", "conversation", ["personne", "homme", "femme", "garçon", "fille", "ami", "amie", "enfant"], ""],
    ["family", "La famille et les liens de parenté", "Identifier les membres de la famille et parler de son entourage avec le vocabulaire validé.", "vocabulaire", ["famille", "père", "mère", "parent", "frère", "sœur", "soeur", "fils", "fille", "mari", "épouse", "oncle", "tante", "grand-père", "grand-mère"], "membre famille|parent"],
    ["people-description", "Décrire une personne", "Comprendre les mots de base pour parler d’une personne et de ses caractéristiques.", "vocabulaire", ["grand", "petit", "jeune", "vieux", "vieil", "beau", "belle", "fort", "faible"], "adjectif"],
    ["home", "La maison et les objets du quotidien", "Nommer les lieux et objets familiers à partir du lexique disponible.", "vocabulaire", ["maison", "chambre", "porte", "fenêtre", "toit", "cour", "lit", "chaise", "table", "cuisine", "eau"], "habitation|objet"],
    ["food", "Les aliments et les repas", "Reconnaître les aliments, les boissons et les actions simples liées au repas.", "vocabulaire", ["manger", "boire", "repas", "riz", "lait", "pain", "viande", "poisson", "eau", "nourriture", "aliment"], "aliment|boisson|repas"],
    ["body-health", "Le corps et les besoins essentiels", "Identifier les parties du corps et comprendre quelques besoins ou états courants.", "vocabulaire", ["corps", "tête", "œil", "oeil", "main", "pied", "bouche", "oreille", "nez", "malade", "douleur", "faim", "soif"], "partie du corps|organe|sante"],
    ["days-time", "Les jours et les moments de la journée", "Se repérer dans la journée, les jours et les expressions de temps disponibles.", "vocabulaire", ["jour", "nuit", "matin", "soir", "midi", "hier", "aujourd'hui", "demain", "semaine", "mois", "année", "heure"], "temps|jour|date"],
    ["places", "Le village, la ville et les lieux", "Nommer des lieux proches et comprendre où se trouve une personne ou une chose.", "vocabulaire", ["village", "ville", "pays", "maison", "marché", "école", "mosquée", "route", "gare", "lieu"], "lieu|toponyme"],
    ["directions", "Demander et comprendre un chemin", "Reconnaître les directions et les indications spatiales simples attestées.", "conversation", ["droite", "gauche", "devant", "derrière", "près", "loin", "ici", "là-bas", "dessus", "dessous"], "direction|position|locatif"],
    ["market", "Le marché et les achats", "Identifier les produits et les quantités ; aucun prix ou dialogue n’est inventé.", "conversation", ["acheter", "vendre", "marché", "prix", "argent", "combien", "quantité", "cher", "coûter"], "commerce|monnaie|quantitatif"],
    ["verbs", "Les verbes fréquents", "Reconnaître les verbes usuels et leur rôle dans une phrase courte.", "grammaire", ["aller", "venir", "faire", "dire", "voir", "savoir", "vouloir", "pouvoir", "manger", "boire", "dormir", "parler"], "verbe"],
    ["sentence-order", "Construire une phrase simple", "Observer l’ordre des constituants à partir de phrases complètes déjà attestées.", "grammaire", [], "phrase|syntaxe"],
    ["present-future", "Parler d’une action en cours ou à venir", "Découvrir progressivement les marqueurs verbaux du temps uniquement avec des exemples vérifiés.", "grammaire", ["présent", "futur", "maintenant", "demain"], "marqueur|temps verbal|aspect"],
    ["negation", "Dire non et exprimer la négation", "Reconnaître les formes négatives dans des exemples validés et comprendre leur portée.", "grammaire", ["négation", "ne pas", "pas", "jamais"], "negation|negatif"],
    ["questions", "Poser des questions simples", "Distinguer questions oui/non et questions ouvertes à partir de modèles attestés.", "grammaire", ["question", "qui", "quoi", "où", "quand", "comment", "pourquoi", "combien"], "interrogatif|question"],
    ["possession", "Exprimer l’appartenance", "Comprendre les relations entre possesseur et nom possédé dans des exemples vérifiés.", "grammaire", ["posséder", "appartenir", "mon", "ton", "son", "notre", "votre", "leur"], "possessif|possession"],
    ["singular-plural", "Singulier et pluriel", "Repérer les marques et alternances du nombre sans appliquer une règle unique à tous les noms.", "grammaire", ["singulier", "pluriel", "plusieurs", "un", "deux"], "pluriel|nombre|numeral"],
    ["reading", "Lire un court texte guidé", "Réutiliser les mots et structures déjà étudiés ; le texte n’est proposé que s’il existe dans le corpus.", "lecture", [], "phrase|texte"],
    ["dialogue", "Tenir un premier dialogue", "Enchaîner les actes de communication à partir de répliques déjà présentes dans le corpus.", "conversation", [], "dialogue|conversation|phrase"],
    ["review", "Révision et bilan du niveau débutant", "Réinvestir les acquis à l’oral et à l’écrit et identifier les points à retravailler.", "évaluation", [], ""]
  ].map(([id, title, objective, skill, terms, categoryPattern], index) => ({
    id, order: index + 1, title, objective, skill, terms, categoryPattern,
    guide: BEGINNER_GUIDES[id] || null
  }));

  function key(value) {
    return String(value || "").normalize("NFC").trim().toLocaleLowerCase("fr")
      .replace(/[’‘]/g, "'").replace(/[-_]+/g, " ").replace(/\s+/g, " ");
  }

  function isCalendarDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
      && date.getUTCMonth() === month - 1
      && date.getUTCDate() === day;
  }

  function hasValidatedLevelAssignment(entry, assignment) {
    return Boolean(entry && entry.id != null && assignment
      && String(assignment.entryId) === String(entry.id)
      && ["avance", "maitrise"].includes(assignment.level)
      && assignment.status === "valide_par_referent"
      && typeof assignment.evidence === "string" && assignment.evidence.trim()
      && isCalendarDate(assignment.reviewedAt));
  }

  function classifyEntry(entry, assignment) {
    const form = String(entry && (entry.soninke || entry.snk) || "").trim();
    const category = String(entry && entry.categorie || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr").replace(/[\s-]+/g, "_");

    // Avancé et Maîtrise nécessitent une décision pédagogique référencée,
    // séparée du statut linguistique et du lexique source.
    if (hasValidatedLevelAssignment(entry, assignment)) return assignment.level;

    const declared = String(entry && (
      entry.niveauAcademie || entry.niveau_academie || entry.niveau || entry.level
    ) || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr").replace(/[\s-]+/g, "_");
    const declaredLevels = {
      debutant: "debutant", elementaire: "elementaire",
      intermediaire: "intermediaire"
    };
    if (declaredLevels[declared]) return declaredLevels[declared];
    // Une ancienne métadonnée "avance/maitrise" n'est pas suffisante seule.
    if (declared === "avance" || declared === "maitrise") return "elementaire";

    if (/pronom|numeral|nombre|interjection|partie_du_corps|membre_|organe|salutation/.test(category)) return "debutant";
    if (/verbe_gerondif|nom_d_action|adverbe|conjonction|postposition|particule|determinant|marqueur|quantitatif|predicatif/.test(category)) return "intermediaire";
    if (/^nom$|^verbe$|^adjectif$|nom_propre|lexeme/.test(category)) {
      // La longueur graphique d'une forme ne mesure pas sa difficulté
      // pédagogique : sans niveau déclaré, ne pas la promouvoir en Débutant.
      return "elementaire";
    }
    return "elementaire";
  }

  function academyEntryStatusEligible(entry) {
    const raw = String(entry && (entry.statut || entry.status) || "").trim();
    // Les lignes du lexique source (identifiées par id) doivent porter une
    // décision linguistique positive. Les statuts candidats ou mixtes restent
    // exclus, même si une autre étiquette du même champ est favorable.
    // Les entrées sans id correspondent notamment aux phrases ajoutées depuis
    // le livret : leur attestation indépendante reste contrôlée par attest().
    if (!raw) return !(entry && entry.id != null && String(entry.id).trim());
    const allowed = new Set([
      "valide_par_referent",
      "valide_par_referent_linguistique",
      "fourni_par_referent",
      "validation_referent_utilisateur"
    ]);
    const statuses = raw.toLocaleLowerCase("fr").split(/[;,|]/)
      .map(value => value.trim()).filter(Boolean);
    return statuses.length > 0 && statuses.every(status => allowed.has(status));
  }

  function buildLessons(entries, attest, levelRegistry) {
    const seen = new Set();
    const eligible = [];
    // Un identifiant ne peut recevoir qu'une seule décision pédagogique.
    // En cas de doublon (même niveau ou niveaux contradictoires), on bloque
    // toute affectation plutôt que de dépendre de l'ordre du fichier.
    const assignmentGroups = new Map();
    for (const assignment of Array.isArray(levelRegistry && levelRegistry.assignments)
      ? levelRegistry.assignments : []) {
      if (!assignment || assignment.entryId == null) continue;
      const id = String(assignment.entryId);
      if (!assignmentGroups.has(id)) assignmentGroups.set(id, []);
      assignmentGroups.get(id).push(assignment);
    }
    const assignments = new Map([...assignmentGroups.entries()]
      .filter(([, group]) => group.length === 1)
      .map(([id, group]) => [id, group[0]]));
    for (const entry of Array.isArray(entries) ? entries : []) {
      const form = String(entry && (entry.soninke || entry.snk) || "").trim();
      const french = String(entry && (entry.francais || entry.fr) || "").trim();
      const itemKey = `${key(form)}::${key(french)}`;
      if (!form || !french || seen.has(itemKey) || !academyEntryStatusEligible(entry)) continue;
      if (typeof attest === "function") {
        const proof = attest(form);
        if (!proof || Number(proof.rank) < 3 || proof.level === "review" || proof.level === "unknown" || proof.level === "excluded") continue;
      }
      seen.add(itemKey);
      eligible.push({
        form, french, category: String(entry.categorie || "vocabulaire"),
        level: classifyEntry(entry, assignments.get(String(entry.id))), source: "corpus"
      });
    }
    const order = Object.fromEntries(LEVELS.map((level, index) => [level, index]));
    eligible.sort((a, b) => order[a.level] - order[b.level]); // ordre source conservé à difficulté égale
    return LEVELS.map(level => ({
      id: level,
      label: LEVEL_LABELS[level],
      items: eligible.filter(item => item.level === level)
    }));
  }

  const CURRICULUM_FORM_SETS = {
    greetings: [],
    courtesy: ["nawari"],
    people: ["hoore", "joota", "joŋe", "lemine ke"],
    "people-description": [],
    family: ["baaba", "koré", "yaké", "gida", "kaawu"],
    home: ["baafe", "ka", "kinŋu", "konpe", "bahaade", "bahe", "bojon"],
    food: ["yige", "mini", "baase", "xati", "bandi", "kuca", "maro ke", "yigandé", "bajungu", "xati ke"],
    market: ["gage", "saxa", "gaaga", "jaati", "jonko"],
    "body-health": ["Giya", "gnougnou", "yesso", "xorré", "fengeñe", "faradinlenme"],
    "days-time": ["koye"],
    places: ["ka", "saxa", "jeeje", "jungo", "kunda"],
    directions: [],
    verbs: ["ri", "faye", "sefe", "yige", "mini", "wori", "safa", "wutu", "goli", "wuru", "dema", "xanu"],
    questions: ["ba", "kan"],
    negation: [],
    possession: [],
    "singular-plural": [],
    reading: [],
    dialogue: []
  };

  function phraseTokens(value) {
    return key(value).match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) || [];
  }

  function containsWholePhrase(text, phrase) {
    const source = phraseTokens(text);
    const target = phraseTokens(phrase);
    if (!target.length || target.length > source.length) return false;
    for (let start = 0; start <= source.length - target.length; start += 1) {
      if (target.every((token, offset) => source[start + offset] === token)) return true;
    }
    return false;
  }

  // Le programme affiché ici est le parcours Débutant : ses fiches ne doivent
  // jamais importer des entrées Élémentaire/Intermédiaire/Avancé/Maîtrise.
  // Les évaluations de chaque niveau utilisent leurs propres listes séparées.
  function getBeginnerCurriculumItems(levels) {
    const beginner = (Array.isArray(levels) ? levels : [])
      .find(level => level && level.id === "debutant");
    return beginner && Array.isArray(beginner.items) ? beginner.items : [];
  }

  function getProgressSummary(levels, completed) {
    // Les anciennes versions ont pu enregistrer des séparateurs différents
    // dans la forme. Normaliser la partie lexicale avec la même règle que le
    // corpus évite de perdre une progression déjà acquise.
    const completedSet = new Set(
      (Array.isArray(completed) ? completed : [])
        .filter(value => typeof value === "string")
        .map(value => {
          const separator = value.indexOf(":");
          if (separator <= 0) return "";
          return `${value.slice(0, separator)}:${key(value.slice(separator + 1))}`;
        })
        .filter(Boolean)
    );
    const validIds = new Set();
    (Array.isArray(levels) ? levels : []).forEach(level => {
      if (!level || !level.id || !Array.isArray(level.items)) return;
      level.items.forEach(item => {
        if (!item || !item.form) return;
        validIds.add(`${level.id}:${key(item.form)}`);
      });
    });
    let done = 0;
    validIds.forEach(id => { if (completedSet.has(id)) done += 1; });
    return { done, total: validIds.size };
  }

  function matchCurriculumItems(lesson, items) {
    if (!lesson || !Array.isArray(items)) return [];
    const curated = CURRICULUM_FORM_SETS[lesson.id];
    if (Array.isArray(curated)) {
      const wanted = new Set(curated.map(key));
      return items.filter(item => wanted.has(key(item && item.form)));
    }
    const terms = (lesson.terms || []).filter(Boolean);
    let categoryPattern = null;
    try { if (lesson.categoryPattern) categoryPattern = new RegExp(lesson.categoryPattern, "i"); } catch {}
    return items.filter(item => {
      const french = item && item.french;
      const category = key(item && item.category);
      return terms.some(term => containsWholePhrase(french, term))
        || Boolean(categoryPattern && categoryPattern.test(category));
    });
  }

  function audioGlossAlternatives(value) {
    return String(value || "").split(/[;,|\/]/)
      .map(part => key(part).replace(/^(?:de la|le|la|les|du|des|un|une|l')\s*/, "").trim())
      .filter(Boolean);
  }

  function audioGlossCompatible(lexicalFrench, audioFrench) {
    if (!String(lexicalFrench || "").trim() || !String(audioFrench || "").trim()) return true;
    const lexical = audioGlossAlternatives(lexicalFrench);
    const audio = new Set(audioGlossAlternatives(audioFrench));
    return lexical.some(part => audio.has(part));
  }

  function gradeAnswer(selected, expected) {
    return key(selected) === key(expected);
  }

  function audioCoverage(form, exactLookup, fullSegmentLookup, partialSegmentLookup) {
    if (typeof exactLookup === "function" && exactLookup(form)) return "exact";
    if (typeof fullSegmentLookup === "function" && fullSegmentLookup(form)) return "segments-complets";
    if (typeof partialSegmentLookup === "function" && partialSegmentLookup(form)) return "segments-partiels";
    return "indisponible";
  }

  function audioInstruction(type, coverage) {
    if (!["listen", "repeat"].includes(type)) return "";
    const source = coverage === "segments-complets"
      ? "les segments audio de référence, dans l’ordre"
      : coverage === "segments-partiels"
        ? "les segments audio disponibles (lecture partielle uniquement)"
        : "l’enregistrement audio de référence";
    return type === "listen"
      ? `Écoutez attentivement ${source}.`
      : `Écoutez ${source}, puis répétez à voix haute.`;
  }

  const ACTIVITIES = ["listen", "repeat", "recognize", "translate", "write", "construct"];

  function availableActivities(item, coverage) {
    if (!item || !String(item.form || "").trim() || !String(item.french || "").trim()) return [];
    const activities = [];
    if (coverage === "exact" || coverage === "segments-complets") {
      activities.push("listen", "repeat");
    }
    activities.push("recognize", "translate", "write");
    // Construire une expression signifie ici reconstruire une forme composée
    // déjà présente dans le corpus, jamais générer une phrase nouvelle.
    if (String(item.form).trim().split(/[\s-]+/).filter(Boolean).length >= 2) {
      activities.push("construct");
    }
    return activities;
  }

  function createActivity(item, type, choices, coverage = "indisponible") {
    if (!ACTIVITIES.includes(type) || !availableActivities(item, coverage).includes(type)) {
      return null;
    }
    const base = { type, form: item.form, translation: item.french };
    if (type === "listen" || type === "repeat") {
      return { ...base, requiresReferenceAudio: true, instruction: type === "listen"
        ? "Écoutez l’enregistrement de référence."
        : "Écoutez l’enregistrement de référence, puis répétez la forme." };
    }
    if (type === "recognize") {
      const optionMap = new Map();
      if (Array.isArray(choices)) {
        for (const value of choices) {
          const option = String(value || "").trim();
          const normalized = key(option);
          if (normalized && !optionMap.has(normalized)) optionMap.set(normalized, option);
        }
      }
      const options = [...optionMap.values()];
      if (options.length < 2 || !options.some(value => gradeAnswer(value, item.french))) return null;
      return { ...base, options, instruction: "Choisissez la traduction correspondant à la forme soninké." };
    }
    if (type === "translate") return { ...base, instruction: "Retrouvez la traduction française de cette forme." };
    if (type === "write") return { ...base, instruction: "Écrivez la forme soninké correspondant à la traduction.", prompt: item.french };
    return { ...base, instruction: "Reconstituez exactement cette expression attestée à partir de sa traduction.", prompt: item.french };
  }

  function buildActivities(item, coverage, choicePool = []) {
    const choices = [...new Set(choicePool.map(value => String(value || "").trim()).filter(Boolean))];
    return availableActivities(item, coverage).map(type => {
      const distractors = type === "recognize"
        ? [item.french, ...choices.filter(value => !gradeAnswer(value, item.french)).slice(0, 3)]
        : [];
      return createActivity(item, type, distractors, coverage);
    }).filter(Boolean);
  }

  function gradeActivity(type, answer, item) {
    if (!item || !ACTIVITIES.includes(type)) return false;
    if (type === "listen" || type === "repeat") return null; // validation orale humaine, aucun score automatique
    return type === "write" || type === "construct"
      ? gradeAnswer(answer, item.form)
      : gradeAnswer(answer, item.french);
  }


  const GRAMMAR_LESSONS = {
    "sentence-order": {
      status: "available",
      title: "Construire une phrase avec un objet",
      explanation: "Les modèles confirmés montrent le sujet, le marqueur de construction, l’objet et la forme verbale. Observe l’ordre des éléments sans déplacer les mots.",
      models: [
        { form: "nke yi maro yigane kootasu", french: "Je mange du riz tous les jours.", note: "Sujet + marqueur yi + objet maro + forme verbale yigane + repère kootasu." },
        { form: "nke do maro ke yigaye ni ya me", french: "Je suis en train de manger le riz.", note: "Sujet + marqueur do + objet maro ke + forme verbale yigaye + terminaison ni ya me." }
      ],
      practice: "Lis les deux modèles et repère le sujet, le marqueur et l’objet. Ne crée pas une nouvelle phrase en remplaçant librement les mots : les accords et les particules doivent rester confirmés."
    },
    "action-time": {
      status: "available",
      title: "Parler d’une action en cours ou à venir",
      explanation: "Le référentiel distingue l’action en cours, le futur lointain et l’action imminente. Les marqueurs ne sont pas interchangeables dans leur sens temporel.",
      models: [
        { form: "nke yi yigene", french: "Je mange.", note: "yi marque ici une action en cours." },
        { form: "a yi terene", french: "Il marche.", note: "Même construction avec le sujet a." },
        { form: "nke rini daga", french: "Je partirai plus tard.", note: "rini marque le futur lointain." },
        { form: "nke fayi rini daga", french: "Je suis sur le point de partir.", note: "fayi rini exprime l’imminence." }
      ],
      practice: "Compare les quatre modèles. Repère yi, rini et fayi rini, puis explique la différence de sens en français. Les formes sont à apprendre telles qu’elles sont affichées."
    },
    negation: {
      status: "available",
      title: "Exprimer la négation",
      explanation: "Le référentiel confirme plusieurs constructions négatives. La négation de l’impératif et celle du futur proche sont présentées séparément.",
      models: [
        { form: "maxa daga", french: "Ne pars pas.", note: "Impératif négatif : maxa précède le verbe." },
        { form: "anke n'ti rini daga", french: "Construction négative du futur proche.", note: "Forme confirmée avec n'ti rini ; la traduction phrase par phrase reste à valider." },
        { form: "anke n'taxa rini daga", french: "Variante négative du futur proche.", note: "Variante confirmée avec n'taxa rini ; ne pas la confondre avec la forme en n'ti." }
      ],
      practice: "Distingue l’interdiction maxa daga des deux constructions négatives du futur. Les deux dernières sont à reconnaître pour le moment ; aucune traduction détaillée n’est imposée."
    },
    questions: {
      status: "pending",
      title: "Poser des questions",
      explanation: "Les formes interrogatives isolées ne suffisent pas à enseigner une question complète. Des modèles soninké-français complets doivent être confirmés avant de publier cette leçon.",
      models: [],
      practice: ""
    },
    possession: {
      status: "pending",
      title: "Exprimer l’appartenance",
      explanation: "Aucune construction complète suffisamment confirmée n’est encore prête pour cette leçon. Elle reste au programme sans exercice de production.",
      models: [],
      practice: ""
    },
    pronouns: {
      status: "pending",
      title: "Employer les pronoms dans une phrase",
      explanation: "Les séries de pronoms et leurs graphies présentent encore des divergences entre les ressources du projet. Les tableaux de base restent consultables, mais les exercices grammaticaux sont suspendus jusqu’à leur réconciliation.",
      models: [],
      practice: ""
    }
  };

  return { LEVELS, LEVEL_LABELS, LEVEL_PATHWAYS, LEVEL_LESSON_PLANS, getLevelLessonPlan, getLevelPathway, levelUnitKey, getLevelUnitProgress, FOUNDATION_MODULES, BEGINNER_CURRICULUM, GRAMMAR_LESSONS, CURRICULUM_FORM_SETS, getBeginnerCurriculumItems, getProgressSummary, matchCurriculumItems, audioGlossCompatible, ACTIVITIES, key, classifyEntry, academyEntryStatusEligible, buildLessons, gradeAnswer, audioCoverage, audioInstruction, availableActivities, createActivity, buildActivities, gradeActivity };
});

/* UI : attachée après le chargement du DOM et du corpus principal. */
(function () {
  if (typeof document === "undefined") return;
  const PROGRESS_KEY = "soninkegpt_academy_progress_v1";
  let lessons = [];
  let activeLevel = "debutant";
  let activePage = 0;
  let activeCurriculumId = "alphabet-vowels";
  let quizItems = [];
  let quizIndex = 0;
  let answered = false;
  let progress = { completed: [], correct: 0, attempts: 0 };

  const $ = (selector) => document.querySelector(selector);
  const esc = (value) => String(value || "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));

  function readProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
      progress = {
        completed: Array.isArray(saved.completed) ? saved.completed : [],
        correct: Number(saved.correct) || 0,
        attempts: Number(saved.attempts) || 0,
        unitsCompleted: Array.isArray(saved.unitsCompleted) ? saved.unitsCompleted : []
      };
    } catch { progress = { completed: [], correct: 0, attempts: 0, unitsCompleted: [] }; }
  }

  function saveProgress() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch {}
    updateProgress();
  }

  function updateProgress() {
    const { done, total } = globalThis.SoninkeAcademyCore.getProgressSummary(lessons, progress.completed);
    const label = $("#academy-progress-label");
    const bar = $("#academy-progress-bar");
    if (label) label.textContent = total ? `${done} / ${total} formes apprises` : "Corpus en cours de chargement";
    if (bar) bar.style.width = total ? `${Math.min(100, done / total * 100)}%` : "0%";
  }

  function getCurrentItems() {
    const lesson = lessons.find(item => item.id === activeLevel);
    return lesson ? lesson.items : [];
  }

  function audioState(form, french) {
    const info = typeof findAudioInfo === "function" ? findAudioInfo(form) : null;
    if (info && info.francais && french
      && !globalThis.SoninkeAcademyCore.audioGlossCompatible(french, info.francais)) return "a-verifier";
    const exact = Boolean(info);
    const full = !info && typeof buildSoninkePhraseSegments === "function" && buildSoninkePhraseSegments(form).length > 0;
    const partial = !info && typeof extractAvailableAudioSegments === "function" && extractAvailableAudioSegments(form).length > 0;
    return globalThis.SoninkeAcademyCore.audioCoverage(form, () => exact, () => full, () => partial);
  }

  function renderGrammarLesson(lessonId) {
    const grammar = globalThis.SoninkeAcademyCore.GRAMMAR_LESSONS[lessonId];
    if (!grammar) return "";
    if (grammar.status !== "available" || !grammar.models.length) {
      return `<section class="academy-lesson-guide academy-grammar-content" aria-label="Leçon de grammaire à compléter">
        <h5>${esc(grammar.title)}</h5><p>${esc(grammar.explanation)}</p>
        <p class="setting-info">Leçon en préparation : aucun exercice de production n’est proposé avant validation d’exemples complets.</p>
      </section>`;
    }
    const rows = grammar.models.map(model => `<tr><th lang="snk">${esc(model.form)}</th><td>${esc(model.french)}</td><td>${esc(model.note)}</td></tr>`).join("");
    return `<section class="academy-lesson-guide academy-grammar-content" aria-label="Contenu grammatical">
      <h5>${esc(grammar.title)}</h5><p>${esc(grammar.explanation)}</p>
      <h5>Modèles confirmés</h5><div class="academy-grammar-table-wrap"><table><thead><tr><th>Soninké</th><th>Français</th><th>À observer</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h5>Travail guidé</h5><p>${esc(grammar.practice)}</p>
    </section>`;
  }

  function renderCurriculumDetail() {
    const core = globalThis.SoninkeAcademyCore;
    const lesson = core.BEGINNER_CURRICULUM.find(item => item.id === activeCurriculumId);
    if (!lesson) return "";
    const beginnerItems = globalThis.SoninkeAcademyCore.getBeginnerCurriculumItems(lessons);
    const sourceItems = beginnerItems;
    const matched = core.matchCurriculumItems(lesson, sourceItems);
    const moduleId = lesson.id === "numbers" ? "numbers"
      : lesson.id === "identity" ? "names"
        : lesson.id === "pronouns" ? "pronouns"
          : lesson.id.startsWith("alphabet-") || lesson.id === "syllables" || lesson.id === "length-tone" ? "alphabet" : null;
    const module = moduleId && core.FOUNDATION_MODULES.find(item => item.id === moduleId);
    const moduleHint = module ? `<p class="setting-info">Cette leçon s’appuie sur la fiche « ${esc(module.title)} » présentée plus haut. Étudiez-la, puis entraînez-vous avec les formes du corpus lorsqu’elles sont disponibles.</p>` : "";
    const rows = matched.map(item => {
      const id = `debutant:${core.key(item.form)}`;
      const done = progress.completed.includes(id);
      const coverage = audioState(item.form, item.french);
      const audio = ["exact", "segments-complets", "segments-partiels"].includes(coverage)
        ? `<button type="button" class="btn-secondary" data-academy-audio="${esc(item.form)}">Écouter</button>`
        : `<span class="setting-info">${coverage === "a-verifier" ? "Audio à vérifier" : "Audio non disponible"}</span>`;
      return `<li><strong lang="snk">${esc(item.form)}</strong><span> — ${esc(item.french)}</span><div class="academy-lesson-actions">${audio}<button type="button" data-academy-done="${esc(id)}" aria-pressed="${done}">${done ? "Acquis ✓" : "Marquer appris"}</button></div></li>`;
    }).join("");
    const corpus = matched.length
      ? `<h5 data-academy-corpus-list>Formes du corpus associées à cette leçon (${matched.length})</h5><ul>${rows}</ul>`
      : '<p class="setting-info">Aucune forme du niveau débutant ne correspond actuellement à ce thème. La leçon reste au programme, mais aucun exemple soninké ne sera inventé. Elle sera enrichie lorsque des formes validées seront disponibles.</p>';
    const practice = matched.length ? `
      <section class="academy-guided-practice" aria-label="Entraînement guidé">
        <h5>Atelier pratique</h5>
        <ol>
          <li><strong>Observer :</strong> lisez chaque forme et sa traduction. Repérez les ressemblances et les différences.</li>
          <li><strong>Écouter :</strong> utilisez le bouton d’écoute uniquement lorsqu’un enregistrement de référence est disponible.</li>
          <li><strong>Répéter et écrire :</strong> prononcez les formes disponibles, puis recopiez-les en respectant leur orthographe.</li>
          <li><strong>Mémoriser :</strong> masquez la traduction, retrouvez le sens, puis vérifiez votre réponse.</li>
        </ol>
        <p><strong>Mini-défi :</strong> choisissez trois formes de cette leçon, retrouvez leur traduction sans regarder, puis marquez comme acquises uniquement celles que vous maîtrisez.</p>
      </section>` : `
      <section class="academy-guided-practice" aria-label="Préparation de la leçon">
        <h5>Préparation de la leçon</h5>
        <ol>
          <li>Lisez l’objectif et identifiez les situations dans lesquelles cette compétence sera utile.</li>
          <li>Révisez les leçons précédentes qui peuvent vous aider.</li>
          <li>Revenez à cette leçon lorsque des formes validées et des exemples adaptés seront disponibles.</li>
        </ol>
        <p class="setting-info">Aucun exercice de traduction ou de conversation n’est généré tant que les exemples nécessaires ne sont pas disponibles.</p>
      </section>`;
    const guide = lesson.guide ? `
      <section class="academy-lesson-guide" aria-label="Déroulement de la leçon">
        <h5>Objectif de travail</h5><p>${esc(lesson.guide[0])}</p>
        <h5>Étapes de la leçon</h5><ol>${lesson.guide[1].split("; ").map(step => `<li>${esc(step)}</li>`).join("")}</ol>
        <h5>À la fin de cette leçon</h5><p>${esc(lesson.guide[2])}</p>
      </section>` : "";
    const grammar = renderGrammarLesson(lesson.id);
    return `<article data-academy-curriculum-id="${esc(lesson.id)}"><h4>${lesson.order}. ${esc(lesson.title)}</h4><p>${esc(lesson.objective)}</p>${guide}${grammar}${moduleHint}${corpus}${practice}<p class="setting-info">Bilan : marquez une forme comme acquise seulement si vous pouvez reconnaître son sens et la restituer correctement. La répétition orale reste une autoévaluation.</p></article>`;
  }

  // The Académie programme is editorial content written in French. In English
  // mode it is declared as such (lang="fr") and announced, instead of being
  // silently presented as English UI. No pedagogical text is machine-invented.
  function academyUsesEnglish() {
    return Boolean(globalThis.SoninkeI18n && globalThis.SoninkeI18n.getLanguage
      && globalThis.SoninkeI18n.getLanguage() === "en");
  }

  function academyNotice() {
    return academyUsesEnglish()
      ? '<p class="setting-info" data-academy-language-notice lang="en">The Académie lessons are written in French. Soninké forms are reproduced exactly as attested in the validated corpus; no lesson text is machine-translated.</p>'
      : "";
  }

  function academyContent(html) {
    return academyUsesEnglish() ? `${academyNotice()}<div lang="fr">${html}</div>` : html;
  }

  function renderFoundationModules() {
    const modules = globalThis.SoninkeAcademyCore.FOUNDATION_MODULES;
    const alphabet = modules.find(module => module.id === "alphabet");
    const names = modules.find(module => module.id === "names");
    const pronouns = modules.find(module => module.id === "pronouns");
    const numbers = modules.find(module => module.id === "numbers");
    const rows = values => values.map(item => `<tr><th lang="snk">${esc(item.form)}</th><td>${esc(item.french)}</td></tr>`).join("");
    return `<section class="academy-foundations" aria-labelledby="academy-foundations-title">
      <h3 id="academy-foundations-title">Les bases essentielles</h3>
      <p class="setting-info">Un parcours guidé pour apprendre à lire, se présenter et compter.</p>
      <details class="academy-lesson" open>
        <summary><strong>${esc(alphabet.title)}</strong></summary>
        <p>Voyelles</p><p lang="snk">${alphabet.vowels.map(esc).join(" · ")}</p>
        <p>Consonnes</p><p lang="snk">${alphabet.consonants.map(esc).join(" · ")}</p>
        <p><strong>Repères de prononciation</strong></p>
        <table><thead><tr><th>Lettre</th><th>Prononciation</th><th>Exemple</th><th>Sens</th></tr></thead><tbody>${alphabet.sounds.map(([letter, sound, example, meaning]) => `<tr><th lang="snk">${esc(letter)}</th><td>${esc(sound)}</td><td lang="snk">${esc(example)}</td><td>${esc(meaning)}</td></tr>`).join("")}</tbody></table>
        <p class="setting-info">${esc(alphabet.note)}</p>
      </details>
      <details class="academy-lesson">
        <summary><strong>${esc(names.title)}</strong></summary>
        <table><tbody>${names.vocabulary.map(item => `<tr><th lang="snk">${esc(item.form)}</th><td>${esc(item.french)}</td></tr>`).join("")}${names.examples.map(item => `<tr><th lang="snk">${esc(item.form)}</th><td>${esc(item.french)}</td></tr>`).join("")}</tbody></table>
        <p class="setting-info">${esc(names.note)}</p>
      </details>
      <details class="academy-lesson">
        <summary><strong>${esc(pronouns.title)}</strong></summary>
        <p><strong>Série brève — sujets</strong></p><table><tbody>${rows(pronouns.shortSeries)}</tbody></table>
        <p><strong>Série longue — sujet ou emphase selon le contexte</strong></p><table><tbody>${rows(pronouns.longSeries)}</tbody></table>
        <p class="setting-info">${esc(pronouns.note)}</p>
      </details>
      <details class="academy-lesson">
        <summary><strong>${esc(numbers.title)}</strong></summary>
        <table><thead><tr><th>Nombre</th><th>Forme de référence</th><th>Variantes relevées</th><th>Français</th><th>État</th></tr></thead><tbody>${numbers.numbers.map(item => `<tr><th>${esc(item.value)}</th><td lang="snk">${item.forms.map(esc).join(" / ")}</td><td lang="snk">${(item.variants || []).map(esc).join(" / ") || "—"}</td><td>${esc(item.french)}</td><td>${esc(item.status || "forme présentée")}</td></tr>`).join("")}</tbody></table>
        <h5>Règles de composition</h5>
        ${numbers.compositionRules.map(rule => `<article class="academy-number-rule"><strong>${esc(rule.title)}</strong><p>${esc(rule.explanation)}</p><ul>${rule.examples.map(example => `<li lang="snk">${esc(example)}</li>`).join("")}</ul></article>`).join("")}
        <h5>Progression des apprentissages</h5><ol>${numbers.learningSequence.map(step => `<li>${esc(step)}</li>`).join("")}</ol>
        <p class="setting-info">${esc(numbers.note)}</p>
        <p class="setting-info">${esc(numbers.countingNote)}</p>
        <p class="setting-info">${esc(numbers.arithmeticNote)}</p>
      </details>
      <section class="academy-curriculum" aria-labelledby="academy-curriculum-title">
        <h4 id="academy-curriculum-title">Parcours débutant — 29 leçons</h4>
        <p class="setting-info">Ouvrez une leçon pour consulter les formes réellement disponibles dans le corpus. Les contenus manquants restent signalés comme tels.</p>
        <ol class="academy-beginner-curriculum">${globalThis.SoninkeAcademyCore.BEGINNER_CURRICULUM.map(lesson => {
          const beginnerItems = globalThis.SoninkeAcademyCore.getBeginnerCurriculumItems(lessons);
          const sourceItems = beginnerItems;
          const count = globalThis.SoninkeAcademyCore.matchCurriculumItems(lesson, sourceItems).length;
          return `<li><button type="button" class="btn-secondary academy-curriculum-choice" data-curriculum-lesson="${esc(lesson.id)}" data-curriculum-forms="${count}" aria-pressed="${lesson.id === activeCurriculumId}"><span>${lesson.order}. ${esc(lesson.title)}</span><small>${count ? `${count} formes disponibles` : "Contenu à compléter"}</small></button><p>${esc(lesson.objective)}</p></li>`;
        }).join("")}</ol>
        <div class="academy-curriculum-detail" aria-live="polite">${renderCurriculumDetail()}</div>
      </section>
    </section>`;
  }

  function renderLevelLessonPlan(level) {
    const core = globalThis.SoninkeAcademyCore;
    const units = core.getLevelLessonPlan(level);
    if (!units.length) return "";
    const unitProgress = core.getLevelUnitProgress(level, progress.unitsCompleted);
    const cards = units.map((unit, index) => {
      const [title, objective, sequence, activity, gate] = unit;
      const key = core.levelUnitKey(level, index);
      const done = progress.unitsCompleted.includes(key);
      return `<article class="academy-level-unit${done ? " is-complete" : ""}"><h4>${index + 1}. ${esc(title)}</h4><p><strong>Objectif :</strong> ${esc(objective)}</p><p><strong>Contenu :</strong> ${esc(sequence)}</p><p><strong>Activité :</strong> ${esc(activity)}</p><p class="setting-info"><strong>Condition de validation :</strong> ${esc(gate)}</p><button type="button" class="btn-secondary academy-unit-toggle" data-academy-unit="${esc(key)}" aria-pressed="${done}">${done ? "Unité étudiée ✓" : "Marquer comme étudiée"}</button></article>`;
    }).join("");
    return `<section class="academy-level-plan" aria-label="Leçons détaillées du niveau ${esc(core.LEVEL_LABELS[level])}"><h3>Programme détaillé — ${esc(core.LEVEL_LABELS[level])}</h3><p class="setting-info">Progression personnelle : ${unitProgress.completed} / ${unitProgress.total} unités étudiées (${unitProgress.percent} %). Ce suivi ne vaut pas validation linguistique ni examen réussi.</p><p class="setting-info">Chaque unité progresse à partir du lexique, des exemples et des audios validés. Les contenus non confirmés restent en attente et ne sont pas transformés en exercices de production.</p><div class="academy-level-plan-list">${cards}</div></section>`;
  }

  function renderLevelPathway(pathway, availableCount) {
    if (!pathway) return "";
    const list = values => values.map(value => `<li>${esc(value)}</li>`).join("");
    return `<section class="academy-level-pathway" aria-label="Plan pédagogique du niveau ${esc(globalThis.SoninkeAcademyCore.LEVEL_LABELS[pathway.id])}">
      <h3>Plan pédagogique — ${esc(globalThis.SoninkeAcademyCore.LEVEL_LABELS[pathway.id])}</h3>
      <p>${esc(pathway.purpose)}</p>
      <p class="setting-info">${availableCount} forme(s) du corpus validé actuellement disponible(s) dans cette catégorie. Ce nombre ne signifie pas que toutes les leçons du niveau sont prêtes.</p>
      <h4>Parcours prévu</h4><ol>${list(pathway.units)}</ol>
      <h4>Compétences visées</h4><ul>${list(pathway.skills)}</ul>
      <p class="setting-info"><strong>Prérequis :</strong> ${esc(pathway.entry)}</p>
      <p class="setting-info"><strong>Validation du niveau :</strong> ${esc(pathway.completion)}</p>
      <p class="setting-info">Les séquences linguistiques détaillées seront ouvertes progressivement, uniquement lorsque les formes, exemples et audios nécessaires auront été validés. Le passage au niveau suivant ne sera pas automatique.</p>
    </section>`;
  }

  function renderLessons() {
    const host = $("#academy-lessons");
    if (!host) return;
    const items = getCurrentItems();
    const pathway = globalThis.SoninkeAcademyCore.getLevelPathway(activeLevel);
    const pathwayHtml = renderLevelPathway(pathway, items.length) + (activeLevel !== "debutant" ? renderLevelLessonPlan(activeLevel) : "");
    const pageSize = 12;
    const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
    activePage = Math.min(activePage, pageCount - 1);
    const foundations = activeLevel === "debutant" && activePage === 0 ? renderFoundationModules() : "";
    if (!items.length) {
      host.innerHTML = academyContent(foundations + pathwayHtml + '<p class="setting-info">Aucune forme suffisamment attestée dans cette catégorie pour le moment. Le corpus ne sera pas complété par des mots inventés.</p>');
      updateProgress();
      return;
    }
    host.innerHTML = academyContent(foundations + pathwayHtml + items.slice(activePage * pageSize, (activePage + 1) * pageSize).map((item, index) => {
      index += activePage * pageSize;
      const id = `${activeLevel}:${globalThis.SoninkeAcademyCore.key(item.form)}`;
      const done = progress.completed.includes(id);
      const coverage = audioState(item.form, item.french);
      const audioLabel = coverage === "exact" ? "Écouter" :
        coverage === "segments-complets" ? "Écouter les segments" :
        coverage === "segments-partiels" ? "Segments partiels" :
        coverage === "a-verifier" ? "Audio à vérifier" : "Audio à venir";
      const available = ["exact", "segments-complets", "segments-partiels"].includes(coverage);
      const audioStatus = available ? audioLabel : coverage === "a-verifier" ? "Audio à vérifier" : "Sans enregistrement";
      return `<article class="academy-lesson${done ? " done" : ""}">
        <div><h4>${index + 1}. <span lang="snk">${esc(item.form)}</span></h4>
        <p>${esc(item.french)} · ${esc(item.category)} · ${audioStatus}</p></div>
        <div class="academy-lesson-actions">
          <button type="button" class="academy-listen" data-academy-audio="${esc(item.form)}" ${available ? "" : "disabled"}>${available ? "Écouter" : coverage === "a-verifier" ? "Audio à vérifier" : "Audio à venir"}</button>
          <button type="button" data-academy-done="${esc(id)}" aria-pressed="${done}">${done ? "Acquis ✓" : "Marquer appris"}</button>
        </div>
      </article>`;
    }).join(""));
    const pageLabel = $("#academy-page-label");
    const prev = $("#academy-prev");
    const next = $("#academy-next");
    if (pageLabel) pageLabel.textContent = `Leçon ${activePage + 1} / ${pageCount}`;
    if (prev) prev.disabled = activePage === 0;
    if (next) next.disabled = activePage >= pageCount - 1;
    updateProgress();
  }

  function openAcademy() {
    const modal = $("#academy-modal");
    if (!modal) return;
    try {
      if (typeof closeAllModals === "function") closeAllModals();
      else document.querySelectorAll(".modal-overlay.visible").forEach(node => node.classList.remove("visible"));
    } catch {
      document.querySelectorAll(".modal-overlay.visible").forEach(node => node.classList.remove("visible"));
    }
    if (typeof closeSidebar === "function") closeSidebar();
    modal.classList.add("visible");
    modal.setAttribute("aria-hidden", "false");
    const academyButton = $("#academy-btn");
    academyButton?.setAttribute("aria-expanded", "true");
    academyButton?.classList.add("active");
    if (typeof syncNavActiveState === "function") syncNavActiveState();
    renderLessons();
    $("#academy-close")?.focus();
  }

  function buildQuiz() {
    const source = getCurrentItems().filter(item => item.french && item.form);
    if (source.length < 1) {
      $("#academy-quiz")?.setAttribute("hidden", "");
      return;
    }
    quizItems = source.slice(0, Math.min(10, source.length));
    const questions = [];
    const canRecognize = new Set(source.map(item => globalThis.SoninkeAcademyCore.key(item.french))).size > 1;
    for (const item of quizItems) {
      if (canRecognize) questions.push({ item, type: "recognize" });
      questions.push({ item, type: "translate" }, { item, type: "write" });
      if (String(item.form).trim().split(/[\s-]+/).filter(Boolean).length >= 2) {
        questions.push({ item, type: "construct" });
      }
      const coverage = audioState(item.form, item.french);
      if (coverage === "exact" || coverage === "segments-complets") {
        questions.push({ item, type: "listen" }, { item, type: "repeat" });
      }
    }
    quizItems = questions;
    quizIndex = 0;
    answered = false;
    $("#academy-quiz")?.removeAttribute("hidden");
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const question = quizItems[quizIndex];
    if (!question) return;
    const { item, type } = question;
    answered = false;
    $("#academy-quiz-step").textContent = `${quizIndex + 1} / ${quizItems.length}`;
    const labels = {
      recognize: `Que signifie « ${item.form} » ?`,
      translate: `Traduisez en français : « ${item.form} »`,
      write: `Écrivez en soninké : « ${item.french} »`,
      construct: `Reconstituez l’expression attestée : « ${item.french} »`
    };
    $("#academy-quiz-question").textContent = labels[type];
    $("#academy-quiz-feedback").textContent = "";
    $("#academy-quiz-next").disabled = true;
    const host = $("#academy-quiz-options");
    if (type === "listen" || type === "repeat") {
      const coverage = audioState(item.form, item.french);
      const segmented = coverage === "segments-complets";
      const instruction = globalThis.SoninkeAcademyCore.audioInstruction(type, coverage);
      $("#academy-quiz-question").textContent = instruction;
      host.innerHTML = `<button type="button" class="btn-secondary" data-academy-audio="${esc(item.form)}">${segmented ? "Écouter les segments" : "Écouter l’enregistrement"}</button><button type="button" class="btn-secondary" data-academy-selfcomplete>J’ai ${type === "listen" ? "écouté" : "répété"}</button>`;
      return;
    }
    if (type === "recognize") {
      const pool = quizItems.filter(candidate => candidate.item !== item && candidate.type === "recognize" && candidate.item.french !== item.french)
        .map(candidate => candidate.item.french);
      const activity = globalThis.SoninkeAcademyCore.createActivity(item, type, [item.french, ...pool], audioState(item.form, item.french));
      if (!activity || activity.options.length < 2) {
        // Ne jamais transformer silencieusement un QCM en question à choix unique.
        host.innerHTML = '<p class="setting-info">QCM indisponible : le corpus ne fournit pas deux traductions distinctes pour cette question.</p>';
        answered = true;
        $("#academy-quiz-next").disabled = false;
        return;
      }
      const options = activity.options.sort((a, b) => a.localeCompare(b, "fr"));
      host.innerHTML = options.map(option =>
        `<button type="button" data-academy-answer="${esc(option)}">${esc(option)}</button>`
      ).join("");
      return;
    }
    if (type === "translate") {
      host.innerHTML = `<input type="text" data-academy-response autocomplete="off" aria-label="Traduction française" placeholder="Votre traduction"><button type="button" data-academy-submit>Vérifier</button>`;
      return;
    }
    const label = type === "construct" ? "Expression soninké reconstituée" : "Réponse en soninké";
    host.innerHTML = `<input type="text" data-academy-response autocomplete="off" lang="snk" aria-label="${label}" placeholder="${label}"><button type="button" data-academy-submit>Vérifier</button>`;
  }

  function answerQuiz(option) {
    if (answered) return;
    const question = quizItems[quizIndex];
    if (!question) return;
    const { item, type } = question;
    answered = true;
    const correct = globalThis.SoninkeAcademyCore.gradeActivity(type, option, item);
    progress.attempts += 1;
    if (correct) progress.correct += 1;
    const host = $("#academy-quiz-options");
    host.querySelectorAll("button, input").forEach(control => { control.disabled = true; });
    $("#academy-quiz-feedback").textContent = correct
      ? "Bonne réponse. Continue ainsi !"
      : `Pas encore. La réponse du corpus est : ${type === "translate" ? item.french : item.form}`;
    $("#academy-quiz-next").disabled = false;
    saveProgress();
  }

  function init() {
    const button = $("#academy-btn");
    if (!button || !globalThis.SoninkeAcademyCore) return;
    readProgress();
    // Liaison directe au bouton : l'ouverture ne dépend pas d'une délégation
    // globale ni du type exact de cible (bouton, SVG ou libellé) du clic.
    button.addEventListener("click", event => {
      event.preventDefault();
      openAcademy();
    });
    const modal = $("#academy-modal");
    const closeAcademy = () => {
      modal?.classList.remove("visible");
      modal?.setAttribute("aria-hidden", "true");
      button.setAttribute("aria-expanded", "false");
      button.classList.remove("active");
      if (typeof syncNavActiveState === "function") syncNavActiveState();
      button.focus();
    };
    $("#academy-close")?.addEventListener("click", closeAcademy);
    modal?.addEventListener("click", event => {
      if (event.target === modal) closeAcademy();
    });
    modal?.addEventListener("keydown", event => {
      if (event.key !== "Tab" || !modal.classList.contains("visible")) return;
      const focusable = Array.from(modal.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter(element => !element.closest("[hidden]") && element.getAttribute("aria-hidden") !== "true");
      const dialog = modal.querySelector('[role="dialog"]');
      if (focusable.length === 0) {
        event.preventDefault();
        dialog?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!modal.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    document.querySelectorAll("[data-academy-level]").forEach(levelButton => {
      levelButton.addEventListener("click", () => {
        activeLevel = levelButton.dataset.academyLevel;
        activePage = 0;
        document.querySelectorAll("[data-academy-level]").forEach(node => node.classList.toggle("active", node === levelButton));
        renderLessons();
        buildQuiz();
      });
    });
    $("#academy-lessons")?.addEventListener("click", event => {
      const unitToggle = event.target.closest("[data-academy-unit]");
      if (unitToggle) {
        const key = unitToggle.dataset.academyUnit;
        progress.unitsCompleted = progress.unitsCompleted.includes(key)
          ? progress.unitsCompleted.filter(value => value !== key)
          : [...progress.unitsCompleted, key];
        saveProgress();
        renderLessons();
        return;
      }
      const curriculumChoice = event.target.closest("[data-curriculum-lesson]");
      if (curriculumChoice) {
        activeCurriculumId = curriculumChoice.dataset.curriculumLesson;
        renderLessons();
        return;
      }
      const audio = event.target.closest("[data-academy-audio]");
      if (audio && !audio.disabled && typeof playWordAudio === "function") {
        playWordAudio(audio.dataset.academyAudio, audio);
        return;
      }
      const done = event.target.closest("[data-academy-done]");
      if (done) {
        const id = done.dataset.academyDone;
        progress.completed = progress.completed.includes(id)
          ? progress.completed.filter(value => value !== id) : [...progress.completed, id];
        saveProgress();
        renderLessons();
      }
    });
    $("#academy-prev")?.addEventListener("click", () => { activePage = Math.max(0, activePage - 1); renderLessons(); });
    $("#academy-next")?.addEventListener("click", () => { activePage += 1; renderLessons(); });
    // Re-render on a live language switch so the English notice and the
    // lang="fr" declaration follow the interface immediately.
    if (globalThis.SoninkeI18n && typeof globalThis.SoninkeI18n.subscribe === "function") {
      globalThis.SoninkeI18n.subscribe(() => {
        if (modal && modal.classList.contains("visible")) renderLessons();
      });
    }
    $("#academy-quiz-options")?.addEventListener("click", event => {
      const audio = event.target.closest("[data-academy-audio]");
      if (audio && typeof playWordAudio === "function") {
        playWordAudio(audio.dataset.academyAudio, audio);
        return;
      }
      const selfComplete = event.target.closest("[data-academy-selfcomplete]");
      if (selfComplete) {
        const question = quizItems[quizIndex];
        if (!question || !["listen", "repeat"].includes(question.type)) return;
        answered = true;
        selfComplete.disabled = true;
        $("#academy-quiz-feedback").textContent = question.type === "listen"
          ? "Écoute effectuée. Passez à la suite."
          : "Répétition déclarée par l’apprenant. Aucune note automatique n’est attribuée.";
        $("#academy-quiz-next").disabled = false;
        return;
      }
      const option = event.target.closest("[data-academy-answer]");
      if (option) { answerQuiz(option.dataset.academyAnswer); return; }
      const submit = event.target.closest("[data-academy-submit]");
      if (submit) {
        const response = $("#academy-quiz-options").querySelector("[data-academy-response]");
        if (response) answerQuiz(response.value);
      }
    });
    $("#academy-quiz-options")?.addEventListener("keydown", event => {
      if (event.key === "Enter" && event.target.matches("[data-academy-response]")) {
        event.preventDefault();
        answerQuiz(event.target.value);
      }
    });
    $("#academy-quiz-next")?.addEventListener("click", () => {
      if (!answered) return;
      quizIndex = (quizIndex + 1) % quizItems.length;
      renderQuizQuestion();
    });

    Promise.resolve(typeof state !== "undefined" ? state.dataReady : null).catch(() => {}).then(() => {
      if (typeof state === "undefined" || !Array.isArray(state.entries)) return;
      const phraseEntries = typeof PHRASEBOOK !== "undefined" ? PHRASEBOOK.map(phrase => ({
        soninke: phrase.snk, francais: phrase.fr, categorie: "expression"
      })) : [];
      const entries = state.entries.concat(phraseEntries);
      lessons = globalThis.SoninkeAcademyCore.buildLessons(entries, form =>
        typeof attestationOf === "function" ? attestationOf(form) : null,
        globalThis.SoninkeAcademyLevelRegistry
      );
      globalThis.SoninkeAcademyLessons = lessons;
      renderLessons();
      buildQuiz();
      updateProgress();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
