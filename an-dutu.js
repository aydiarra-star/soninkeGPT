(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SoninkeAnDutu = api;
  if (typeof document !== "undefined") api.init(document);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const PROGRESS_KEY = "soninkegpt.anDutu.read.v1";
  const CONTRIBUTIONS_KEY = "soninkegpt.anDutu.contributions.v1";
  const CONTRIBUTION_CATEGORIES = ["recit","recette","coiffure","artisanat","langue","autre"];
  const CATEGORIES = [
    { id:"histoire", label:"Histoire" }, { id:"memoire", label:"Mémoire orale" },
    { id:"culture", label:"Culture & traditions" }, { id:"aujourdhui", label:"Aujourd'hui" }
  ];
  const TIMELINE = [
    { id:"origines-orales", period:"Temps des récits d'origine", title:"Dinga et les traditions de l'Est", description:"Des récits soninkés relient Dinga à un itinéraire venu de l'Est, parfois associé à Assouan. Ces récits appartiennent à la mémoire orale ; leur datation et leur rapport exact aux populations de la vallée du Nil ne sont pas établis." },
    { id:"dhar-tichitt", period:"Préhistoire récente et Antiquité africaine", title:"Dhar Tichitt et les sociétés anciennes du Sahel", description:"L'archéologie documente des habitats et des communautés agricoles anciennes dans la région de Dhar Tichitt et de Walata. Leur attribution directe aux Soninkés historiques demeure discutée : il faut distinguer continuités possibles, hypothèses et preuves." },
    { id:"ghana-ix", period:"IXe siècle de notre ère", title:"Les premières mentions écrites de Ghana", description:"Des auteurs arabophones commencent à mentionner Ghana dans leurs écrits géographiques. Le nom désigne selon les textes un souverain, un territoire ou un centre politique." },
    { id:"ghana-xi", period:"XIe siècle", title:"Les descriptions du Ghana médiéval", description:"Au XIe siècle, al-Bakri transmet une description détaillée du pouvoir et des échanges de Ghana, à partir de récits et de documents recueillis auprès d'informateurs et de voyageurs." },
    { id:"transformations", period:"XIe–XIIIe siècles", title:"Transformations politiques et commerciales", description:"Les routes commerciales, les centres d'échange et les rapports de pouvoir évoluent. La disparition de Wagadu ne peut être ramenée avec certitude à une conquête unique ou à une date isolée." },
    { id:"successors", period:"XIIIe–XIVe siècles et après", title:"États successeurs et nouvelles puissances", description:"L'influence de Ghana décline progressivement tandis que d'autres pouvoirs régionaux, dont le Mali, prennent de l'importance. Des communautés soninkées poursuivent leurs activités et leurs mobilités dans plusieurs régions." },
    { id:"present", period:"Époque contemporaine", title:"Une culture vivante au village et dans la diaspora", description:"Les familles, les associations, les artistes, les chercheurs et les jeunes continuent de transmettre et de transformer les langues, les récits, les pratiques et les savoir-faire soninkés." }
  ];
  const ARTICLES = [
    { id:"assouan-nubie", category:"histoire", title:"Assouan, la Nubie et la mémoire des origines", status:"Tradition orale et question historique", paragraphs:[
      "Dans plusieurs récits de mémoire soninkée, Dinga — figure ancestrale des traditions — est associé à une origine ou à un itinéraire venant de l'Est, parfois relié à Assouan. Ce récit fait partie du patrimoine oral et mérite d'être recueilli avec les mots de celles et ceux qui le transmettent.",
      "Assouan, dans l'Égypte actuelle, se trouve près de la première cataracte du Nil, dans une zone de contact historique entre l'Égypte et la Nubie. Cette région a connu des échanges, des conflits et des circulations anciennes entre la vallée du Nil et les espaces africains voisins.",
      "À ce jour, ces repères ne démontrent pas une filiation directe entre les Soninkés et une population précise de l'Égypte antique. An Dutu distinguera donc le récit de Dinga, les hypothèses de migration et les faits établis par l'archéologie et l'histoire."
    ]},
    { id:"wagadu-ghana", category:"histoire", title:"Wagadu et le royaume connu sous le nom de Ghana", status:"Repères historiques et débats de recherche", paragraphs:[
      "Wagadu est le nom transmis par la mémoire soninkée pour un ancien pouvoir du Sahel occidental, généralement rapproché du Ghana décrit par des auteurs arabophones médiévaux. Les sources écrites extérieures commencent à évoquer Ghana à partir du IXe siècle.",
      "La richesse et l'influence de ce pouvoir reposaient notamment sur sa position dans les échanges entre le Sahara, le Sahel et les régions productrices d'or. Le sel, les autres marchandises, les villes et les réseaux commerciaux participaient à cette puissance.",
      "Les limites du territoire, l'organisation du pouvoir, la localisation exacte de certains centres et les circonstances du déclin restent discutées. Kumbi Saleh est un site majeur associé à cette histoire, mais il ne faut pas réduire toutes les questions historiques à une seule capitale ou à une date unique."
    ]},
    { id:"dispersion", category:"histoire", title:"Après Wagadu : dispersions et migrations", status:"Processus historique de longue durée", paragraphs:[
      "La transformation et le recul de Wagadu ne se résument pas à un seul événement. Les changements politiques, les évolutions des échanges, les sécheresses et les mobilités régionales ont participé à des dispersions sur plusieurs générations.",
      "Les communautés soninkées se sont établies dans différentes régions de l'Afrique de l'Ouest. Les récits de dispersion transmis dans les familles donnent un sens à ces parcours, tandis que les archives, l'archéologie et les études historiques permettent d'en examiner les contextes."
    ]},
    { id:"dhar-tichitt", category:"histoire", title:"Dhar Tichitt et les sociétés anciennes du Sahel", status:"Archéologie et attribution historique discutée", paragraphs:[
      "Les sites de Dhar Tichitt et de Walata, dans l'actuelle Mauritanie, témoignent d'occupations anciennes, d'activités agricoles et d'habitats parfois fortifiés. Ils montrent que des sociétés organisées vivaient dans cette région bien avant les mentions écrites médiévales de Ghana.",
      "Des chercheurs ont proposé des liens entre ces populations anciennes et les formations soninkées plus tardives. Cette continuité ne peut toutefois pas être affirmée comme une identité démontrée : les datations, les cultures matérielles et les trajectoires de population doivent être étudiées séparément.",
      "An Dutu présentera ces découvertes comme un contexte ancien du Sahel occidental, sans attribuer automatiquement chaque site archéologique à une ethnie actuelle."
    ]},
    { id:"sources-memoires", category:"histoire", title:"Lire l'histoire : écrits, archéologie et mémoire orale", status:"Méthode historique", paragraphs:[
      "L'histoire de Wagadu se construit en croisant plusieurs types de traces : les écrits de géographes arabophones, les chroniques ouest-africaines, les traditions orales recueillies auprès des communautés et les recherches archéologiques.",
      "Les premières mentions écrites de Ghana apparaissent dans des textes arabophones à partir du IXe siècle. Au XIe siècle, al-Bakri transmet une description importante du royaume, mais il dépend lui-même d'informations rapportées par des voyageurs et d'écrits antérieurs.",
      "Les récits de Wagadu, de Dinga et de Biida transmettent une mémoire sociale et culturelle essentielle. Ils ne doivent pas être forcés dans une chronologie exacte lorsque les dates ne sont pas établies. Les sources écrites et les fouilles ne remplacent pas la parole des communautés ; elles permettent de dialoguer avec elle."
    ]},
    { id:"dinga-biida", category:"memoire", title:"Dinga, Biida et les récits fondateurs", status:"Traditions orales à recueillir", paragraphs:[
      "Les récits autour de Dinga, des ancêtres et de Biida occupent une place importante dans différentes versions de la mémoire de Wagadu. Ils peuvent expliquer des origines, des alliances, des interdits, des responsabilités ou des rapports entre humains et territoire.",
      "Les versions peuvent différer selon les familles, les villages et les personnes qui les racontent. An Dutu les conservera comme des récits situés, en indiquant qui les transmet et dans quel contexte, sans imposer une version unique à toutes les communautés."
    ]},
    { id:"tresses", category:"culture", title:"Tresses ancestrales, coiffures et parures", status:"Pratiques locales à documenter avec les aînées et les artisanes", paragraphs:[
      "Les coiffures sont une partie de l'histoire sociale et esthétique. Des descriptions consacrées aux communautés soninkées et khassonké mentionnent notamment le Yochi, une mèche ou fibre utilisée dans certaines coiffures féminines. Cette pratique ne doit pas être présentée comme universelle : les usages ont varié selon les régions et les époques.",
      "Les tresses, les séparations, les ornements, les foulards et les bijoux peuvent porter des significations liées à l'âge, aux cérémonies ou à l'histoire familiale. Ces significations doivent être confirmées localement, plutôt que déduites à partir d'une photographie.",
      "Cette rubrique accueillera des portraits de coiffures, leurs noms confirmés, les gestes de réalisation, les matériaux utilisés et les témoignages des femmes qui en détiennent la mémoire."
    ]},
    { id:"alimentation", category:"culture", title:"Alimentation soninkée : céréales, plats et transmission", status:"Repères ethnographiques, variations régionales", paragraphs:[
      "Les céréales occupent une place centrale dans de nombreuses sociétés soninkées. Le mil a longtemps constitué une base alimentaire majeure dans plusieurs zones, avec le fonio, le maïs et, selon les régions et les périodes, le riz. Les habitudes alimentaires ont évolué avec l'irrigation, les migrations, les marchés et les modes de vie.",
      "Les travaux consacrés au Gidimaxa décrivent notamment des préparations à base de céréales comme le couscous et des pâtes accompagnées de sauces ou de laitages. Les noms, les recettes et les façons de préparer varient : ils devront être enregistrés auprès des familles et vérifiés avant publication.",
      "An Dutu pourra réunir des recettes familiales, les noms soninkés confirmés des ingrédients et des plats, les occasions de préparation, les gestes, les ustensiles et les souvenirs associés aux repas."
    ]},
    { id:"vetements-artisanat", category:"culture", title:"Vêtements, indigo, bijoux et savoir-faire", status:"Patrimoine matériel à documenter", paragraphs:[
      "Les vêtements, les tissus teints, les bijoux, le travail du cuir, la vannerie et les objets fabriqués par les artisans témoignent de savoir-faire transmis. Les formes et les noms changent selon les lieux, les ressources disponibles et les échanges avec les régions voisines.",
      "Cette partie présentera les objets à partir de photographies contextualisées, de noms confirmés par les locuteurs et de témoignages d'artisans. Elle évitera d'attribuer automatiquement un objet partagé par plusieurs peuples à une seule origine."
    ]},
    { id:"soninke-aujourdhui", category:"aujourdhui", title:"Les Soninkés aujourd'hui : villages, villes et diaspora", status:"Culture vivante et contemporaine", paragraphs:[
      "Les communautés soninkées vivent aujourd'hui dans plusieurs pays d'Afrique de l'Ouest et dans de nombreuses diasporas. Les liens familiaux, les associations, les échanges, les langues et les pratiques culturelles relient des personnes installées dans des contextes très différents.",
      "La culture soninkée n'est pas figée dans le passé. Les familles réinventent les façons de transmettre la langue, les récits, les coiffures, la cuisine, la musique et les solidarités, au village comme dans les grandes villes et à l'étranger.",
      "An Dutu donnera aussi une place aux jeunes, aux femmes, aux chercheurs, aux artistes, aux associations et aux personnes qui font vivre cette culture aujourd'hui."
    ]},
    { id:"diadie-sira-gambere", category:"culture", contributionPrompt:true, title:"Diadié Sira et la transmission du Gambéré", status:"Maître cité dans des biographies ; parcours à documenter", paragraphs:[
      "Les biographies de Ganda Fadiga indiquent qu'il a appris le Gambéré auprès de Diadié Sira et que ce maître avait également enseigné à son père, Demba Fadiga. Ces éléments attestent une relation de transmission musicale, mais ne constituent pas encore une biographie complète de Diadié Sira.",
      "Nous recherchons des informations fiables sur son nom complet, son village, son époque, sa famille, ses propres maîtres, ses autres élèves, son répertoire et les musiciens avec lesquels il a travaillé.",
      "Une autre publication mentionne un Diadié Sira Traoré à Waoundé. Aucun élément disponible ne permet actuellement d'établir s'il s'agit de la même personne. Les deux identités ne doivent donc pas être confondues."
    ]}
  ];
  function normalizeSearch(value) {
    return String(value || "").normalize("NFC").toLocaleLowerCase("fr").trim().replace(/\s+/g, " ");
  }
  function getArticles(category, query) {
    const term = normalizeSearch(query);
    return ARTICLES.filter(article => {
      if (category && article.category !== category) return false;
      if (!term) return true;
      return normalizeSearch([article.title, article.status, ...article.paragraphs].join(" ")).includes(term);
    });
  }
  function renderTimeline() {
    return TIMELINE.map((item, index) =>
      `<li class="an-dutu-timeline-item"><span class="an-dutu-timeline-period">${escapeHtml(item.period)}</span><strong>${index + 1}. ${escapeHtml(item.title)}</strong><p>${escapeHtml(item.description)}</p></li>`
    ).join("");
  }
  function getArticle(id) { return ARTICLES.find(article => article.id === id) || null; }
  function readProgress(storage) {
    try { const raw=storage && storage.getItem(PROGRESS_KEY); const parsed=raw?JSON.parse(raw):[]; return Array.isArray(parsed)?parsed.filter(id=>ARTICLES.some(article=>article.id===id)):[]; }
    catch { return []; }
  }
  function saveProgress(storage, ids) {
    const safe=[...new Set((Array.isArray(ids)?ids:[]).filter(id=>ARTICLES.some(article=>article.id===id)))];
    try { if(storage)storage.setItem(PROGRESS_KEY,JSON.stringify(safe)); } catch {}
    return safe;
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }
  function renderArticles(category, readIds, query) {
    const read=new Set(Array.isArray(readIds)?readIds:[]);
    const filtered=getArticles(category, query);
    if (!filtered.length) return '<p class="setting-info">Aucun thème ne correspond à cette recherche.</p>';
    return filtered.map(article=>{
      const done=read.has(article.id), paragraphs=article.paragraphs.map(p=>`<p>${escapeHtml(p)}</p>`).join("");
      const contributionType=article.category==="culture"?"culture":article.category==="aujourdhui"?"other":"history";
      const contributionPrompt=article.contributionPrompt?`<button type="button" class="an-dutu-contribute" data-an-dutu-contribute="${escapeHtml(article.id)}" data-an-dutu-contribution-type="${contributionType}">Vous avez des informations à ajouter ? Contribuer</button>`:"";
      return `<article class="an-dutu-article${done?" is-read":""}"><span class="an-dutu-status">${escapeHtml(article.status)}</span><h4>${escapeHtml(article.title)}</h4>${paragraphs}${contributionPrompt}<button type="button" class="an-dutu-read" data-an-dutu-read="${escapeHtml(article.id)}" aria-pressed="${done}">${done?"Thème exploré ✓":"Marquer comme exploré"}</button></article>`;
    }).join("");
  }

  function sanitizeContribution(input) {
    const value = input && typeof input === "object" ? input : {};
    return {
      category: CONTRIBUTION_CATEGORIES.includes(value.category) ? value.category : "",
      title: String(value.title || "").trim().slice(0, 100),
      story: String(value.story || "").trim().slice(0, 5000),
      place: String(value.place || "").trim().slice(0, 100),
      period: String(value.period || "").trim().slice(0, 100),
      ingredients: String(value.ingredients || "").trim().slice(0, 1500),
      preparation: String(value.preparation || "").trim().slice(0, 2500),
      materials: String(value.materials || "").trim().slice(0, 1500),
      technique: String(value.technique || "").trim().slice(0, 2500),
      variants: String(value.variants || "").trim().slice(0, 1500),
      context: String(value.context || "").trim().slice(0, 1000),
      consent: value.consent === true,
      publicationConsent: value.publicationConsent === true
    };
  }
  function scanContributionPrivacy(input) {
    const value = input && typeof input === "object" ? input : { story: input };
    const text = [value.title, value.story, value.place, value.period].filter(part => typeof part === "string").join("\n");
    const findings = [];
    if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text)) findings.push("adresse e-mail");
    if (/(?:https?:\/\/|www\.)\S+/i.test(text)) findings.push("lien web");
    const phoneCandidates = text.match(/(?:\+?\d[\d .()/-]{6,}\d)/g) || [];
    if (phoneCandidates.some(candidate => { const digits = candidate.replace(/\D/g, ""); return digits.length >= 8 && digits.length <= 15; })) findings.push("numéro de téléphone possible");
    return { hasPotentialPersonalData: findings.length > 0, findings };
  }
  function validateContribution(input) {
    const item = sanitizeContribution(input), errors = [];
    if (!item.category) errors.push("Choisissez un thème.");
    if (item.title.length < 3) errors.push("Le titre doit contenir au moins 3 caractères.");
    if (item.story.length < 20) errors.push("Le témoignage doit contenir au moins 20 caractères.");
    if (!item.consent) errors.push("Le consentement à l'enregistrement local est obligatoire.");
    return { valid: errors.length === 0, errors, contribution: item };
  }
  function readContributions(storage) {
    try {
      const raw = storage && storage.getItem(CONTRIBUTIONS_KEY), parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(item => validateContribution(item).valid) : [];
    } catch { return []; }
  }
  function saveContribution(storage, input) {
    const checked = validateContribution(input);
    if (!checked.valid) return { saved: false, errors: checked.errors };
    const items = readContributions(storage);
    const record = { ...checked.contribution, id: "memoire-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8), status: "brouillon-local", editorialReview: "a-verifier", publicationAuthorized: false, editorialReviewedAt: null, publicationAuthorizedAt: null, createdAt: new Date().toISOString() };
    try { storage.setItem(CONTRIBUTIONS_KEY, JSON.stringify([...items, record])); }
    catch { return { saved: false, errors: ["Enregistrement impossible sur cet appareil."] }; }
    return { saved: true, record, count: items.length + 1 };
  }
  function updateContribution(storage, id, input) {
    const checked = validateContribution(input);
    if (!checked.valid) return { updated: false, errors: checked.errors };
    const items = readContributions(storage), index = items.findIndex(item => item.id === id);
    if (index < 0) return { updated: false, errors: ["Brouillon introuvable sur cet appareil."] };
    const next = items.slice();
    next[index] = { ...next[index], ...checked.contribution, status: "brouillon-local", editorialReview: "a-verifier", publicationAuthorized: false, editorialReviewedAt: null, publicationAuthorizedAt: null };
    try { storage.setItem(CONTRIBUTIONS_KEY, JSON.stringify(next)); }
    catch { return { updated: false, errors: ["Modification impossible sur cet appareil."] }; }
    return { updated: true, record: next[index] };
  }
  function setEditorialReview(storage, id, input) {
    const items = readContributions(storage), index = items.findIndex(item => item.id === id);
    if (index < 0) return { updated: false, errors: ["Brouillon introuvable sur cet appareil."] };
    const value = input && typeof input === "object" ? input : {};
    const reviewed = value.reviewed === true;
    const publicationAuthorized = value.publicationAuthorized === true;
    if (publicationAuthorized && !reviewed) return { updated: false, errors: ["Une autorisation de publication ne peut être enregistrée avant la revue éditoriale locale."] };
    const next = items.slice();
    next[index] = { ...next[index], editorialReview: reviewed ? "revue-locale-declaree" : "a-verifier", publicationAuthorized: reviewed && publicationAuthorized, editorialReviewedAt: reviewed ? new Date().toISOString() : null, publicationAuthorizedAt: reviewed && publicationAuthorized ? new Date().toISOString() : null };
    try { storage.setItem(CONTRIBUTIONS_KEY, JSON.stringify(next)); }
    catch { return { updated: false, errors: ["Suivi éditorial impossible sur cet appareil."] }; }
    return { updated: true, record: next[index] };
  }
  function deleteContribution(storage, id) {
    const items = readContributions(storage);
    if (!items.some(item => item.id === id)) return { deleted: false, count: items.length };
    const next = items.filter(item => item.id !== id);
    try { storage.setItem(CONTRIBUTIONS_KEY, JSON.stringify(next)); }
    catch { return { deleted: false, count: items.length }; }
    return { deleted: true, count: next.length };
  }
  function exportContributions(items, storage) {
    const safe = (Array.isArray(items) ? items : []).filter(item => validateContribution(item).valid).map(item => ({
      id: String(item.id || ""), category: item.category, title: item.title, story: item.story,
      place: item.place, period: item.period, ingredients: item.ingredients, preparation: item.preparation,
      materials: item.materials, technique: item.technique, variants: item.variants, context: item.context,
      createdAt: String(item.createdAt || ""), status: "brouillon-local",
      editorialReview: item.editorialReview === "revue-locale-declaree" ? "revue-locale-declaree" : "a-verifier",
      publicationAuthorized: item.publicationAuthorized === true, editorialReviewedAt: String(item.editorialReviewedAt || ""),
      publicationAuthorizedAt: String(item.publicationAuthorizedAt || ""), consent: true, publicationConsent: item.publicationConsent === true
    }));
    const reviewApi=typeof globalThis!=="undefined"&&globalThis.SoninkeAnDutuReview;
    const reviewStorage=storage||(typeof globalThis!=="undefined"&&globalThis.localStorage?globalThis.localStorage:null);
    const reviewWorkspace=reviewApi?reviewApi.exportWorkspace(reviewStorage):null;
    return JSON.stringify({ format: "soninkegpt-an-dutu-local-v1", exportedAt: new Date().toISOString(), contributions: safe, ...(reviewWorkspace?{reviewWorkspace}:{}) }, null, 2);
  }
  function importContributions(storage, payload) {
    if (typeof payload !== "string" || payload.length > 1000000) {
      return { imported: 0, skipped: 0, errors: ["Fichier trop volumineux ou illisible."] };
    }
    let parsed;
    try { parsed = JSON.parse(payload); }
    catch { return { imported: 0, skipped: 0, errors: ["Fichier JSON invalide."] }; }
    if (!parsed || parsed.format !== "soninkegpt-an-dutu-local-v1" || !Array.isArray(parsed.contributions)) {
      return { imported: 0, skipped: 0, errors: ["Ce fichier n'est pas une sauvegarde An Dutu reconnue."] };
    }
    if (parsed.contributions.length > 500) {
      return { imported: 0, skipped: 0, errors: ["La sauvegarde dépasse la limite de 500 brouillons."] };
    }
    const existing = readContributions(storage), known = new Set(existing.map(item => item.id));
    const accepted = [];
    let skipped = 0;
    for (const source of parsed.contributions) {
      const checked = validateContribution(source);
      if (!checked.valid) { skipped++; continue; }
      const rawId = typeof source.id === "string" ? source.id : "";
      const validId = /^[a-zA-Z0-9_-]{1,80}$/.test(rawId);
      if (validId && known.has(rawId)) { skipped++; continue; }
      const id = validId
        ? rawId
        : "memoire-import-" + Date.now().toString(36) + "-" + accepted.length.toString(36);
      if (known.has(id)) { skipped++; continue; }
      known.add(id);
      const timestamp = Date.parse(source.createdAt);
      accepted.push({
        ...checked.contribution, id, status: "brouillon-local", editorialReview: "a-verifier", publicationAuthorized: false, editorialReviewedAt: null, publicationAuthorizedAt: null,
        createdAt: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : new Date().toISOString()
      });
    }
    if (!accepted.length) return { imported: 0, skipped, errors: [] };
    const previous=storage.getItem(CONTRIBUTIONS_KEY);
    try { storage.setItem(CONTRIBUTIONS_KEY, JSON.stringify([...existing, ...accepted])); }
    catch { return { imported: 0, skipped, errors: ["Restauration impossible sur cet appareil. Aucun brouillon n'a été ajouté."] }; }
    const reviewApi=typeof globalThis!=="undefined"&&globalThis.SoninkeAnDutuReview;
    if(reviewApi&&parsed.reviewWorkspace) {
      const restored=reviewApi.restoreWorkspace(storage,parsed.reviewWorkspace,accepted.map(item=>item.id));
      if(restored.error) {
        try { if(previous===null) storage.removeItem(CONTRIBUTIONS_KEY); else storage.setItem(CONTRIBUTIONS_KEY,previous); } catch {}
        return {imported:0,skipped,errors:[restored.error+" Aucun brouillon n’a été ajouté."]};
      }
    }
    return { imported: accepted.length, skipped, errors: [] };
  }

  function renderContributionForm() {
    return '<section class="an-dutu-contribute"><h4>Transmettre une mémoire</h4>' +
      '<p class="setting-info">Déposez un récit, une recette ou un savoir-faire. Le contenu reste sur cet appareil : rien n’est envoyé ni publié automatiquement.</p>' +
      '<form id="an-dutu-contribution-form">' + '<input id="an-dutu-contribution-edit-id" type="hidden" value="">' +
      '<label for="an-dutu-contribution-category">Type de mémoire</label><select id="an-dutu-contribution-category" required><option value="">Choisir…</option><option value="recit">Récit ou témoignage</option><option value="recette">Recette et alimentation</option><option value="coiffure">Coiffure et tresses</option><option value="artisanat">Artisanat et savoir-faire</option><option value="langue">Expressions et traditions linguistiques</option><option value="autre">Autre mémoire culturelle</option></select>' +
      '<label for="an-dutu-contribution-title">Titre</label><input id="an-dutu-contribution-title" maxlength="100" required>' +
      '<label for="an-dutu-contribution-place">Village, région ou communauté (facultatif)</label><input id="an-dutu-contribution-place" maxlength="100">' +
      '<label for="an-dutu-contribution-period">Époque ou génération (facultatif)</label><input id="an-dutu-contribution-period" maxlength="100">' +
      '<label for="an-dutu-contribution-story">Votre témoignage ou description</label><textarea id="an-dutu-contribution-story" rows="5" maxlength="5000" required></textarea>' +
      '<fieldset id="an-dutu-recipe-fields" hidden><legend>Fiche recette (facultative)</legend>' +
      '<label for="an-dutu-ingredients">Ingrédients et quantités</label><textarea id="an-dutu-ingredients" rows="3" maxlength="1500"></textarea>' +
      '<label for="an-dutu-preparation">Étapes de préparation</label><textarea id="an-dutu-preparation" rows="4" maxlength="2500"></textarea>' +
      '<label for="an-dutu-recipe-variants">Variantes familiales ou locales</label><textarea id="an-dutu-recipe-variants" rows="3" maxlength="1500"></textarea></fieldset>' +
      '<fieldset id="an-dutu-knowhow-fields" hidden><legend>Fiche savoir-faire (facultative)</legend>' +
      '<label for="an-dutu-materials">Matériaux, outils ou ingrédients utilisés</label><textarea id="an-dutu-materials" rows="3" maxlength="1500"></textarea>' +
      '<label for="an-dutu-technique">Gestes et étapes de réalisation</label><textarea id="an-dutu-technique" rows="4" maxlength="2500"></textarea>' +
      '<label for="an-dutu-knowhow-variants">Variantes selon les familles ou les lieux</label><textarea id="an-dutu-knowhow-variants" rows="3" maxlength="1500"></textarea></fieldset>' +
      '<label for="an-dutu-context">Contexte de transmission (facultatif)</label><textarea id="an-dutu-context" rows="2" maxlength="1000" placeholder="Occasion, personne qui transmet, contexte familial…"></textarea>' +
      '<label><input id="an-dutu-contribution-consent" type="checkbox" required> J’accepte d’enregistrer ce brouillon sur cet appareil.</label>' +
      '<label><input id="an-dutu-publication-consent" type="checkbox"> J’accepte que l’équipe me recontacte pour demander séparément une autorisation de publication.</label>' +
      '<p class="setting-info">Ne saisissez pas de coordonnées privées ni de secrets familiaux. La seconde case ne vaut pas autorisation de publication.</p>' + '<p class="setting-info" id="an-dutu-privacy-status" role="status" aria-live="polite">Vérification locale de confidentialité : aucun envoi n’est effectué.</p>' +
      '<button type="submit" class="btn-primary">Enregistrer mon brouillon</button><p id="an-dutu-contribution-status" role="status" aria-live="polite"></p></form><div id="an-dutu-contribution-list"></div></section>';
  }
  function filterContributionRecords(items, filters) {
    const source=Array.isArray(items)?items:[];
    const options=filters && typeof filters==="object" ? filters : {};
    const query=normalizeSearch(options.query).normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    const category=CONTRIBUTION_CATEGORIES.includes(options.category)?options.category:"";
    const review=["a-verifier","revue-locale-declaree","autorise-publication"].includes(options.review)?options.review:"";
    return source.filter(item=>{
      if(category && item.category!==category) return false;
      const reviewed=item.editorialReview==="revue-locale-declaree";
      const authorized=reviewed && item.publicationAuthorized===true;
      if(review==="a-verifier" && reviewed) return false;
      if(review==="revue-locale-declaree" && (!reviewed || authorized)) return false;
      if(review==="autorise-publication" && !authorized) return false;
      if(!query) return true;
      const haystack=normalizeSearch([item.title,item.story,item.place,item.period,item.category,item.ingredients,item.preparation,item.materials,item.technique,item.variants,item.context].join(" ")).normalize("NFD").replace(/[\u0300-\u036f]/g,"");
      return haystack.includes(query);
    });
  }
  function renderContributionList(items, filters) {
    const all=Array.isArray(items)?items:[];
    const options=filters && typeof filters==="object"?filters:{};
    const visible=filterContributionRecords(all,options);
    const count=all.length;
    const toolbar='<div class="an-dutu-draft-tools"><h5>Archive communautaire locale ('+count+' fiche(s))</h5>'+
      '<form data-an-dutu-catalog-filter class="an-dutu-catalog-filters" role="search">'+
      '<label for="an-dutu-catalog-query">Rechercher dans les mémoires</label><input id="an-dutu-catalog-query" name="query" type="search" maxlength="120" value="'+escapeHtml(options.query||'')+'" placeholder="Titre, récit, village, époque, savoir-faire…">'+
      '<label for="an-dutu-catalog-category">Type de mémoire</label><select id="an-dutu-catalog-category" name="category"><option value="">Tous les types</option>'+
      CONTRIBUTION_CATEGORIES.map(category=>'<option value="'+category+'"'+(options.category===category?' selected':'')+'>'+({recit:"Récits",recette:"Recettes",coiffure:"Coiffures",artisanat:"Artisanat",langue:"Langue",autre:"Autres mémoires"}[category])+'</option>').join("")+
      '</select><label for="an-dutu-catalog-review">État de revue</label><select id="an-dutu-catalog-review" name="review"><option value="">Tous les états</option><option value="a-verifier"'+(options.review==="a-verifier"?' selected':'')+'>À vérifier</option><option value="revue-locale-declaree"'+(options.review==="revue-locale-declaree"?' selected':'')+'>Revue locale déclarée</option><option value="autorise-publication"'+(options.review==="autorise-publication"?' selected':'')+'>Accord de publication enregistré</option></select>'+
      '<button type="submit" class="btn-secondary">Rechercher</button><button type="button" class="btn-secondary" data-an-dutu-catalog-clear>Effacer les filtres</button></form>'+
      '<p class="setting-info" role="status" aria-live="polite">'+visible.length+' fiche(s) affichée(s) sur '+count+'. Recherche et filtres effectués sur cet appareil.</p>'+
      '<button type="button" class="btn-secondary" data-an-dutu-export-encrypted'+(count?'':' disabled')+'>Exporter une sauvegarde chiffrée</button> '+
      '<label class="btn-secondary" for="an-dutu-encrypted-import-file">Restaurer une sauvegarde chiffrée</label><input id="an-dutu-encrypted-import-file" type="file" accept="application/json,.json" hidden>'+
      '<p class="setting-info">La sauvegarde chiffrée protège les textes, les commentaires et l’historique. Choisissez une phrase secrète longue et conservez-la séparément : elle ne peut pas être récupérée.</p>'+
      '<button type="button" class="btn-secondary" data-an-dutu-export'+(count?'':' disabled')+'>Exporter mes brouillons (JSON non chiffré)</button> '+
      '<label class="btn-secondary" for="an-dutu-import-file">Restaurer une sauvegarde de brouillons (JSON)</label><input id="an-dutu-import-file" type="file" accept="application/json,.json" hidden>'+
      '<p id="an-dutu-import-status" role="status" aria-live="polite"></p>'+
      '<label><input type="checkbox" data-an-dutu-archive-consent> J’autorise l’export ou la restauration locale des médias joints à mes brouillons.</label> '+
      '<button type="button" class="btn-secondary" data-an-dutu-media-export-encrypted'+(count?'':' disabled')+'>Exporter les médias chiffrés</button> '+
      '<label class="btn-secondary" for="an-dutu-media-encrypted-import-file">Restaurer les médias chiffrés</label><input id="an-dutu-media-encrypted-import-file" type="file" accept=".tar.enc,application/octet-stream" hidden>'+
      '<p class="setting-info">Les archives chiffrées protègent aussi les photos et audios. La phrase secrète des médias est demandée séparément. L’ancien format TAR non chiffré reste disponible pour compatibilité.</p>'+
      '<button type="button" class="btn-secondary" data-an-dutu-media-export'+(count?'':' disabled')+'>Exporter les médias (TAR non chiffré)</button> '+
      '<label class="btn-secondary" for="an-dutu-media-import-file">Restaurer les médias (archive TAR)</label><input id="an-dutu-media-import-file" type="file" accept=".tar,application/x-tar" hidden>'+
      '<p id="an-dutu-media-archive-status" role="status" aria-live="polite">La sauvegarde média est séparée du JSON. Restaurez d’abord les brouillons JSON sur cet appareil.</p></div>';
    if(!count) return toolbar+'<p class="setting-info">Aucun brouillon enregistré sur cet appareil.</p>';
    if(!visible.length) return toolbar+'<p class="setting-info">Aucune mémoire ne correspond à ces filtres. Les fiches enregistrées restent intactes.</p>';
    return toolbar+'<p class="setting-info">Suivi éditorial local : les statuts ci-dessous sont des déclarations enregistrées sur cet appareil. Ils ne constituent ni une vérification indépendante ni une publication.</p><ul>'+visible.map(item=>{
      const reviewed=item.editorialReview==="revue-locale-declaree";
      const authorized=reviewed && item.publicationAuthorized===true;
      const details=[["Lieu ou communauté",item.place],["Époque ou génération",item.period],["Ingrédients et quantités",item.ingredients],["Étapes de préparation",item.preparation],["Matériaux et outils",item.materials],["Gestes et technique",item.technique],["Variantes familiales ou locales",item.variants],["Contexte de transmission",item.context]].filter(entry=>String(entry[1]||"").trim()).map(entry=>'<div><dt>'+escapeHtml(entry[0])+'</dt><dd>'+escapeHtml(entry[1])+'</dd></div>').join("");
      return '<li data-an-dutu-item="'+escapeHtml(item.id)+'"><strong>'+escapeHtml(item.title)+'</strong> — '+escapeHtml(item.category)+
      '<details class="an-dutu-memory-detail"><summary>Consulter la mémoire</summary><div class="an-dutu-memory-detail-content"><p>'+escapeHtml(item.story)+'</p><dl>'+details+'</dl></div></details>'+
      ' · Brouillon local, non publié. <span>'+(reviewed?'Revue locale déclarée':'À vérifier')+'</span> · <span>'+(authorized?'Accord explicite de publication enregistré':'Publication non autorisée')+'</span> '+
      '<button type="button" class="btn-secondary" data-an-dutu-review="'+escapeHtml(item.id)+'" data-reviewed="'+(reviewed?'true':'false')+'">'+(reviewed?'Annuler la revue locale':'Déclarer la revue locale')+'</button> '+
      (reviewed?'<button type="button" class="btn-secondary" data-an-dutu-publication="'+escapeHtml(item.id)+'" data-authorized="'+(authorized?'true':'false')+'">'+(authorized?'Retirer l’accord enregistré':'Enregistrer l’accord explicite')+'</button> ':'')+
      '<button type="button" class="btn-secondary" data-an-dutu-edit="'+escapeHtml(item.id)+'">Modifier</button> <button type="button" class="btn-secondary" data-an-dutu-delete="'+escapeHtml(item.id)+'">Supprimer</button>'+
      '<div class="an-dutu-media-tools"><label><input type="checkbox" data-an-dutu-media-consent> J’autorise le stockage local du média sélectionné pour ce brouillon.</label>'+
      '<label for="an-dutu-media-'+escapeHtml(item.id)+'">Ajouter une photo ou un témoignage audio</label>'+
      '<input id="an-dutu-media-'+escapeHtml(item.id)+'" type="file" data-an-dutu-media-file accept="image/jpeg,image/png,image/webp,audio/webm,audio/ogg,audio/mp4,audio/mpeg,audio/wav,audio/x-wav">'+
      '<p role="status" aria-live="polite" data-an-dutu-media-status>Un média maximum par fiche. Les fichiers ne sont pas inclus dans la sauvegarde JSON.</p>'+
      '<div data-an-dutu-media-preview></div><button type="button" class="btn-secondary" data-an-dutu-media-remove hidden>Supprimer le média local</button></div></li>';
    }).join("")+'</ul>';
  }

  function init(doc) {
    // Traduction des dialogues natifs (confirm/prompt) selon la langue UI courante.
    const tr = (value) => {
      const i = doc.defaultView && doc.defaultView.SoninkeI18n;
      return i && typeof i.tr === "function" ? i.tr(value) : value;
    };
    const modal=doc.getElementById("an-dutu-modal"), trigger=doc.getElementById("an-dutu-btn"), close=doc.getElementById("an-dutu-close");
    const articlesNode=doc.getElementById("an-dutu-articles"), categoriesNode=doc.getElementById("an-dutu-categories");
    const timelineNode=doc.getElementById("an-dutu-timeline");
    const contributionNode=doc.getElementById("an-dutu-contribution");
    const searchNode=doc.getElementById("an-dutu-search");
    if(!modal||!trigger||!close||!articlesNode||!categoriesNode||!timelineNode||!searchNode)return false;
    timelineNode.innerHTML=renderTimeline();
    if(contributionNode) contributionNode.innerHTML=renderContributionForm();
    let activeCategory="histoire", searchTerm="", readIds=readProgress(doc.defaultView&&doc.defaultView.localStorage);
    function updateProgress() {
      const label=doc.getElementById("an-dutu-progress-label"), bar=doc.getElementById("an-dutu-progress-bar");
      if(label)label.textContent=`${readIds.length} / ${ARTICLES.length} thèmes explorés`;
      if(bar)bar.style.width=`${ARTICLES.length?readIds.length/ARTICLES.length*100:0}%`;
    }
    function render() {
      articlesNode.innerHTML=renderArticles(activeCategory,readIds,searchTerm);
      categoriesNode.querySelectorAll("[data-an-dutu-category]").forEach(button=>{
        const selected=button.dataset.anDutuCategory===activeCategory;
        button.classList.toggle("active",selected);button.setAttribute("aria-pressed",selected?"true":"false");
      });
      updateProgress();
    }
    function open() {
      if(typeof closeAllModals==="function")closeAllModals();
      if(typeof closeSidebar==="function")closeSidebar();
      modal.classList.add("visible");modal.setAttribute("aria-hidden","false");trigger.setAttribute("aria-expanded","true");
      if(typeof syncNavActiveState==="function")syncNavActiveState();close.focus();
    }
    function dismiss() {
      modal.classList.remove("visible");modal.setAttribute("aria-hidden","true");trigger.setAttribute("aria-expanded","false");
      if(typeof syncNavActiveState==="function")syncNavActiveState();trigger.focus();
    }
    trigger.addEventListener("click",open);close.addEventListener("click",dismiss);
    modal.addEventListener("click",event=>{if(event.target===modal)dismiss();});
    modal.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&modal.classList.contains("visible")){event.preventDefault();dismiss();return;}
      if(event.key!=="Tab"||!modal.classList.contains("visible"))return;
      const focusable=[...modal.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
        .filter(node=>!node.closest("[hidden]")&&node.getAttribute("aria-hidden")!=="true");
      if(!focusable.length){event.preventDefault();close.focus();return;}
      const first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey&&doc.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&doc.activeElement===last){event.preventDefault();first.focus();}
    });
    searchNode.addEventListener("input", () => { searchTerm=searchNode.value; render(); });

    if (contributionNode) {
      const storage=doc.defaultView&&doc.defaultView.localStorage;
      const list=contributionNode.querySelector("#an-dutu-contribution-list");
      let catalogFilters={query:"",category:"",review:""};
      function renderCatalog() {
        if(!list) return;
        list.innerHTML=renderContributionList(readContributions(storage),catalogFilters);
        const reviewApi=doc.defaultView&&doc.defaultView.SoninkeAnDutuReview;
        if(reviewApi) reviewApi.mount(list,storage);
        refreshMediaRows();
      }
      if(list) renderCatalog();
      function refreshMediaRows() {
        const mediaApi=doc.defaultView && doc.defaultView.SoninkeAnDutuMedia;
        const indexedDB=doc.defaultView && doc.defaultView.indexedDB;
        if(!mediaApi || !indexedDB || !list) return;
        list.querySelectorAll("[data-an-dutu-item]").forEach(async row=>{
          const recordId=row.dataset.anDutuItem;
          const metadata=await mediaApi.getAttachment(indexedDB,recordId);
          const status=row.querySelector("[data-an-dutu-media-status]");
          const remove=row.querySelector("[data-an-dutu-media-remove]");
          if(metadata && status) {
            status.textContent=(metadata.kind==="image" ? "Photo" : "Audio") + " enregistré localement : " + metadata.name + " (" + mediaApi.formatSize(metadata.size) + "). Non transmis.";
            if(remove) remove.hidden=false;
            const preview=row.querySelector("[data-an-dutu-media-preview]");
            if(preview && metadata.blob && doc.defaultView && doc.defaultView.URL) {
              if(preview.dataset.objectUrl) doc.defaultView.URL.revokeObjectURL(preview.dataset.objectUrl);
              preview.innerHTML="";
              const objectUrl=doc.defaultView.URL.createObjectURL(metadata.blob);
              preview.dataset.objectUrl=objectUrl;
              if(metadata.kind==="image") {
                const image=doc.createElement("img"); image.src=objectUrl; image.alt="Aperçu de la photographie jointe"; image.loading="lazy"; image.style.maxWidth="100%"; image.style.maxHeight="220px"; preview.appendChild(image);
              } else {
                const audio=doc.createElement("audio"); audio.controls=true; audio.preload="none"; audio.src=objectUrl; audio.setAttribute("aria-label","Écouter le témoignage audio joint"); preview.appendChild(audio);
              }
              const download=doc.createElement("a"); download.href=objectUrl; download.download=metadata.name; download.textContent="Enregistrer une copie du média"; preview.appendChild(download);
            }
          }
        });
      }
      function updateStructuredFields() {
        const category=contributionNode.querySelector("#an-dutu-contribution-category").value;
        const recipe=contributionNode.querySelector("#an-dutu-recipe-fields");
        const knowhow=contributionNode.querySelector("#an-dutu-knowhow-fields");
        if(recipe) recipe.hidden=category!=="recette";
        if(knowhow) knowhow.hidden=!(category==="coiffure" || category==="artisanat");
      }
      updateStructuredFields();
      refreshMediaRows();
      contributionNode.addEventListener("change", async event => {
        if(event.target && event.target.matches("[data-an-dutu-media-file]")) {
          const fileInput=event.target, file=fileInput.files && fileInput.files[0], row=fileInput.closest("[data-an-dutu-item]");
          const status=row && row.querySelector("[data-an-dutu-media-status]");
          const consent=row && row.querySelector("[data-an-dutu-media-consent]");
          const mediaApi=doc.defaultView && doc.defaultView.SoninkeAnDutuMedia;
          if(!file || !row) return;
          if(!consent || !consent.checked) {
            if(status) status.textContent="Cochez d’abord le consentement spécifique au stockage local de ce média.";
            fileInput.value="";
            return;
          }
          if(!mediaApi) {
            if(status) status.textContent="Le module de stockage média n’est pas disponible. Aucun fichier n’a été enregistré.";
            fileInput.value="";
            return;
          }
          const result=await mediaApi.saveAttachment(doc.defaultView && doc.defaultView.indexedDB,row.dataset.anDutuItem,file);
          if(status) status.textContent=result.saved ? "Média enregistré sur cet appareil uniquement. Aucun transfert ni publication." : result.error;
          const remove=row.querySelector("[data-an-dutu-media-remove]");
          if(remove) remove.hidden=!result.saved;
          if(consent) consent.checked=false;
          if(result.saved) refreshMediaRows();
          fileInput.value="";
          return;
        }
        if(event.target && event.target.id === "an-dutu-contribution-category") {
          updateStructuredFields();
          return;
        }
        if(event.target && event.target.id === "an-dutu-encrypted-import-file") {
          const importInput=event.target, file=importInput.files && importInput.files[0];
          const status=contributionNode.querySelector("#an-dutu-import-status");
          const cryptoApi=doc.defaultView && doc.defaultView.SoninkeAnDutuBackupCrypto;
          if(!file) return;
          if(file.size > 2000000) { if(status) status.textContent="Fichier chiffré trop volumineux : limite de 2 Mo."; importInput.value=""; return; }
          if(!cryptoApi) { if(status) status.textContent="Le module de chiffrement est indisponible."; importInput.value=""; return; }
          const password=doc.defaultView.prompt(tr("Saisissez la phrase secrète de cette sauvegarde (12 caractères minimum)."));
          if(password===null) { importInput.value=""; return; }
          try {
            const plaintext=await cryptoApi.decryptText(await file.text(),password);
            const previewStorage={getItem:key=>key===CONTRIBUTIONS_KEY?storage.getItem(key):null,setItem:(key,value)=>{if(key===CONTRIBUTIONS_KEY)previewStorage.value=value;},removeItem:()=>{},value:null};
            const preview=importContributions(previewStorage,plaintext);
            if(preview.errors.length) throw new Error(preview.errors.join(" "));
            const previewMessage="Aperçu de la sauvegarde chiffrée\n"+preview.imported+" nouvelle(s) fiche(s)\n"+preview.skipped+" entrée(s) ignorée(s) ou doublon(s)\n\nAucun contenu ne sera publié. Confirmer la restauration locale ?";
            if(status) status.textContent=previewMessage.replace(/\n/g," · ");
            if(!doc.defaultView.confirm(tr(previewMessage))) { if(status) status.textContent="Restauration annulée. Aucune donnée modifiée."; importInput.value=""; return; }
            const result=importContributions(storage,plaintext);
            if(status) status.textContent=result.errors.length ? result.errors.join(" ") :
              result.imported+" brouillon(s) restauré(s) ; "+result.skipped+" entrée(s) ignorée(s). Tout reste local et non publié.";
            if(!result.errors.length) renderCatalog();
          } catch(error) { if(status) status.textContent=error.message || "Déchiffrement impossible. Aucun brouillon n’a été importé."; }
          importInput.value=""; return;
        }
        if(event.target && event.target.id === "an-dutu-media-encrypted-import-file") {
          const importInput=event.target, file=importInput.files && importInput.files[0];
          const status=contributionNode.querySelector("#an-dutu-media-archive-status");
          const consent=contributionNode.querySelector("[data-an-dutu-archive-consent]");
          const archiveApi=doc.defaultView && doc.defaultView.SoninkeAnDutuMediaArchive;
          const cryptoApi=doc.defaultView && doc.defaultView.SoninkeAnDutuBackupCrypto;
          if(!file) return;
          const maxEncryptedSize=150*1024*1024+64;
          if(file.size>maxEncryptedSize) { if(status) status.textContent="Archive chiffrée trop volumineuse : limite de 150 Mo."; importInput.value=""; if(consent) consent.checked=false; return; }
          if(!consent || !consent.checked) { if(status) status.textContent="Confirmez d’abord le consentement spécifique à la restauration locale des médias."; importInput.value=""; return; }
          if(!archiveApi || !cryptoApi) { if(status) status.textContent="Les modules de restauration ou de chiffrement sont indisponibles."; importInput.value=""; consent.checked=false; return; }
          const password=doc.defaultView.prompt(tr("Saisissez la phrase secrète de cette archive média chiffrée (12 caractères minimum)."));
          if(password===null) { importInput.value=""; consent.checked=false; return; }
          try {
            const encryptedBytes=await file.arrayBuffer();
            const archiveBytes=await cryptoApi.decryptBytes(encryptedBytes,password);
            const entries=archiveApi.parseArchive(archiveBytes);
            const known=new Set(readContributions(storage).map(record=>record.id));
            const orphaned=entries.filter(entry=>!known.has(entry.recordId)).length;
            if(orphaned) throw new Error("Aperçu impossible : "+orphaned+" média(s) sans fiche correspondante. Restaurez d’abord les brouillons.");
            const previewMessage="Aperçu de l’archive média chiffrée\n"+entries.length+" média(s) à restaurer\nToutes les associations avec les fiches locales sont présentes.\n\nConfirmer la restauration locale ? Aucun envoi ni publication.";
            if(status) status.textContent=previewMessage.replace(/\n/g," · ");
            if(!doc.defaultView.confirm(tr(previewMessage))) { if(status) status.textContent="Restauration annulée. Aucun média modifié."; consent.checked=false; importInput.value=""; return; }
            const result=await archiveApi.restoreToStorage(indexedDB,archiveBytes,readContributions(storage));
            if(status) status.textContent=result.error || result.restored+" média(s) restauré(s) localement depuis l’archive chiffrée. Aucun envoi ni publication.";
            if(!result.error) refreshMediaRows();
          } catch(error) { if(status) status.textContent=error.message || "Déchiffrement ou restauration impossible. Aucun média n’a été importé."; }
          consent.checked=false; importInput.value=""; return;
        }
        if(event.target && event.target.id === "an-dutu-media-import-file") {
          const importInput=event.target, file=importInput.files && importInput.files[0];
          const status=contributionNode.querySelector("#an-dutu-media-archive-status");
          const consent=contributionNode.querySelector("[data-an-dutu-archive-consent]");
          const archiveApi=doc.defaultView && doc.defaultView.SoninkeAnDutuMediaArchive;
          if(!file) return;
          if(!consent || !consent.checked) { if(status) status.textContent="Confirmez d’abord le consentement spécifique à la restauration locale des médias."; importInput.value=""; return; }
          if(file.size > 150 * 1024 * 1024) { if(status) status.textContent="Archive trop volumineuse : limite de 150 Mo."; importInput.value=""; consent.checked=false; return; }
          if(!archiveApi) { if(status) status.textContent="Le module d’archive média est indisponible."; importInput.value=""; consent.checked=false; return; }
          try {
            const archiveBytes=await file.arrayBuffer();
            const entries=archiveApi.parseArchive(archiveBytes);
            const known=new Set(readContributions(storage).map(record=>record.id));
            const orphaned=entries.filter(entry=>!known.has(entry.recordId)).length;
            if(orphaned) throw new Error("Aperçu impossible : "+orphaned+" média(s) sans fiche correspondante. Restaurez d’abord les brouillons.");
            const previewMessage="Aperçu de l’archive TAR historique (non chiffrée)\n"+entries.length+" média(s) à restaurer\nToutes les associations avec les fiches locales sont présentes.\n\nConfirmer la restauration locale ?";
            if(status) status.textContent=previewMessage.replace(/\n/g," · ");
            if(!doc.defaultView.confirm(tr(previewMessage))) { if(status) status.textContent="Restauration annulée. Aucun média modifié."; consent.checked=false; importInput.value=""; return; }
            const result=await archiveApi.restoreToStorage(indexedDB,archiveBytes,readContributions(storage));
            if(status) status.textContent=result.error || result.restored + " média(s) restauré(s) localement. Aucun envoi ni publication.";
            if(!result.error) refreshMediaRows();
          } catch(error) { if(status) status.textContent=error.message || "Archive illisible. Aucun média n’a été restauré."; }
          consent.checked=false; importInput.value=""; return;
        }
        if(!event.target || event.target.id !== "an-dutu-import-file") return;
        const importInput=event.target, file=importInput.files && importInput.files[0];
        const status=contributionNode.querySelector("#an-dutu-import-status");
        if(!file) return;
        if(file.size > 1000000) {
          if(status) status.textContent="Fichier trop volumineux : limite de 1 Mo.";
          importInput.value="";
          return;
        }
        try {
          const payload=await file.text();
          const previewStorage={getItem:key=>key===CONTRIBUTIONS_KEY?storage.getItem(key):null,setItem:(key,value)=>{if(key===CONTRIBUTIONS_KEY)previewStorage.value=value;},removeItem:()=>{},value:null};
          const preview=importContributions(previewStorage,payload);
          if(preview.errors.length) throw new Error(preview.errors.join(" "));
          const previewMessage="Aperçu de la sauvegarde JSON\n"+preview.imported+" nouvelle(s) fiche(s)\n"+preview.skipped+" entrée(s) ignorée(s) ou doublon(s)\n\nLes fiches resteront en brouillon non publié. Confirmer la restauration locale ?";
          if(status) status.textContent=previewMessage.replace(/\n/g," · ");
          if(!doc.defaultView.confirm(tr(previewMessage))) { if(status) status.textContent="Restauration annulée. Aucune donnée modifiée."; importInput.value=""; return; }
          const result=importContributions(storage,payload);
          const restoreMessage=result.errors.length ? result.errors.join(" ") :
            result.imported + " brouillon(s) restauré(s) ; " + result.skipped + " ignoré(s). Tout reste local et non publié.";
          if(list) renderCatalog();
          const refreshedStatus=contributionNode.querySelector("#an-dutu-import-status");
          if(refreshedStatus) refreshedStatus.textContent=restoreMessage;
        } catch(error) {
          if(status) status.textContent=error.message || "Lecture impossible. La sauvegarde n'a pas été modifiée.";
        }
        importInput.value="";
      });
      contributionNode.addEventListener("click",async event=>{
        const reviewSave=event.target.closest("[data-review-status-save]");
        if(reviewSave) {
          const reviewApi=doc.defaultView&&doc.defaultView.SoninkeAnDutuReview,id=reviewSave.dataset.reviewStatusSave;
          const row=reviewSave.closest("[data-review-record]");
          const statusSelect=row&&row.querySelector("[data-review-status]");
          const note=row&&row.querySelector("[data-review-note]");
          const result=reviewApi&&reviewApi.setStatus(storage,id,statusSelect&&statusSelect.value,"Relecteur local",note&&note.value);
          if(result&&result.saved) renderCatalog();
          return;
        }
        const clearCatalog=event.target.closest("[data-an-dutu-catalog-clear]");
        if(clearCatalog) { catalogFilters={query:"",category:"",review:""}; renderCatalog(); return; }
        const reviewButton=event.target.closest("[data-an-dutu-review]");
        const publicationButton=event.target.closest("[data-an-dutu-publication]");
        if(reviewButton || publicationButton){
          const id=(reviewButton || publicationButton).dataset[reviewButton ? "anDutuReview" : "anDutuPublication"];
          const current=readContributions(storage).find(item=>item.id===id);
          if(!current)return;
          const reviewed=reviewButton ? reviewButton.dataset.reviewed!=="true" : current.editorialReview==="revue-locale-declaree";
          const publicationAuthorized=reviewButton && !reviewed ? false : publicationButton ? publicationButton.dataset.authorized!=="true" : current.publicationAuthorized===true;
          const result=setEditorialReview(storage,id,{reviewed,publicationAuthorized});
          const reviewApi=doc.defaultView&&doc.defaultView.SoninkeAnDutuReview;
          if(result.updated&&reviewApi) reviewApi.setStatus(storage,id,reviewed?"revue-locale-declaree":"a-verifier","Relecteur local","État synchronisé avec le suivi éditorial de la fiche.");
          const status=contributionNode.querySelector("#an-dutu-contribution-status");
          if(status)status.textContent=result.updated ? "Suivi éditorial local mis à jour. Aucun contenu n’a été publié." : result.errors.join(" ");
          if(result.updated && list)renderCatalog();
          return;
        }

        const encryptedMediaExportButton=event.target.closest("[data-an-dutu-media-export-encrypted]");
        if(encryptedMediaExportButton) {
          const consent=contributionNode.querySelector("[data-an-dutu-archive-consent]");
          const status=contributionNode.querySelector("#an-dutu-media-archive-status");
          const archiveApi=doc.defaultView && doc.defaultView.SoninkeAnDutuMediaArchive;
          const cryptoApi=doc.defaultView && doc.defaultView.SoninkeAnDutuBackupCrypto;
          if(!consent || !consent.checked) { if(status) status.textContent="Confirmez d’abord le consentement spécifique à l’export local des médias."; return; }
          if(!archiveApi || !cryptoApi) { if(status) status.textContent="Les modules d’archive ou de chiffrement sont indisponibles."; consent.checked=false; return; }
          const password=doc.defaultView.prompt(tr("Créez une phrase secrète de 12 caractères minimum pour cette archive média."));
          if(password===null) { consent.checked=false; return; }
          const confirmation=doc.defaultView.prompt(tr("Confirmez la phrase secrète de l’archive média."));
          if(confirmation===null) { consent.checked=false; return; }
          if(password!==confirmation) { if(status) status.textContent="Les deux phrases secrètes ne correspondent pas. Aucun fichier créé."; consent.checked=false; return; }
          try {
            const archiveBlob=await archiveApi.exportFromStorage(indexedDB,readContributions(storage));
            const encryptedBytes=await cryptoApi.encryptBytes(await archiveBlob.arrayBuffer(),password);
            const blob=new Blob([encryptedBytes],{type:"application/octet-stream"});
            const url=doc.defaultView.URL.createObjectURL(blob),link=doc.createElement("a");
            link.href=url;link.download="an-dutu-medias-locaux.tar.enc";link.click();doc.defaultView.URL.revokeObjectURL(url);
            if(status) status.textContent="Archive média chiffrée créée localement. Conservez sa phrase secrète séparément : elle ne peut pas être récupérée.";
          } catch(error) { if(status) status.textContent=error.message || "Chiffrement ou export local impossible."; }
          consent.checked=false; return;
        }
        const mediaExportButton=event.target.closest("[data-an-dutu-media-export]");
        if(mediaExportButton) {
          const consent=contributionNode.querySelector("[data-an-dutu-archive-consent]");
          const status=contributionNode.querySelector("#an-dutu-media-archive-status");
          const archiveApi=doc.defaultView && doc.defaultView.SoninkeAnDutuMediaArchive;
          if(!consent || !consent.checked) { if(status) status.textContent="Confirmez d’abord le consentement spécifique à l’export local des médias."; return; }
          if(!archiveApi) { if(status) status.textContent="Le module d’archive média est indisponible."; consent.checked=false; return; }
          try {
            const blob=await archiveApi.exportFromStorage(indexedDB,readContributions(storage));
            const url=doc.defaultView.URL.createObjectURL(blob),link=doc.createElement("a");
            link.href=url;link.download="an-dutu-medias-locaux.tar";link.click();
            doc.defaultView.URL.revokeObjectURL(url);
            if(status) status.textContent="Archive TAR non chiffrée créée sur cet appareil. Préférez l’export média chiffré pour protéger les fichiers.";
          } catch(error) { if(status) status.textContent=error.message || "Export local impossible."; }
          consent.checked=false; return;
        }
        const encryptedExportButton=event.target.closest("[data-an-dutu-export-encrypted]");
        if(encryptedExportButton) {
          const cryptoApi=doc.defaultView && doc.defaultView.SoninkeAnDutuBackupCrypto;
          const status=contributionNode.querySelector("#an-dutu-import-status");
          if(!cryptoApi) { if(status) status.textContent="Le module de chiffrement est indisponible."; return; }
          const password=doc.defaultView.prompt(tr("Créez une phrase secrète de 12 caractères minimum. Elle sera nécessaire pour restaurer la sauvegarde."));
          if(password===null) return;
          const confirmation=doc.defaultView.prompt(tr("Confirmez la phrase secrète."));
          if(confirmation===null) return;
          if(password!==confirmation) { if(status) status.textContent="Les deux phrases secrètes ne correspondent pas. Aucun fichier créé."; return; }
          try {
            const payload=exportContributions(readContributions(storage),storage);
            const encrypted=await cryptoApi.encryptText(payload,password);
            const blob=new Blob([encrypted],{type:"application/json;charset=utf-8"});
            const url=doc.defaultView.URL.createObjectURL(blob),link=doc.createElement("a");
            link.href=url;link.download="an-dutu-sauvegarde-chiffree.json";link.click();doc.defaultView.URL.revokeObjectURL(url);
            if(status) status.textContent="Sauvegarde chiffrée créée localement. Gardez votre phrase secrète : elle ne peut pas être réinitialisée.";
          } catch(error) { if(status) status.textContent=error.message || "Chiffrement impossible. Aucun fichier créé."; }
          return;
        }
        const exportButton=event.target.closest("[data-an-dutu-export]");
        if(exportButton){
          const payload=exportContributions(readContributions(storage),storage);
          const blob=new Blob([payload],{type:"application/json;charset=utf-8"});
          const url=URL.createObjectURL(blob),link=doc.createElement("a");
          link.href=url;link.download="an-dutu-brouillons-locaux.json";link.click();URL.revokeObjectURL(url);
          return;
        }
        const editButton=event.target.closest("[data-an-dutu-edit]");
        if(editButton){
          const record=readContributions(storage).find(item=>item.id===editButton.dataset.anDutuEdit);
          if(!record)return;
          contributionNode.querySelector("#an-dutu-contribution-edit-id").value=record.id;
          contributionNode.querySelector("#an-dutu-contribution-category").value=record.category;
          updateStructuredFields();
          contributionNode.querySelector("#an-dutu-contribution-title").value=record.title;
          contributionNode.querySelector("#an-dutu-contribution-place").value=record.place;
          contributionNode.querySelector("#an-dutu-contribution-period").value=record.period;
          contributionNode.querySelector("#an-dutu-contribution-story").value=record.story;
          contributionNode.querySelector("#an-dutu-ingredients").value=record.ingredients || "";
          contributionNode.querySelector("#an-dutu-preparation").value=record.preparation || "";
          contributionNode.querySelector("#an-dutu-materials").value=record.materials || "";
          contributionNode.querySelector("#an-dutu-technique").value=record.technique || "";
          contributionNode.querySelector("#an-dutu-recipe-variants").value=record.category === "recette" ? (record.variants || "") : "";
          contributionNode.querySelector("#an-dutu-knowhow-variants").value=record.category !== "recette" ? (record.variants || "") : "";
          contributionNode.querySelector("#an-dutu-context").value=record.context || "";
          contributionNode.querySelector("#an-dutu-contribution-consent").checked=record.consent;
          contributionNode.querySelector("#an-dutu-publication-consent").checked=record.publicationConsent;
          contributionNode.querySelector("#an-dutu-contribution-title").focus();
          return;
        }
        const mediaRemove=event.target.closest("[data-an-dutu-media-remove]");
        if(mediaRemove) {
          const row=mediaRemove.closest("[data-an-dutu-item]");
          const mediaApi=doc.defaultView && doc.defaultView.SoninkeAnDutuMedia;
          if(row && mediaApi) {
            const result=await mediaApi.deleteAttachment(doc.defaultView && doc.defaultView.indexedDB,row.dataset.anDutuItem);
            const status=row.querySelector("[data-an-dutu-media-status]");
            if(status) status.textContent=result.deleted ? "Média supprimé de cet appareil." : (result.error || "Suppression impossible.");
            if(result.deleted) {
              mediaRemove.hidden=true;
              const preview=row.querySelector("[data-an-dutu-media-preview]");
              if(preview) {
                if(preview.dataset.objectUrl && doc.defaultView && doc.defaultView.URL) doc.defaultView.URL.revokeObjectURL(preview.dataset.objectUrl);
                preview.dataset.objectUrl="";
                preview.innerHTML="";
              }
            }
          }
          return;
        }
        const deleteButton=event.target.closest("[data-an-dutu-delete]");
        if(deleteButton){
          const id=deleteButton.dataset.anDutuDelete;
          const mediaApi=doc.defaultView && doc.defaultView.SoninkeAnDutuMedia;
          if(mediaApi) await mediaApi.deleteAttachment(doc.defaultView && doc.defaultView.indexedDB,id);
          const result=deleteContribution(storage,id);
          if(result.deleted) {
            const reviewApi=doc.defaultView&&doc.defaultView.SoninkeAnDutuReview;
            if(reviewApi) reviewApi.deleteRecordData(storage,id);
            if(list) renderCatalog();
          }
        }
      });
      contributionNode.addEventListener("input",event=>{
        if(!event.target || !["an-dutu-contribution-title","an-dutu-contribution-story","an-dutu-contribution-place","an-dutu-contribution-period"].includes(event.target.id)) return;
        const privacyNode=contributionNode.querySelector("#an-dutu-privacy-status");
        const value={title:contributionNode.querySelector("#an-dutu-contribution-title").value,story:contributionNode.querySelector("#an-dutu-contribution-story").value,place:contributionNode.querySelector("#an-dutu-contribution-place").value,period:contributionNode.querySelector("#an-dutu-contribution-period").value};
        const scan=scanContributionPrivacy(value);
        if(privacyNode) privacyNode.textContent=scan.hasPotentialPersonalData ? "Attention : ce brouillon semble contenir " + scan.findings.join(", ") + ". Vérifiez et retirez ces informations si elles ne sont pas indispensables. Le contrôle reste sur cet appareil." : "Vérification locale : aucune coordonnée personnelle évidente détectée. Cela ne garantit pas l’absence de données sensibles.";
      });
      contributionNode.addEventListener("submit",event=>{
        if(event.target.matches("[data-review-comment]")) {
          event.preventDefault();
          const reviewApi=doc.defaultView&&doc.defaultView.SoninkeAnDutuReview;
          const form=event.target,id=form.dataset.reviewComment;
          const result=reviewApi&&reviewApi.addComment(storage,id,{category:form.elements.namedItem("category").value,author:form.elements.namedItem("author").value,text:form.elements.namedItem("text").value});
          const status=form.querySelector('[role="status"]');
          if(status) status.textContent=result&&result.saved?"Commentaire conservé localement.":(result&&result.error||"Module de revue indisponible.");
          if(result&&result.saved) renderCatalog();
          return;
        }
        if(event.target.matches("[data-an-dutu-catalog-filter]")) {
          event.preventDefault();
          const form=event.target;
          catalogFilters={query:form.elements.namedItem("query").value.slice(0,120),category:form.elements.namedItem("category").value,review:form.elements.namedItem("review").value};
          renderCatalog();
          return;
        }
        if(event.target.id!=="an-dutu-contribution-form") return;
        event.preventDefault();
        const value={
          category:contributionNode.querySelector("#an-dutu-contribution-category").value,
          title:contributionNode.querySelector("#an-dutu-contribution-title").value,
          place:contributionNode.querySelector("#an-dutu-contribution-place").value,
          period:contributionNode.querySelector("#an-dutu-contribution-period").value,
          story:contributionNode.querySelector("#an-dutu-contribution-story").value,
          ingredients:contributionNode.querySelector("#an-dutu-ingredients").value,
          preparation:contributionNode.querySelector("#an-dutu-preparation").value,
          materials:contributionNode.querySelector("#an-dutu-materials").value,
          technique:contributionNode.querySelector("#an-dutu-technique").value,
          variants:contributionNode.querySelector("#an-dutu-contribution-category").value === "recette"
            ? contributionNode.querySelector("#an-dutu-recipe-variants").value
            : contributionNode.querySelector("#an-dutu-knowhow-variants").value,
          context:contributionNode.querySelector("#an-dutu-context").value,
          consent:contributionNode.querySelector("#an-dutu-contribution-consent").checked,
          publicationConsent:contributionNode.querySelector("#an-dutu-publication-consent").checked
        };
        const editId=contributionNode.querySelector("#an-dutu-contribution-edit-id").value;
        const previousRecord=editId?readContributions(storage).find(item=>item.id===editId):null;
        const result=editId ? updateContribution(storage,editId,value) : saveContribution(storage,value);
        const success=editId ? result.updated : result.saved;
        const reviewApi=doc.defaultView&&doc.defaultView.SoninkeAnDutuReview;
        if(success&&reviewApi) {
          if(previousRecord) reviewApi.recordVersion(storage,editId,previousRecord,"Contributeur local");
          reviewApi.recordVersion(storage,result.record.id,result.record,"Contributeur local");
          reviewApi.setStatus(storage,result.record.id,"a-verifier","Système local",editId?"Contenu modifié : la revue précédente doit être reprise.":"Nouvelle fiche à vérifier.");
        }
        const status=contributionNode.querySelector("#an-dutu-contribution-status");
        if(status) status.textContent=success ? (editId ? "Brouillon modifié sur cet appareil. Il reste non publié." : "Brouillon enregistré sur cet appareil. Il n’a pas été transmis ni publié.") : result.errors.join(" ");
        if(success){event.target.reset();contributionNode.querySelector("#an-dutu-contribution-edit-id").value="";updateStructuredFields();if(list)renderCatalog();}
      });
    }

    categoriesNode.addEventListener("click",event=>{
      const button=event.target.closest("[data-an-dutu-category]");
      if(!button||!CATEGORIES.some(category=>category.id===button.dataset.anDutuCategory))return;
      activeCategory=button.dataset.anDutuCategory;render();
    });
    articlesNode.addEventListener("click",event=>{
      const contributeButton=event.target.closest("[data-an-dutu-contribute]");
      if(contributeButton){
        const article=getArticle(contributeButton.dataset.anDutuContribute);
        if(article && typeof globalThis.SoninkeGPTOpenCommunityContribution==="function"){
          globalThis.SoninkeGPTOpenCommunityContribution({
            type:contributeButton.dataset.anDutuContributionType || "history",
            subject:article.title,
            relatedDossier:"An Dutu / "+article.id
          });
        }
        return;
      }
      const button=event.target.closest("[data-an-dutu-read]");if(!button)return;
      const id=button.dataset.anDutuRead;
      readIds=readIds.includes(id)?readIds.filter(value=>value!==id):[...readIds,id];
      readIds=saveProgress(doc.defaultView&&doc.defaultView.localStorage,readIds);render();
    });
    render();return true;
  }
  return {PROGRESS_KEY,CONTRIBUTIONS_KEY,CONTRIBUTION_CATEGORIES,CATEGORIES,TIMELINE,ARTICLES,normalizeSearch,getArticles,getArticle,filterContributionRecords,readProgress,saveProgress,sanitizeContribution,validateContribution,readContributions,saveContribution,updateContribution,deleteContribution,exportContributions,importContributions,renderContributionForm,renderContributionList,scanContributionPrivacy,setEditorialReview,renderArticles,renderTimeline,init};
});
