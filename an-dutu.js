(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SoninkeAnDutu = api;
  if (typeof document !== "undefined") api.init(document);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const PROGRESS_KEY = "soninkegpt.anDutu.read.v1";
  const CATEGORIES = [
    { id:"histoire", label:"Histoire" }, { id:"memoire", label:"Mémoire orale" },
    { id:"culture", label:"Culture & traditions" }, { id:"aujourdhui", label:"Aujourd'hui" }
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
    ]}
  ];
  function getArticles(category) { return ARTICLES.filter(article => !category || article.category === category); }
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
  function renderArticles(category, readIds) {
    const read=new Set(Array.isArray(readIds)?readIds:[]);
    return getArticles(category).map(article=>{
      const done=read.has(article.id), paragraphs=article.paragraphs.map(p=>`<p>${escapeHtml(p)}</p>`).join("");
      return `<article class="an-dutu-article${done?" is-read":""}"><span class="an-dutu-status">${escapeHtml(article.status)}</span><h4>${escapeHtml(article.title)}</h4>${paragraphs}<button type="button" class="an-dutu-read" data-an-dutu-read="${escapeHtml(article.id)}" aria-pressed="${done}">${done?"Thème exploré ✓":"Marquer comme exploré"}</button></article>`;
    }).join("");
  }
  function init(doc) {
    const modal=doc.getElementById("an-dutu-modal"), trigger=doc.getElementById("an-dutu-btn"), close=doc.getElementById("an-dutu-close");
    const articlesNode=doc.getElementById("an-dutu-articles"), categoriesNode=doc.getElementById("an-dutu-categories");
    if(!modal||!trigger||!close||!articlesNode||!categoriesNode)return false;
    let activeCategory="histoire", readIds=readProgress(doc.defaultView&&doc.defaultView.localStorage);
    function updateProgress() {
      const label=doc.getElementById("an-dutu-progress-label"), bar=doc.getElementById("an-dutu-progress-bar");
      if(label)label.textContent=`${readIds.length} / ${ARTICLES.length} thèmes explorés`;
      if(bar)bar.style.width=`${ARTICLES.length?readIds.length/ARTICLES.length*100:0}%`;
    }
    function render() {
      articlesNode.innerHTML=renderArticles(activeCategory,readIds);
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
    doc.addEventListener("keydown",event=>{if(event.key==="Escape"&&modal.classList.contains("visible")){modal.setAttribute("aria-hidden","true");trigger.setAttribute("aria-expanded","false");}});
    categoriesNode.addEventListener("click",event=>{
      const button=event.target.closest("[data-an-dutu-category]");
      if(!button||!CATEGORIES.some(category=>category.id===button.dataset.anDutuCategory))return;
      activeCategory=button.dataset.anDutuCategory;render();
    });
    articlesNode.addEventListener("click",event=>{
      const button=event.target.closest("[data-an-dutu-read]");if(!button)return;
      const id=button.dataset.anDutuRead;
      readIds=readIds.includes(id)?readIds.filter(value=>value!==id):[...readIds,id];
      readIds=saveProgress(doc.defaultView&&doc.defaultView.localStorage,readIds);render();
    });
    render();return true;
  }
  return {PROGRESS_KEY,CATEGORIES,ARTICLES,getArticles,getArticle,readProgress,saveProgress,renderArticles,init};
});
