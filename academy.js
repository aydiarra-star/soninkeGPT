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
      title: "4. Compter : formes validées",
      numbers: [
        { value: "1", forms: ["baane"], french: "un" },
        { value: "2", forms: ["Filli", "Fillo"], french: "deux" },
        { value: "3", forms: ["Sikki", "Sikko"], french: "trois" },
        { value: "4", forms: ["Naxati", "Naxato"], french: "quatre" },
        { value: "5", forms: ["Karagi", "Karago"], french: "cinq" },
        { value: "10", forms: ["tanmi", "tanmu"], french: "dix" },
        { value: "20", forms: ["tanpille", "tanfille"], french: "vingt" },
        { value: "40", forms: ["tannaxate"], french: "quarante" },
        { value: "60", forms: ["tandume"], french: "soixante" },
        { value: "100", forms: ["kame", "keme"], french: "cent" },
        { value: "200", forms: ["kamo filli"], french: "deux cents" },
        { value: "1 000", forms: ["wujune"], french: "mille" }
      ],
      note: "Les formes peuvent varier selon les parlers. Apprends les variantes affichées sans les mélanger. Les nombres non confirmés dans le référentiel du projet restent en attente de validation avant leur enseignement."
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
    "Nommer les membres de la famille.",
    "Regrouper les termes de parenté ; distinguer les relations ; réviser les formes attestées sans déduire une traduction manquante.",
    "L’apprenant reconnaît les termes familiaux réellement disponibles."
  ],
  "people-description": [
    "Comprendre les mots qui décrivent une personne.",
    "Repérer les adjectifs disponibles ; associer chaque forme à son sens ; observer les éventuelles oppositions seulement lorsqu’elles sont attestées.",
    "L’apprenant reconnaît les adjectifs présents et leur traduction."
  ],
  "home": [
    "Nommer les lieux et objets familiers.",
    "Regrouper les mots de la maison ; distinguer lieu, pièce et objet ; réviser les formes attestées avec leur traduction.",
    "L’apprenant identifie les mots domestiques proposés."
  ],
  "food": [
    "Reconnaître les aliments et les actions liées aux repas.",
    "Séparer aliments, boissons et verbes ; écouter les formes disponibles ; apprendre chaque mot avec sa traduction attestée.",
    "L’apprenant classe les mots de repas et reconnaît leur sens."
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
    "Reconnaître le vocabulaire des achats.",
    "Identifier produits, quantités, prix et verbes lorsqu’ils sont disponibles ; distinguer les mots isolés d’un dialogue complet ; ne pas inventer de prix.",
    "L’apprenant comprend le vocabulaire d’achat effectivement enseigné."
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
    ["greetings", "Saluer et prendre des nouvelles", "Reconnaître les salutations et étudier les réponses disponibles dans le corpus.", "conversation", ["bonjour", "salut", "bonsoir", "bienvenue", "salutation"], "salutation|interjection"],
    ["courtesy", "Politesse et vie sociale", "Étudier les remerciements, les excuses, l’accord et le refus lorsqu’ils sont attestés.", "conversation", ["merci", "pardon", "excuse", "s'il vous plaît", "s'il te plaît", "oui", "non"], "interjection"],
    ["pronouns", "Les pronoms personnels", "Distinguer les formes brèves et les formes longues/emphatiques selon leur emploi.", "grammaire", [], "pronom|pronoun"],
    ["people", "Présenter une autre personne", "Nommer une personne et comprendre les entrées lexicales relatives aux personnes.", "conversation", ["personne", "homme", "femme", "garçon", "fille", "ami", "amie", "enfant"], "nom propre"],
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

  // Feuille de route pédagogique des niveaux supérieurs.
  // Les objectifs décrivent les compétences visées ; les exemples et exercices
  // ne sont affichés que lorsqu'ils sont soutenus par le corpus validé.
  const LEVEL_CURRICULA = {
    elementaire: [
      ["daily-life", "Vie quotidienne et habitudes", "Élargir le vocabulaire des activités courantes et repérer leur emploi dans des exemples complets.", ["quotidien", "habitude", "activité", "routine"], "verbe|adverbe|nom"],
      ["family-relations", "Famille et relations sociales", "Préciser les liens familiaux et sociaux à partir des distinctions réellement documentées.", ["parenté", "cousin", "relation", "famille"], "membre_famille|parent"],
      ["descriptions", "Décrire les personnes et les choses", "Associer les mots descriptifs à leurs noms et observer les accords ou alternances uniquement s'ils sont attestés.", ["description", "couleur", "taille", "qualité", "adjectif"], "adjectif"],
      ["time-routine", "Temps, fréquence et organisation", "Comprendre les repères temporels et les expressions de fréquence disponibles.", ["fréquence", "moment", "calendrier", "heure", "temps"], "temps|adverbe"],
      ["travel-places", "Déplacements et environnement", "Enrichir les repères de lieu et de déplacement sans fabriquer de dialogue directionnel.", ["déplacement", "voyage", "chemin", "transport", "lieu"], "locatif|direction|toponyme"],
      ["commerce-services", "Achats et services", "Reconnaître le vocabulaire commercial et les échanges attestés dans les données.", ["commerce", "achat", "vente", "service", "monnaie"], "commerce|quantitatif|monnaie"],
      ["question-answer", "Questions et réponses développées", "Étudier les questions et réponses complètes lorsqu'un modèle validé est disponible.", ["question", "réponse", "interrogatif"], "interrogatif|question"],
      ["reading-elementary", "Lecture de textes courts", "Comprendre un texte court à partir du lexique déjà étudié et des phrases effectivement présentes.", ["lecture", "texte court", "récit"], "texte|phrase|dialogue"]
    ],
    intermediaire: [
      ["verb-system", "Verbes et constructions verbales", "Comparer les emplois verbaux attestés et distinguer les formes sans extrapoler un paradigme.", ["verbe", "action", "aspect", "temps verbal"], "verbe|marqueur|aspect|predicatif"],
      ["sentence-structure", "Structure de la phrase", "Analyser plusieurs phrases complètes pour repérer les constituants et leurs relations.", ["syntaxe", "sujet", "complément", "ordre des mots"], "syntaxe|phrase"],
      ["negation-questions", "Négation et interrogation", "Comparer les formes affirmatives, négatives et interrogatives documentées.", ["négation", "interrogation", "question", "négatif"], "negation|interrogatif"],
      ["possession-number", "Possession et nombre", "Étudier les relations de possession et les variations singulier/pluriel présentes dans le corpus.", ["possession", "pluriel", "singulier", "appartenance"], "possessif|possession|pluriel|numeral"],
      ["spatial-relations", "Relations spatiales et postpositions", "Comprendre les relations spatiales et les marqueurs associés lorsqu'ils sont attestés.", ["position", "direction", "distance", "espace"], "postposition|locatif|direction"],
      ["connectors", "Relier les idées", "Identifier les mots de liaison et les relations logiques dans des exemples complets.", ["cause", "conséquence", "opposition", "liaison", "conjonction"], "conjonction|connecteur|particule"],
      ["dialogue-intermediate", "Dialogues de situations courantes", "Suivre des échanges plus développés à partir de répliques authentifiées.", ["conversation", "dialogue", "échange"], "dialogue|conversation|expression"],
      ["reading-intermediate", "Compréhension de textes", "Repérer les informations explicites et les liens entre phrases dans des textes disponibles.", ["compréhension", "paragraphe", "texte", "récit"], "texte|phrase"]
    ],
    avance: [
      ["complex-syntax", "Phrases complexes", "Analyser les phrases longues et leurs relations internes à partir de constructions attestées.", ["phrase complexe", "subordonnée", "syntaxe"], "phrase_complexe|syntaxe"],
      ["subordination", "Enchaînement et subordination", "Étudier les liens entre propositions sans généraliser au-delà des exemples vérifiés.", ["subordination", "proposition", "relative", "complétive"], "subordination|proposition"],
      ["hypothesis", "Hypothèse et condition", "Repérer les formulations hypothétiques ou conditionnelles lorsqu'elles sont documentées.", ["condition", "hypothèse", "supposition"], "conditionnel|hypothétique"],
      ["reported-speech", "Discours rapporté et narration", "Comprendre comment un récit rapporte des paroles et organise les événements dans les textes disponibles.", ["discours rapporté", "narration", "récit", "parole"], "discours|narration|proverbe"],
      ["idioms", "Expressions et locutions", "Interpréter les expressions composées en conservant leur sens attesté et leur contexte.", ["expression", "locution", "idiome", "proverbe"], "expression|locution|syntagme|proverbe"],
      ["register", "Registres et situations de communication", "Comparer les usages selon les situations uniquement lorsque le contexte est documenté.", ["registre", "formel", "familier", "politesse", "contexte"], "registre|pragmatique|interjection"],
      ["reading-advanced", "Lecture approfondie", "Analyser le sens global, les reprises et l'organisation d'un texte authentifié.", ["analyse de texte", "argumentation", "récit", "texte"], "texte|proverbe|locution_complexe"]
    ],
    maitrise: [
      ["oral-fluency", "Maîtrise de l'écoute et de l'expression", "Développer une compréhension fine des enregistrements et des échanges complets validés.", ["écoute", "prononciation", "fluidité", "conversation"], "dialogue|conversation|expression"],
      ["extended-writing", "Production écrite structurée", "Étudier l'organisation de textes longs et préparer une production seulement à partir de modèles linguistiques validés.", ["rédaction", "texte long", "cohérence", "récit"], "texte|narration|phrase_complexe"],
      ["translation", "Traduction raisonnée", "Comparer les sens, les contextes et les nuances sans imposer d'équivalence hors contexte.", ["traduction", "nuance", "équivalence", "sens"], "expression|locution|syntagme"],
      ["language-analysis", "Analyse linguistique", "Observer les régularités phonologiques, morphologiques et syntaxiques avec des données concordantes.", ["phonologie", "morphologie", "syntaxe", "ton"], "marqueur|particule|syntaxe|phonologie"],
      ["variation", "Variantes et diversité des usages", "Identifier les variantes documentées et éviter de mélanger les formes de parlers différents.", ["variante", "dialecte", "parler", "variation"], "variante|dialecte|parler"],
      ["proverbs-culture", "Proverbes, expressions et contexte culturel", "Comprendre les expressions figées et proverbes avec leur sens et leur contexte lorsqu'ils sont établis.", ["proverbe", "expression figée", "culture", "locution"], "proverbe|locution_complexe|expression"],
      ["independent-learning", "Autonomie et transmission", "Savoir vérifier une forme, distinguer certitude et hypothèse, puis expliquer les acquis sans créer de formes nouvelles.", ["documentation", "transmission", "enseignement", "analyse"], "terme linguistique|métalangage"]
    ]
  };

  const LEVEL_CURRICULUM_LABELS = {
    elementaire: "Parcours élémentaire",
    intermediaire: "Parcours intermédiaire",
    avance: "Parcours avancé",
    maitrise: "Parcours maîtrise"
  };

  function key(value) {
    return String(value || "").normalize("NFC").trim().toLocaleLowerCase("fr")
      .replace(/[’‘]/g, "'").replace(/[-_]+/g, " ").replace(/\s+/g, " ");
  }

  function classifyEntry(entry) {
    const form = String(entry && (entry.soninke || entry.snk) || "").trim();
    const tokens = form.split(/[\s-]+/).filter(Boolean);
    const category = String(entry && entry.categorie || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr").replace(/[\s-]+/g, "_");

    // Progression structurelle : les formes attestées restent prioritaires.
    // Les expressions longues arrivent après le vocabulaire et la grammaire.
    if (tokens.length >= 4 || /proverbe|locution_complexe|phrase_complexe/.test(category)) return "maitrise";
    if (tokens.length >= 2 || /expression|syntagme|forme_composee/.test(category)) return "avance";

    if (/pronom|numeral|nombre|interjection|partie_du_corps|membre_|organe|salutation/.test(category)) return "debutant";
    if (/verbe_gerondif|nom_d_action|adverbe|conjonction|postposition|particule|determinant|marqueur|quantitatif|predicatif/.test(category)) return "intermediaire";
    if (/^nom$|^verbe$|^adjectif$|nom_propre|lexeme/.test(category)) {
      return form.length <= 5 ? "debutant" : "elementaire";
    }
    return form.length <= 5 ? "elementaire" : "intermediaire";
  }

  function buildLessons(entries, attest) {
    const seen = new Set();
    const eligible = [];
    for (const entry of Array.isArray(entries) ? entries : []) {
      const form = String(entry && (entry.soninke || entry.snk) || "").trim();
      const french = String(entry && (entry.francais || entry.fr) || "").trim();
      if (!form || !french || seen.has(key(form))) continue;
      if (typeof attest === "function") {
        const proof = attest(form);
        if (!proof || Number(proof.rank) < 3 || proof.level === "review" || proof.level === "unknown" || proof.level === "excluded") continue;
      }
      seen.add(key(form));
      eligible.push({
        form, french, category: String(entry.categorie || "vocabulaire"),
        level: classifyEntry(entry), source: "corpus"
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

  function matchCurriculumItems(lesson, items) {
    if (!lesson || !Array.isArray(items)) return [];
    const terms = (lesson.terms || []).map(key).filter(Boolean);
    let categoryPattern = null;
    try { if (lesson.categoryPattern) categoryPattern = new RegExp(lesson.categoryPattern, "i"); } catch {}
    return items.filter(item => {
      const french = key(item && item.french);
      const category = key(item && item.category);
      return terms.some(term => french.includes(term)) || Boolean(categoryPattern && categoryPattern.test(category));
    });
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

  return { LEVELS, LEVEL_LABELS, FOUNDATION_MODULES, BEGINNER_CURRICULUM, LEVEL_CURRICULA, LEVEL_CURRICULUM_LABELS, matchCurriculumItems, ACTIVITIES, key, classifyEntry, buildLessons, gradeAnswer, audioCoverage, audioInstruction, availableActivities, createActivity, buildActivities, gradeActivity };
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
        attempts: Number(saved.attempts) || 0
      };
    } catch { progress = { completed: [], correct: 0, attempts: 0 }; }
  }

  function saveProgress() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch {}
    updateProgress();
  }

  function updateProgress() {
    const total = lessons.reduce((sum, lesson) => sum + lesson.items.length, 0);
    const done = progress.completed.length;
    const label = $("#academy-progress-label");
    const bar = $("#academy-progress-bar");
    if (label) label.textContent = total ? `${done} / ${total} formes apprises` : "Corpus en cours de chargement";
    if (bar) bar.style.width = total ? `${Math.min(100, done / total * 100)}%` : "0%";
  }

  function getCurrentItems() {
    const lesson = lessons.find(item => item.id === activeLevel);
    return lesson ? lesson.items : [];
  }

  function audioState(form) {
    const exact = typeof findAudioInfo === "function" && Boolean(findAudioInfo(form));
    const full = typeof buildSoninkePhraseSegments === "function" && buildSoninkePhraseSegments(form).length > 0;
    const partial = typeof extractAvailableAudioSegments === "function" && extractAvailableAudioSegments(form).length > 0;
    return globalThis.SoninkeAcademyCore.audioCoverage(form, () => exact, () => full, () => partial);
  }

  function renderCurriculumDetail() {
    const core = globalThis.SoninkeAcademyCore;
    const lesson = core.BEGINNER_CURRICULUM.find(item => item.id === activeCurriculumId);
    if (!lesson) return "";
    const beginnerItems = (lessons.find(level => level.id === "debutant") || { items: [] }).items;
    const matched = core.matchCurriculumItems(lesson, beginnerItems);
    const moduleId = lesson.id === "numbers" ? "numbers"
      : lesson.id === "identity" ? "names"
        : lesson.id === "pronouns" ? "pronouns"
          : lesson.id.startsWith("alphabet-") || lesson.id === "syllables" || lesson.id === "length-tone" ? "alphabet" : null;
    const module = moduleId && core.FOUNDATION_MODULES.find(item => item.id === moduleId);
    const moduleHint = module ? `<p class="setting-info">Cette leçon s’appuie sur la fiche « ${esc(module.title)} » présentée plus haut. Étudiez-la, puis entraînez-vous avec les formes du corpus lorsqu’elles sont disponibles.</p>` : "";
    const rows = matched.map(item => {
      const id = `debutant:${core.key(item.form)}`;
      const done = progress.completed.includes(id);
      const coverage = audioState(item.form);
      const audio = coverage !== "indisponible"
        ? `<button type="button" class="btn-secondary" data-academy-audio="${esc(item.form)}">Écouter</button>`
        : '<span class="setting-info">Audio non disponible</span>';
      return `<li><strong lang="snk">${esc(item.form)}</strong><span> — ${esc(item.french)}</span><div class="academy-lesson-actions">${audio}<button type="button" data-academy-done="${esc(id)}" aria-pressed="${done}">${done ? "Acquis ✓" : "Marquer appris"}</button></div></li>`;
    }).join("");
    const corpus = matched.length
      ? `<h5>Formes du corpus associées à cette leçon (${matched.length})</h5><ul>${rows}</ul>`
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
    return `<article data-academy-curriculum-id="${esc(lesson.id)}"><h4>${lesson.order}. ${esc(lesson.title)}</h4><p>${esc(lesson.objective)}</p>${guide}${moduleHint}${corpus}${practice}<p class="setting-info">Bilan : marquez une forme comme acquise seulement si vous pouvez reconnaître son sens et la restituer correctement. La répétition orale reste une autoévaluation.</p></article>`;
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
        <table><thead><tr><th>Nombre</th><th>Soninké</th><th>Français</th></tr></thead><tbody>${numbers.numbers.map(item => `<tr><th>${esc(item.value)}</th><td lang="snk">${item.forms.map(esc).join(" / ")}</td><td>${esc(item.french)}</td></tr>`).join("")}</tbody></table>
        <p class="setting-info">${esc(numbers.note)}</p>
      </details>
      <section class="academy-curriculum" aria-labelledby="academy-curriculum-title">
        <h4 id="academy-curriculum-title">Parcours débutant — 29 leçons</h4>
        <p class="setting-info">Ouvrez une leçon pour consulter les formes réellement disponibles dans le corpus. Les contenus manquants restent signalés comme tels.</p>
        <ol class="academy-beginner-curriculum">${globalThis.SoninkeAcademyCore.BEGINNER_CURRICULUM.map(lesson => {
          const beginnerItems = (lessons.find(level => level.id === "debutant") || { items: [] }).items;
          const count = globalThis.SoninkeAcademyCore.matchCurriculumItems(lesson, beginnerItems).length;
          return `<li><button type="button" class="btn-secondary academy-curriculum-choice" data-curriculum-lesson="${esc(lesson.id)}" data-curriculum-forms="${count}" aria-pressed="${lesson.id === activeCurriculumId}"><span>${lesson.order}. ${esc(lesson.title)}</span><small>${count ? `${count} formes disponibles` : "Contenu à compléter"}</small></button><p>${esc(lesson.objective)}</p></li>`;
        }).join("")}</ol>
        <div class="academy-curriculum-detail" aria-live="polite">${renderCurriculumDetail()}</div>
      </section>
    </section>`;
  }

  function renderLevelCurriculum() {
    const core = globalThis.SoninkeAcademyCore;
    const units = core.LEVEL_CURRICULA[activeLevel] || [];
    if (!units.length) return "";
    const items = getCurrentItems();
    const label = core.LEVEL_CURRICULUM_LABELS[activeLevel] || core.LEVEL_LABELS[activeLevel];
    const cards = units.map((unit, index) => {
      const [id, title, objective, terms, categoryPattern] = unit;
      const matched = core.matchCurriculumItems({ terms, categoryPattern }, items);
      const content = matched.length
        ? `<strong>${matched.length} forme(s) associée(s) dans le corpus</strong><p class="setting-info">Les formes sont des points de départ pour l'étude ; les phrases et règles doivent être confirmées séparément.</p>`
        : '<strong>Contenu linguistique à compléter</strong><p class="setting-info">Aucune forme suffisamment correspondante dans cette catégorie pour le moment. Aucun exemple n’est inventé.</p>';
      return `<li class="academy-level-unit" data-level-unit="${esc(id)}"><h5>${index + 1}. ${esc(title)}</h5><p>${esc(objective)}</p>${content}</li>`;
    }).join("");
    return `<section class="academy-level-curriculum" aria-labelledby="academy-level-curriculum-title">
      <h3 id="academy-level-curriculum-title">${esc(label)} — ${units.length} unités pédagogiques</h3>
      <p class="setting-info">Cette feuille de route définit les compétences à travailler. Les formes lexicales ci-dessous sont rattachées au niveau par le classement actuel du corpus ; ce classement reste indicatif. Les exercices, phrases modèles et règles ne sont activés qu’après vérification linguistique.</p>
      <ol class="academy-level-units">${cards}</ol>
    </section>`;
  }

  function renderLessons() {
    const host = $("#academy-lessons");
    if (!host) return;
    const items = getCurrentItems();
    const pageSize = 12;
    const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
    activePage = Math.min(activePage, pageCount - 1);
    const foundations = activeLevel === "debutant" && activePage === 0 ? renderFoundationModules() : "";
    const roadmap = activeLevel !== "debutant" && activePage === 0 ? renderLevelCurriculum() : "";
    if (!items.length) {
      host.innerHTML = foundations + roadmap + '<p class="setting-info">Aucune forme suffisamment attestée dans cette catégorie pour le moment. Le corpus ne sera pas complété par des mots inventés.</p>';
      updateProgress();
      return;
    }
    host.innerHTML = foundations + roadmap + items.slice(activePage * pageSize, (activePage + 1) * pageSize).map((item, index) => {
      index += activePage * pageSize;
      const id = `${activeLevel}:${globalThis.SoninkeAcademyCore.key(item.form)}`;
      const done = progress.completed.includes(id);
      const coverage = audioState(item.form);
      const audioLabel = coverage === "exact" ? "Écouter" :
        coverage === "segments-complets" ? "Écouter les segments" :
        coverage === "segments-partiels" ? "Segments partiels" : "Audio à venir";
      const available = coverage !== "indisponible";
      return `<article class="academy-lesson${done ? " done" : ""}">
        <div><h4>${index + 1}. <span lang="snk">${esc(item.form)}</span></h4>
        <p>${esc(item.french)} · ${esc(item.category)} · ${available ? audioLabel : "Sans enregistrement"}</p></div>
        <div class="academy-lesson-actions">
          <button type="button" class="academy-listen" data-academy-audio="${esc(item.form)}" ${available ? "" : "disabled"}>${available ? "Écouter" : "Audio à venir"}</button>
          <button type="button" data-academy-done="${esc(id)}" aria-pressed="${done}">${done ? "Acquis ✓" : "Marquer appris"}</button>
        </div>
      </article>`;
    }).join("");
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
    $("#academy-btn")?.setAttribute("aria-expanded", "true");
    renderLessons();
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
      const coverage = audioState(item.form);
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
      const coverage = audioState(item.form);
      const segmented = coverage === "segments-complets";
      const instruction = globalThis.SoninkeAcademyCore.audioInstruction(type, coverage);
      $("#academy-quiz-question").textContent = instruction;
      host.innerHTML = `<button type="button" class="btn-secondary" data-academy-audio="${esc(item.form)}">${segmented ? "Écouter les segments" : "Écouter l’enregistrement"}</button><button type="button" class="btn-secondary" data-academy-selfcomplete>J’ai ${type === "listen" ? "écouté" : "répété"}</button>`;
      return;
    }
    if (type === "recognize") {
      const pool = quizItems.filter(candidate => candidate.item !== item && candidate.type === "recognize" && candidate.item.french !== item.french)
        .map(candidate => candidate.item.french);
      const activity = globalThis.SoninkeAcademyCore.createActivity(item, type, [item.french, ...pool], audioState(item.form));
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
    $("#academy-close")?.addEventListener("click", () => {
      $("#academy-modal")?.classList.remove("visible");
      $("#academy-modal")?.setAttribute("aria-hidden", "true");
      button.setAttribute("aria-expanded", "false");
    });
    $("#academy-modal")?.addEventListener("click", event => {
      if (event.target.id === "academy-modal") {
        event.currentTarget.classList.remove("visible");
        event.currentTarget.setAttribute("aria-hidden", "true");
        button.setAttribute("aria-expanded", "false");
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
        typeof attestationOf === "function" ? attestationOf(form) : null
      );
      renderLessons();
      buildQuiz();
      updateProgress();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
