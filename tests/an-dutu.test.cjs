"use strict";
const assert = require("node:assert/strict");
const anDutu = require("../an-dutu.js");
const media = require("../an-dutu-media.js");
const archive = require("../an-dutu-media-archive.js");
const review = require("../an-dutu-review.js");
const backupCrypto = require("../an-dutu-backup-crypto.js");
const { webcrypto } = require("node:crypto");
globalThis.SoninkeAnDutuReview = review;
globalThis.SoninkeAnDutuMedia = media;
assert.equal(media.validateMediaFile({type:"image/jpeg",size:1024,slice(){}}).valid,true);
assert.equal(media.matchesSignature("image/jpeg", Uint8Array.from([0xff,0xd8,0xff,0xe0])), true);
assert.equal(media.matchesSignature("image/png", Uint8Array.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])), true);
assert.equal(media.matchesSignature("image/webp", Uint8Array.from([0x52,0x49,0x46,0x46,0,0,0,0,0x57,0x45,0x42,0x50])), true);
assert.equal(media.matchesSignature("audio/wav", Uint8Array.from([0x52,0x49,0x46,0x46,0,0,0,0,0x57,0x41,0x56,0x45])), true);
assert.equal(media.matchesSignature("audio/ogg", Uint8Array.from([0x4f,0x67,0x67,0x53])), true);
assert.equal(media.matchesSignature("audio/webm", Uint8Array.from([0x1a,0x45,0xdf,0xa3])), true);
assert.equal(media.matchesSignature("audio/mp4", Uint8Array.from([0,0,0,0,0x66,0x74,0x79,0x70])), true);
assert.equal(media.matchesSignature("audio/mpeg", Uint8Array.from([0x49,0x44,0x33,0,0])), true);
assert.equal(media.matchesSignature("audio/mpeg", Uint8Array.from([0xff,0xfb,0x90,0x64])), true);
assert.equal(media.matchesSignature("audio/ogg", Uint8Array.from([0x52,0x49,0x46,0x46])), false);
assert.equal(media.matchesSignature("image/jpeg", Uint8Array.from([0x89,0x50,0x4e,0x47])), false);
assert.equal(media.validateMediaFile({type:"image/svg+xml",size:1024,slice(){}}).valid,false);
assert.equal(media.validateMediaFile({type:"application/javascript",size:100,slice(){}}).valid,false);
assert.equal(media.validateMediaFile({type:"image/png",size:media.MAX_IMAGE_BYTES+1,slice(){}}).valid,false);
assert.equal(media.validateMediaFile({type:"audio/wav",size:media.MAX_AUDIO_BYTES+1,slice(){}}).valid,false);
assert.equal(media.validateMediaFile({type:"audio/webm",size:2048,slice(){}}).kind,"audio");
assert.equal(media.validateMediaFile({type:"image/webp",size:0,slice(){}}).valid,false);
assert.equal(media.validateMediaFile(null).valid,false);
assert.equal(media.formatSize(2048),"2 Ko");
assert.equal(media.formatSize(1048576),"1.0 Mo");

assert.equal(anDutu.CATEGORIES.length, 4);
assert.equal(anDutu.ARTICLES.length, 11);
assert.equal(anDutu.TIMELINE.length, 7);
assert.equal(anDutu.normalizeSearch("  Tresses   ancestrales  "), "tresses ancestrales");
assert.equal(anDutu.getArticles("histoire", "Assouan").length, 1);
assert.equal(anDutu.getArticles(null, "tresses").length, 1);
assert.equal(anDutu.getArticles(null, "aucun-resultat").length, 0);
assert.match(anDutu.renderArticles("histoire", [], "Assouan"), /Assouan/);
assert.match(anDutu.renderArticles("histoire", [], "aucun-resultat"), /Aucun thème ne correspond/);
assert.equal(anDutu.getArticles("histoire").length, 5);
assert.equal(anDutu.getArticles("culture").length, 4);
assert.equal(anDutu.getArticles("memoire").length, 1);
assert.equal(anDutu.getArticles("aujourdhui").length, 1);
assert.equal(anDutu.getArticle("assouan-nubie").status, "Tradition orale et question historique");
assert.match(anDutu.getArticle("assouan-nubie").paragraphs.join(" "), /ne démontrent pas une filiation directe/i);
assert.match(anDutu.getArticle("wagadu-ghana").paragraphs.join(" "), /restent discutées/i);
assert.match(anDutu.getArticle("dhar-tichitt").paragraphs.join(" "), /ne peut toutefois pas être affirmée/i);
assert.match(anDutu.getArticle("sources-memoires").paragraphs.join(" "), /IXe siècle/i);
assert.match(anDutu.getArticle("tresses").paragraphs.join(" "), /ne doit pas être présentée comme universelle/i);
assert.match(anDutu.getArticle("alimentation").paragraphs.join(" "), /ont évolué/i);
assert.equal(anDutu.getArticle("not-found"), null);
assert.equal(anDutu.getArticle("diadie-sira-gambere").category, "culture");
assert.match(anDutu.getArticle("diadie-sira-gambere").paragraphs.join(" "), /Demba Fadiga/);
assert.match(anDutu.getArticle("diadie-sira-gambere").paragraphs.join(" "), /ne doivent donc pas être confondues/i);
assert.match(anDutu.renderArticles("culture", [], "Diadié Sira"), /data-an-dutu-contribute="diadie-sira-gambere"/);
assert.match(anDutu.renderArticles("culture", [], "Diadié Sira"), /Vous avez des informations à ajouter/);
assert.match(anDutu.renderTimeline(), /Assouan/);
assert.match(anDutu.renderTimeline(), /IXe siècle/);
assert.doesNotMatch(anDutu.renderTimeline(), /https?:\/\//);

const storage = { value: null, getItem() { return this.value; }, setItem(_key, value) { this.value = value; } };
assert.deepEqual(anDutu.readProgress(storage), []);
assert.deepEqual(anDutu.saveProgress(storage, ["wagadu-ghana", "wagadu-ghana", "unknown"]), ["wagadu-ghana"]);
assert.deepEqual(anDutu.readProgress(storage), ["wagadu-ghana"]);
assert.match(anDutu.renderArticles("histoire", ["wagadu-ghana"]), /aria-pressed="true"/);
assert.match(anDutu.renderArticles("culture", []), /Tresses ancestrales/);
assert.doesNotMatch(anDutu.renderArticles("histoire", []), /https?:\/\//,
  "Les références et URL ne doivent pas apparaître dans l'interface publique");
const validMemory = { category:"recette", title:"La recette de grand-mère", story:"Dans notre famille, cette recette se préparait lors des grandes réunions et se transmettait oralement.", place:"Gidimaxa", period:"Souvenir de mon enfance", consent:true, publicationConsent:false };
assert.equal(anDutu.validateContribution(validMemory).valid, true);
const recipeMemory = {...validMemory, ingredients:"Mil, eau, sel", preparation:"Faire cuire doucement puis servir.", variants:"Certaines familles ajoutent leur propre sauce."};
const sanitizedRecipe = anDutu.sanitizeContribution(recipeMemory);
assert.equal(sanitizedRecipe.ingredients, "Mil, eau, sel");
assert.equal(sanitizedRecipe.preparation, "Faire cuire doucement puis servir.");
assert.equal(anDutu.sanitizeContribution({...recipeMemory, ingredients:"x".repeat(2000)}).ingredients.length, 1500);
const craftMemory = {...validMemory, category:"artisanat", materials:"Fibres naturelles, outils", technique:"Préparer les fibres puis tresser."};
assert.equal(anDutu.validateContribution(craftMemory).valid, true);
assert.equal(anDutu.validateContribution({...validMemory, consent:false}).valid, false);
assert.equal(anDutu.validateContribution({...validMemory, story:"trop court"}).valid, false);
assert.equal(anDutu.validateContribution({...validMemory, category:"inventé"}).valid, false);
assert.deepEqual(anDutu.scanContributionPrivacy("Un récit sans coordonnées personnelles."), {hasPotentialPersonalData:false,findings:[]});
assert.deepEqual(anDutu.scanContributionPrivacy({story:"Contact : personne@example.org"}).findings, ["adresse e-mail"]);
assert.deepEqual(anDutu.scanContributionPrivacy({story:"Voir https://example.org/album"}).findings, ["lien web"]);
assert.deepEqual(anDutu.scanContributionPrivacy({story:"Téléphone : +221 77 123 45 67"}).findings, ["numéro de téléphone possible"]);
assert.equal(anDutu.scanContributionPrivacy({story:"Contact personne@example.org"}).hasPotentialPersonalData, true);
assert.doesNotMatch(anDutu.renderContributionForm(), /personne@example\.org|https:\/\//, "Le formulaire ne doit contenir aucune donnée personnelle ni URL de contrôle");
const memoryStorage = { data:new Map(), getItem(key){return this.data.has(key)?this.data.get(key):null;}, setItem(key,value){this.data.set(key,value);}, removeItem(key){this.data.delete(key);} };
assert.equal(anDutu.saveContribution(memoryStorage,validMemory).saved,true);
assert.equal(anDutu.readContributions(memoryStorage).length,1);
assert.equal(anDutu.readContributions(memoryStorage)[0].publicationConsent,false);
const firstRecord = anDutu.readContributions(memoryStorage)[0];
assert.equal(firstRecord.editorialReview, "a-verifier");
assert.equal(firstRecord.publicationAuthorized, false);
assert.equal(anDutu.setEditorialReview(memoryStorage, firstRecord.id, {reviewed:false,publicationAuthorized:true}).updated, false, "L’accord ne peut être enregistré avant la revue locale.");
const reviewed = anDutu.setEditorialReview(memoryStorage, firstRecord.id, {reviewed:true,publicationAuthorized:false});
assert.equal(reviewed.updated, true);
assert.equal(reviewed.record.editorialReview, "revue-locale-declaree");
assert.equal(reviewed.record.publicationAuthorized, false);
const authorized = anDutu.setEditorialReview(memoryStorage, firstRecord.id, {reviewed:true,publicationAuthorized:true});
assert.equal(authorized.updated, true);
assert.equal(authorized.record.publicationAuthorized, true);
const catalogStorage={value:null,getItem(){return this.value;},setItem(_key,value){this.value=value;}};
const catalogFirst=anDutu.saveContribution(catalogStorage,{...validMemory,title:"Mémoire de Gidimaxa",ingredients:"Mil et eau",preparation:"Cuire doucement"});
const catalogSecond=anDutu.saveContribution(catalogStorage,{...validMemory,category:"langue",title:"Expression transmise",place:"Kayes",story:"Cette expression est transmise dans plusieurs familles et accompagne les salutations quotidiennes."});
assert.equal(catalogFirst.saved,true);
assert.equal(catalogSecond.saved,true);
assert.equal(anDutu.setEditorialReview(catalogStorage,catalogFirst.record.id,{reviewed:true,publicationAuthorized:true}).updated,true);
const catalogRecords=anDutu.readContributions(catalogStorage);
assert.equal(anDutu.filterContributionRecords(catalogRecords,{query:"gidimaxa"}).length,1,"La recherche doit indexer les lieux");
assert.equal(anDutu.filterContributionRecords(catalogRecords,{query:"MEMOIRE"}).length,1,"La recherche doit ignorer la casse et les accents");
assert.equal(anDutu.filterContributionRecords(catalogRecords,{category:"langue"}).length,1,"Le filtre par type doit isoler les mémoires linguistiques");
assert.equal(anDutu.filterContributionRecords(catalogRecords,{review:"autorise-publication"}).length,1,"L’accord explicite doit rester un état distinct");
assert.equal(anDutu.filterContributionRecords(catalogRecords,{review:"a-verifier"}).length,1,"Les brouillons non revus doivent rester identifiables");
assert.equal(anDutu.filterContributionRecords(catalogRecords,{query:"inexistant"}).length,0);
const filteredMarkup=anDutu.renderContributionList(catalogRecords,{category:"langue"});
assert.match(filteredMarkup,/an-dutu-catalog-query/);
assert.match(filteredMarkup,/an-dutu-catalog-category/);
assert.match(filteredMarkup,/an-dutu-catalog-review/);
assert.match(filteredMarkup,/1 fiche\(s\) affichée\(s\) sur 2/);
assert.doesNotMatch(filteredMarkup,/Mémoire de Gidimaxa/,"Une fiche hors filtre ne doit pas être rendue.");
const consultationMarkup=anDutu.renderContributionList(catalogRecords,{category:"recette"});
assert.match(consultationMarkup,/<details class="an-dutu-memory-detail">/,"Chaque mémoire visible doit disposer d’une consultation détaillée repliable.");
assert.match(consultationMarkup,/Dans notre famille, cette recette se préparait/,"La consultation doit afficher le témoignage complet.");
assert.match(consultationMarkup,/Gidimaxa/,"La consultation doit afficher le lieu transmis.");
assert.match(consultationMarkup,/Souvenir de mon enfance/,"La consultation doit afficher l’époque ou génération.");
assert.match(consultationMarkup,/Ingrédients et quantités/,"La consultation doit afficher les champs structurés disponibles.");
assert.match(anDutu.renderContributionList(anDutu.readContributions(memoryStorage)), /Accord explicite de publication enregistré/);
const resetByEdit = anDutu.updateContribution(memoryStorage, firstRecord.id, {...validMemory,title:"Titre modifié après revue"});
assert.equal(resetByEdit.record.editorialReview, "a-verifier", "Toute modification du contenu invalide la revue précédente.");
assert.equal(resetByEdit.record.publicationAuthorized, false, "Toute modification retire l’accord enregistré.");
assert.match(anDutu.renderContributionForm(),/rien n’est envoyé ni publié automatiquement/i);
assert.match(anDutu.renderContributionList(anDutu.readContributions(memoryStorage)),/non publié/i);
assert.match(anDutu.renderContributionList(anDutu.readContributions(memoryStorage)),/Suivi éditorial local/);
assert.match(anDutu.renderContributionList(anDutu.readContributions(memoryStorage)),/Déclarer la revue locale/);
assert.match(anDutu.renderContributionList(anDutu.readContributions(memoryStorage)),/Publication non autorisée/);
assert.match(anDutu.renderContributionList(anDutu.readContributions(memoryStorage)),/Restaurer une sauvegarde/);
assert.match(anDutu.renderContributionList([]),/Restaurer une sauvegarde/, "La restauration doit rester accessible quand aucun brouillon n'existe.");

assert.doesNotMatch(anDutu.renderContributionList([{title:"<img src=x onerror=alert(1)>",category:"recette"}]), /<img/,
  "Un titre malveillant doit être échappé dans la liste des brouillons");
const failingStorage = { getItem(){return null;}, setItem(){throw new Error("quota");} };
assert.equal(anDutu.saveContribution(failingStorage,validMemory).saved,false);
assert.match(anDutu.saveContribution(failingStorage,validMemory).errors[0],/Enregistrement impossible/);
const savedRecord = anDutu.readContributions(memoryStorage)[0];
const edited = anDutu.updateContribution(memoryStorage, savedRecord.id, {...validMemory, title:"Recette familiale corrigée"});
assert.equal(edited.updated, true);
assert.equal(anDutu.readContributions(memoryStorage)[0].title, "Recette familiale corrigée");
assert.equal(anDutu.updateContribution(memoryStorage, "missing", validMemory).updated, false);
review.recordVersion(memoryStorage, savedRecord.id, savedRecord, "Test");
review.addComment(memoryStorage, savedRecord.id, {category:"question",text:"Confirmer la variante locale."});
review.setStatus(memoryStorage, savedRecord.id, "en-revue", "Test");
const exportedWithReview = JSON.parse(anDutu.exportContributions(anDutu.readContributions(memoryStorage), memoryStorage));
assert.equal(exportedWithReview.reviewWorkspace.history.length, 1, "La sauvegarde doit inclure l’historique des versions.");
assert.equal(exportedWithReview.reviewWorkspace.comments.length, 1, "La sauvegarde doit inclure les commentaires de revue.");
assert.equal(exportedWithReview.reviewWorkspace.statuses.length, 1, "La sauvegarde doit inclure les états déclaratifs.");
const reviewRestoreStorage = { value:null, data:new Map(), getItem(key){return this.data.has(key)?this.data.get(key):null;}, setItem(key,value){this.data.set(key,value);}, removeItem(key){this.data.delete(key);} };
const reviewRestore = anDutu.importContributions(reviewRestoreStorage, JSON.stringify(exportedWithReview));
assert.equal(reviewRestore.imported, 1);
assert.equal(review.getRecordData(reviewRestoreStorage, savedRecord.id).history.length, 1);
assert.equal(review.getRecordData(reviewRestoreStorage, savedRecord.id).comments.length, 1);
assert.equal(review.getRecordData(reviewRestoreStorage, savedRecord.id).statuses.length, 1);
const exported = JSON.parse(anDutu.exportContributions(anDutu.readContributions(memoryStorage)));
assert.equal(exported.format, "soninkegpt-an-dutu-local-v1");
assert.equal(exported.contributions.length, 1);
assert.equal(exported.contributions[0].status, "brouillon-local");
assert.equal(exported.contributions[0].consent, true, "La sauvegarde doit conserver le consentement local nécessaire à une restauration.");
const structuredExport = JSON.parse(anDutu.exportContributions([{...validMemory,...recipeMemory}]));
assert.equal(structuredExport.contributions[0].ingredients, "Mil, eau, sel");
assert.equal(structuredExport.contributions[0].preparation, "Faire cuire doucement puis servir.");
const restoreStorage = { value:null, getItem(){return this.value;}, setItem(_key,value){this.value=value;} };
const restored = anDutu.importContributions(restoreStorage, JSON.stringify(exported));
assert.equal(restored.imported, 1);
assert.equal(restored.skipped, 0);
assert.equal(anDutu.readContributions(restoreStorage)[0].title, "Recette familiale corrigée");
assert.equal(anDutu.readContributions(restoreStorage)[0].status, "brouillon-local");
assert.equal(anDutu.readContributions(restoreStorage)[0].editorialReview, "a-verifier", "Une sauvegarde importée ne peut pas rétablir une revue éditoriale de confiance.");
assert.equal(anDutu.readContributions(restoreStorage)[0].publicationAuthorized, false, "Une sauvegarde importée ne peut pas rétablir un accord de publication.");
assert.equal(anDutu.importContributions(restoreStorage, "{invalid").imported, 0);
assert.equal(anDutu.importContributions(restoreStorage, JSON.stringify({format:"other",contributions:[]})).imported, 0);
const badBackup = {format:"soninkegpt-an-dutu-local-v1",contributions:[{...validMemory,id:"<img>",title:"X"}]};
assert.equal(anDutu.importContributions(restoreStorage, JSON.stringify(badBackup)).imported, 0);
const duplicateBackup = {format:"soninkegpt-an-dutu-local-v1",contributions:[...exported.contributions,...exported.contributions]};
const duplicateRestore = anDutu.importContributions(restoreStorage, JSON.stringify(duplicateBackup));
assert.equal(duplicateRestore.imported, 0);
assert.equal(duplicateRestore.skipped, 2);
assert.equal(anDutu.readContributions(restoreStorage).length, 1);
assert.equal(anDutu.importContributions(restoreStorage, "x".repeat(1000001)).imported, 0);
const quotaStorage = {getItem(){return null;},setItem(){throw new Error("quota");}};
assert.equal(anDutu.importContributions(quotaStorage, JSON.stringify(exported)).imported, 0);
assert.equal(anDutu.deleteContribution(memoryStorage, savedRecord.id).deleted, true);
assert.equal(anDutu.readContributions(memoryStorage).length, 0);
assert.equal(anDutu.deleteContribution(memoryStorage, savedRecord.id).deleted, false);
console.log("An Dutu history, timeline, editorial safeguards, categories, progress and community memory tests passed.");

class FakeIndexedDB {
  constructor() { this.records = new Map(); this.created = false; }
  open() {
    const request = { result: null };
    const db = {
      objectStoreNames: { contains: () => this.created },
      createObjectStore: () => { this.created = true; },
      transaction: () => {
        const tx = { objectStore: () => ({
          put: item => { this.records.set(item.recordId, item); queueMicrotask(() => tx.oncomplete && tx.oncomplete()); },
          get: key => { const req = {}; queueMicrotask(() => { req.result = this.records.get(key); req.onsuccess && req.onsuccess(); }); return req; },
          delete: key => { this.records.delete(key); queueMicrotask(() => tx.oncomplete && tx.oncomplete()); }
        }) };
        return tx;
      },
      close: () => {}
    };
    request.result = db;
    queueMicrotask(() => {
      if (!this.created && request.onupgradeneeded) request.onupgradeneeded();
      if (request.onsuccess) request.onsuccess();
    });
    return request;
  }
}
(async () => {
  const indexedDB = new FakeIndexedDB();
  const bytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]);
  const imageFile = {
    name: "souvenir.jpg", type: "image/jpeg", size: bytes.length,
    slice(_start, end, type) {
      return { type: type || this.type, size: end, arrayBuffer: async () => bytes.buffer };
    }
  };
  const savedMedia = await media.saveAttachment(indexedDB, "memoire-test-1", imageFile);
  assert.equal(savedMedia.saved, true, "Un média valide doit être conservé dans IndexedDB.");
  const storedMedia = await media.getAttachment(indexedDB, "memoire-test-1");
  assert.equal(storedMedia.name, "souvenir.jpg");
  assert.equal(storedMedia.kind, "image");
  assert.equal(storedMedia.size, 4);
  const removedMedia = await media.deleteAttachment(indexedDB, "memoire-test-1");
  assert.equal(removedMedia.deleted, true);
  assert.equal(await media.getAttachment(indexedDB, "memoire-test-1"), null);
  const fakeSpoofed = {...imageFile, type:"image/png"};
  const rejectedMedia = await media.saveAttachment(indexedDB, "memoire-test-2", fakeSpoofed);
  assert.equal(rejectedMedia.saved, false, "Un fichier dont la signature ne correspond pas au MIME doit être refusé.");
  const archiveBlob = await archive.buildArchive([{recordId:"memoire-test-3",blob:new Blob([bytes],{type:"image/jpeg"}),name:"souvenir.jpg",type:"image/jpeg",kind:"image",size:bytes.length}]);
  assert.equal(archiveBlob.type,"application/x-tar");
  const parsedArchive = archive.parseArchive(new Uint8Array(await archiveBlob.arrayBuffer()));
  assert.equal(parsedArchive.length,1);
  assert.equal(parsedArchive[0].recordId,"memoire-test-3");
  assert.equal(parsedArchive[0].name,"souvenir.jpg");
  assert.equal(parsedArchive[0].bytes.length,4);
  const missingAssociation = await archive.restoreToStorage(indexedDB,await archiveBlob.arrayBuffer(),[]);
  assert.equal(missingAssociation.restored,0,"Une archive ne doit pas créer de brouillons ni rattacher un média à un identifiant absent.");
  assert.match(missingAssociation.error,/brouillon absent/i);
  const restoredArchive = await archive.restoreToStorage(indexedDB,await archiveBlob.arrayBuffer(),[{id:"memoire-test-3"}]);
  assert.equal(restoredArchive.restored,1,"Une archive valide doit restaurer ses médias dans IndexedDB.");
  const restoredMetadata = await media.getAttachment(indexedDB,"memoire-test-3");
  assert.equal(restoredMetadata.name,"souvenir.jpg");
  assert.equal(restoredMetadata.blob.type,"image/jpeg");
  const corruptedArchive = new Uint8Array(await archiveBlob.arrayBuffer());
  corruptedArchive[512] ^= 1;
  assert.throws(()=>archive.parseArchive(corruptedArchive),/Somme de contrôle|manifeste|JSON/i);
  assert.throws(()=>archive.parseArchive(new Uint8Array([1,2,3])),/tronquée|volumineuse/i);
  await assert.rejects(archive.buildArchive([{recordId:"../escape",blob:new Blob([bytes]),name:"x",type:"image/jpeg",kind:"image",size:4}]),/Identifiant/i);
  const secret = "Phrase secrète de sauvegarde 2026!";
  const originalBackup = JSON.stringify({format:"soninkegpt-an-dutu-local-v1",contributions:[{title:"Mémoire familiale confidentielle"}]});
  const encryptedBackup = await backupCrypto.encryptText(originalBackup,secret,webcrypto);
  const envelope = JSON.parse(encryptedBackup);
  assert.equal(envelope.format,backupCrypto.FORMAT);
  assert.equal(envelope.cipher,"AES-256-GCM");
  assert.notEqual(encryptedBackup.includes("Mémoire familiale confidentielle"),true,"Le texte clair ne doit pas apparaître dans la sauvegarde chiffrée.");
  assert.equal(await backupCrypto.decryptText(encryptedBackup,secret,webcrypto),originalBackup);
  await assert.rejects(backupCrypto.decryptText(encryptedBackup,"Mauvaise phrase secrète",webcrypto),/phrase secrète incorrecte|altéré/i);
  const alteredEnvelope={...envelope,ciphertext:envelope.ciphertext.slice(0,-4)+"AAAA"};
  await assert.rejects(backupCrypto.decryptText(JSON.stringify(alteredEnvelope),secret,webcrypto),/phrase secrète incorrecte|altéré/i);
  await assert.rejects(backupCrypto.encryptText(originalBackup,"trop court",webcrypto),/12 à 256 caractères/i);
  await assert.rejects(backupCrypto.decryptText("not-json",secret,webcrypto),/invalide/i);
  await assert.rejects(backupCrypto.decryptText(JSON.stringify({...envelope,iterations:1}),secret,webcrypto),/non reconnu/i);
  await assert.rejects(backupCrypto.encryptText("x".repeat(1000001),secret,webcrypto),/1 Mo/i);
  console.log("An Dutu encrypted local backup AES-GCM/PBKDF2 round-trip, wrong-password, tamper, format and size checks passed.");
  const encryptedTar = await backupCrypto.encryptBytes(await archiveBlob.arrayBuffer(),secret,webcrypto);
  assert.equal(Buffer.from(encryptedTar).includes(Buffer.from("souvenir.jpg")),false,"Le nom du fichier média et le manifeste ne doivent pas rester visibles dans l’archive chiffrée.");
  const decryptedTar = await backupCrypto.decryptBytes(encryptedTar,secret,webcrypto);
  const decryptedTarEntries = archive.parseArchive(decryptedTar);
  assert.equal(decryptedTarEntries.length,1,"Une archive TAR complète doit survivre au chiffrement puis au déchiffrement.");
  assert.equal(decryptedTarEntries[0].recordId,"memoire-test-3");
  assert.deepEqual(decryptedTarEntries[0].bytes,bytes);
  const encryptedRestore = await archive.restoreToStorage(indexedDB,decryptedTar,[{id:"memoire-test-3"}]);
  assert.equal(encryptedRestore.restored,1,"Une archive média chiffrée et déchiffrée doit pouvoir restaurer ses pièces jointes dans IndexedDB.");
  const encryptedRestoredMedia = await media.getAttachment(indexedDB,"memoire-test-3");
  assert.equal(encryptedRestoredMedia.name,"souvenir.jpg");
  assert.deepEqual(new Uint8Array(await encryptedRestoredMedia.blob.arrayBuffer()),bytes);

  await assert.rejects(backupCrypto.decryptBytes(encryptedTar,"Mauvaise phrase secrète",webcrypto),/phrase secrète incorrecte|altéré/i);
  const mediaPlain = new Uint8Array([0x54,0x41,0x52,0x2d,0x6d,0x65,0x64,0x69,0x61,0,1,2,3,4,5]);
  const encryptedMedia = await backupCrypto.encryptBytes(mediaPlain,secret,webcrypto);
  assert.equal(encryptedMedia.length,8+16+12+mediaPlain.length+16);
  assert.equal(encryptedMedia[0],83,"L’enveloppe binaire doit porter sa signature dédiée.");
  assert.deepEqual(await backupCrypto.decryptBytes(encryptedMedia,secret,webcrypto),mediaPlain);
  await assert.rejects(backupCrypto.decryptBytes(encryptedMedia,"Mauvaise phrase secrète",webcrypto),/phrase secrète incorrecte|altéré/i);
  const tamperedMedia=encryptedMedia.slice();tamperedMedia[tamperedMedia.length-1]^=1;
  await assert.rejects(backupCrypto.decryptBytes(tamperedMedia,secret,webcrypto),/phrase secrète incorrecte|altéré/i);
  const unknownMedia=encryptedMedia.slice();unknownMedia[0]^=1;
  await assert.rejects(backupCrypto.decryptBytes(unknownMedia,secret,webcrypto),/non reconnu/i);
  await assert.rejects(backupCrypto.decryptBytes(new Uint8Array([1,2,3]),secret,webcrypto),/tronquée|volumineuse/i);
  await assert.rejects(backupCrypto.encryptBytes(mediaPlain,"trop court",webcrypto),/12 à 256 caractères/i);
  console.log("An Dutu encrypted binary media archive AES-GCM/PBKDF2 round-trip, wrong-password, tamper and format checks passed.");


  // Parcours complet de restauration sur un stockage vierge (simulation isolée d’un nouvel appareil).
  const makeLocalStorage = () => ({
    data:new Map(),
    getItem(key){return this.data.has(key)?this.data.get(key):null;},
    setItem(key,value){this.data.set(key,String(value));},
    removeItem(key){this.data.delete(key);}
  });
  const sourceLocalStorage=makeLocalStorage();
  const sourceDeviceDB=new FakeIndexedDB();
  const sourceRecord=anDutu.saveContribution(sourceLocalStorage,{
    category:"recit",title:"Souvenir transmis entre générations",
    story:"Ce témoignage décrit une mémoire familiale conservée et transmise oralement.",
    place:"Kayes",period:"Années 1980",consent:true
  });
  assert.equal(sourceRecord.saved,true,"Le scénario source doit créer une fiche locale valide.");
  const sourceId=sourceRecord.record.id;
  assert.equal(review.recordVersion(sourceLocalStorage,sourceId,sourceRecord.record,"Test restauration").saved,true);
  assert.equal(review.addComment(sourceLocalStorage,sourceId,{category:"precision",text:"Préciser le contexte de transmission."}).saved,true);
  assert.equal(review.setStatus(sourceLocalStorage,sourceId,"en-revue","Test restauration","Revue à poursuivre").saved,true);
  const mediaBytes=Uint8Array.from([0xff,0xd8,0xff,0xe0,0x10,0x20,0x30,0x40]);
  const sourceFile={name:"memoire-famille.jpg",type:"image/jpeg",size:mediaBytes.length,
    slice(start=0,end=this.size,type=this.type){return new Blob([mediaBytes.slice(start,end)],{type});}};
  assert.equal((await media.saveAttachment(sourceDeviceDB,sourceId,sourceFile)).saved,true);
  const sourceRecords=anDutu.readContributions(sourceLocalStorage);
  const plainTextBackup=anDutu.exportContributions(sourceRecords,sourceLocalStorage);
  const encryptedTextBackup=await backupCrypto.encryptText(plainTextBackup,secret,webcrypto);
  const mediaArchiveBlob=await archive.exportFromStorage(sourceDeviceDB,sourceRecords);
  const encryptedMediaBackup=await backupCrypto.encryptBytes(await mediaArchiveBlob.arrayBuffer(),secret,webcrypto);

  const destinationLocalStorage=makeLocalStorage();
  const destinationDeviceDB=new FakeIndexedDB();
  assert.equal(anDutu.readContributions(destinationLocalStorage).length,0,"Le stockage de destination doit être vierge avant restauration.");
  const decryptedTextBackup=await backupCrypto.decryptText(encryptedTextBackup,secret,webcrypto);
  const textRestore=anDutu.importContributions(destinationLocalStorage,decryptedTextBackup);
  assert.equal(textRestore.imported,1,"La fiche doit être restaurée sur le stockage vierge.");
  assert.equal(textRestore.skipped,0);
  const destinationRecords=anDutu.readContributions(destinationLocalStorage);
  assert.equal(destinationRecords[0].id,sourceId,"L’identifiant de fiche doit rester stable pour rattacher le média.");
  assert.equal(destinationRecords[0].title,"Souvenir transmis entre générations");
  assert.equal(destinationRecords[0].status,"brouillon-local");
  assert.equal(destinationRecords[0].editorialReview,"a-verifier","Une restauration ne doit pas rétablir une validation éditoriale de confiance.");
  assert.equal(destinationRecords[0].publicationAuthorized,false,"Une restauration ne doit jamais autoriser automatiquement la publication.");
  const restoredReview=review.getRecordData(destinationLocalStorage,sourceId);
  assert.equal(restoredReview.history.length,1,"L’historique doit être restauré avec la fiche.");
  assert.equal(restoredReview.comments.length,1,"Les commentaires doivent être restaurés avec la fiche.");
  assert.equal(restoredReview.statuses.length,1,"Les états de revue doivent être restaurés avec la fiche.");
  const decryptedMediaBackup=await backupCrypto.decryptBytes(encryptedMediaBackup,secret,webcrypto);
  const completeMediaRestore=await archive.restoreToStorage(destinationDeviceDB,decryptedMediaBackup,destinationRecords);
  assert.equal(completeMediaRestore.restored,1,"Le média doit être restauré dans le stockage isolé du nouvel appareil.");
  assert.equal(completeMediaRestore.error,undefined);
  const destinationMedia=await media.getAttachment(destinationDeviceDB,sourceId);
  assert.equal(destinationMedia.name,"memoire-famille.jpg");
  assert.equal(destinationMedia.type,"image/jpeg");
  assert.deepEqual(new Uint8Array(await destinationMedia.blob.arrayBuffer()),mediaBytes);
  assert.equal(review.getRecordData(destinationLocalStorage,sourceId).comments[0].text,"Préciser le contexte de transmission.");

  // Parcours d'interface réel au niveau des gestionnaires DOM : annulation et confirmation.
  class RestoreUiNode {
    constructor(id="") {
      this.id=id; this.value=""; this.textContent=""; this.innerHTML=""; this.checked=false;
      this.hidden=false; this.files=[]; this.dataset={}; this.style={}; this.listeners={};
      this.classList={add(){},remove(){},contains(){return false;},toggle(){return false;}};
    }
    addEventListener(type,handler){this.listeners[type]=handler;}
    querySelector(selector){return this.children && this.children.get(selector) || null;}
    querySelectorAll(){return [];}
    setAttribute(){}
    focus(){}
  }
  function makeRestoreUi(storage,db,confirmAnswer) {
    globalThis.indexedDB=db;
    const ids=["an-dutu-modal","an-dutu-btn","an-dutu-close","an-dutu-articles","an-dutu-categories","an-dutu-timeline","an-dutu-search","an-dutu-contribution"];
    const nodes=new Map(ids.map(id=>[id,new RestoreUiNode(id)]));
    const contribution=nodes.get("an-dutu-contribution");
    const list=new RestoreUiNode("an-dutu-contribution-list");
    const importStatus=new RestoreUiNode("an-dutu-import-status");
    const mediaStatus=new RestoreUiNode("an-dutu-media-archive-status");
    const consent=new RestoreUiNode("an-dutu-archive-consent");
    contribution.children=new Map([
      ["#an-dutu-contribution-list",list],
      ["#an-dutu-import-status",importStatus],
      ["#an-dutu-media-archive-status",mediaStatus],
      ["[data-an-dutu-archive-consent]",consent],
      ["#an-dutu-contribution-category",new RestoreUiNode("an-dutu-contribution-category")],
      ["#an-dutu-recipe-fields",new RestoreUiNode("an-dutu-recipe-fields")],
      ["#an-dutu-knowhow-fields",new RestoreUiNode("an-dutu-knowhow-fields")]
    ]);
    const defaultView={
      localStorage:storage,indexedDB:db,
      SoninkeAnDutuReview:review,SoninkeAnDutuMedia:media,
      SoninkeAnDutuMediaArchive:archive,
      SoninkeAnDutuBackupCrypto:{
        decryptText:(value,password)=>backupCrypto.decryptText(value,password,webcrypto),
        decryptBytes:(value,password)=>backupCrypto.decryptBytes(value,password,webcrypto)
      },
      prompt:()=>"Phrase secrète de sauvegarde 2026!",
      confirm:()=>confirmAnswer.value
    };
    const doc={
      defaultView,activeElement:null,
      getElementById:id=>nodes.get(id)||null,
      createElement:tag=>new RestoreUiNode(tag)
    };
    assert.equal(anDutu.init(doc),true,"Le module An Dutu doit initialiser le parcours d’interface simulé.");
    return {nodes,contribution,list,importStatus,mediaStatus,consent,defaultView};
  }
  const dispatchRestoreChange=async (ui,id,file)=>{
    const handler=ui.contribution.listeners.change;
    assert.equal(typeof handler,"function","Le gestionnaire DOM de restauration doit être installé.");
    await handler({target:{id,files:[file],value:"",matches:()=>false}});
  };
  const uiPayload=plainTextBackup;
  const uiEncryptedText=encryptedTextBackup;
  const cancelTextStorage=makeLocalStorage();
  const cancelTextAnswer={value:false};
  const cancelTextUi=makeRestoreUi(cancelTextStorage,new FakeIndexedDB(),cancelTextAnswer);
  await dispatchRestoreChange(cancelTextUi,"an-dutu-encrypted-import-file",{
    size:uiEncryptedText.length,text:async()=>uiEncryptedText
  });
  assert.equal(anDutu.readContributions(cancelTextStorage).length,0,
    "Annuler la restauration chiffrée doit laisser le stockage texte strictement inchangé.");
  assert.match(cancelTextUi.importStatus.textContent,/annulée/i);
  assert.match(cancelTextUi.importStatus.textContent,/Aucune donnée modifiée/i);

  const confirmTextStorage=makeLocalStorage();
  const confirmTextAnswer={value:true};
  const confirmTextUi=makeRestoreUi(confirmTextStorage,new FakeIndexedDB(),confirmTextAnswer);
  await dispatchRestoreChange(confirmTextUi,"an-dutu-encrypted-import-file",{
    size:uiEncryptedText.length,text:async()=>uiEncryptedText
  });
  assert.equal(anDutu.readContributions(confirmTextStorage).length,1,
    "Confirmer la restauration chiffrée doit importer la fiche après l’aperçu.");
  assert.equal(anDutu.readContributions(confirmTextStorage)[0].publicationAuthorized,false);
  assert.match(confirmTextUi.importStatus.textContent,/Tout reste local et non publié/i);

  const legacyTextStorage=makeLocalStorage();
  const legacyTextUi=makeRestoreUi(legacyTextStorage,new FakeIndexedDB(),{value:false});
  await dispatchRestoreChange(legacyTextUi,"an-dutu-import-file",{
    size:uiPayload.length,text:async()=>uiPayload
  });
  assert.equal(anDutu.readContributions(legacyTextStorage).length,0,
    "Annuler le JSON historique doit laisser le stockage texte inchangé.");
  const legacyTextConfirmStorage=makeLocalStorage();
  const legacyTextConfirmUi=makeRestoreUi(legacyTextConfirmStorage,new FakeIndexedDB(),{value:true});
  await dispatchRestoreChange(legacyTextConfirmUi,"an-dutu-import-file",{
    size:uiPayload.length,text:async()=>uiPayload
  });
  assert.equal(anDutu.readContributions(legacyTextConfirmStorage).length,1,
    "Confirmer le JSON historique doit restaurer la fiche.");

  const mediaUiStorage=makeLocalStorage();
  assert.equal(anDutu.importContributions(mediaUiStorage,plainTextBackup).imported,1);
  const mediaUiDbCancel=new FakeIndexedDB();
  const mediaUiCancel=makeRestoreUi(mediaUiStorage,mediaUiDbCancel,{value:false});
  mediaUiCancel.consent.checked=true;
  const encryptedMediaArray=encryptedMediaBackup.buffer.slice(
    encryptedMediaBackup.byteOffset,encryptedMediaBackup.byteOffset+encryptedMediaBackup.byteLength
  );
  await dispatchRestoreChange(mediaUiCancel,"an-dutu-media-encrypted-import-file",{
    size:encryptedMediaBackup.byteLength,arrayBuffer:async()=>encryptedMediaArray
  });
  assert.equal(mediaUiDbCancel.records.size,0,
    "Annuler l’archive média chiffrée doit empêcher toute écriture IndexedDB.");
  assert.match(mediaUiCancel.mediaStatus.textContent,/annulée/i);
  assert.equal(mediaUiCancel.consent.checked,false,"Le consentement média doit être réinitialisé après annulation.");

  const mediaUiDbConfirm=new FakeIndexedDB();
  const mediaUiConfirm=makeRestoreUi(mediaUiStorage,mediaUiDbConfirm,{value:true});
  mediaUiConfirm.consent.checked=true;
  await dispatchRestoreChange(mediaUiConfirm,"an-dutu-media-encrypted-import-file",{
    size:encryptedMediaBackup.byteLength,arrayBuffer:async()=>encryptedMediaArray
  });
  assert.equal(mediaUiDbConfirm.records.size,1,
    "Confirmer l’archive média chiffrée doit restaurer le média dans IndexedDB.");
  assert.match(mediaUiConfirm.mediaStatus.textContent,/Aucun envoi ni publication/i);

  const legacyMediaDbCancel=new FakeIndexedDB();
  const legacyMediaCancel=makeRestoreUi(mediaUiStorage,legacyMediaDbCancel,{value:false});
  legacyMediaCancel.consent.checked=true;
  const legacyTarBytes=await mediaArchiveBlob.arrayBuffer();
  await dispatchRestoreChange(legacyMediaCancel,"an-dutu-media-import-file",{
    size:legacyTarBytes.byteLength,arrayBuffer:async()=>legacyTarBytes
  });
  assert.equal(legacyMediaDbCancel.records.size,0,
    "Annuler l’archive TAR historique doit empêcher toute écriture IndexedDB.");
  const legacyMediaDbConfirm=new FakeIndexedDB();
  const legacyMediaConfirm=makeRestoreUi(mediaUiStorage,legacyMediaDbConfirm,{value:true});
  legacyMediaConfirm.consent.checked=true;
  await dispatchRestoreChange(legacyMediaConfirm,"an-dutu-media-import-file",{
    size:legacyTarBytes.byteLength,arrayBuffer:async()=>legacyTarBytes
  });
  assert.equal(legacyMediaDbConfirm.records.size,1,
    "Confirmer l’archive TAR historique doit restaurer le média.");

  const orphanDb=new FakeIndexedDB();
  const orphanUi=makeRestoreUi(mediaUiStorage,orphanDb,{value:true});
  orphanUi.consent.checked=true;
  const orphanArchive=await archive.buildArchive([{
    recordId:"fiche-inexistante",blob:new Blob([mediaBytes],{type:"image/jpeg"}),
    name:"orphelin.jpg",type:"image/jpeg",kind:"image",size:mediaBytes.length
  }]);
  const orphanBytes=await orphanArchive.arrayBuffer();
  await dispatchRestoreChange(orphanUi,"an-dutu-media-import-file",{
    size:orphanBytes.byteLength,arrayBuffer:async()=>orphanBytes
  });
  assert.equal(orphanDb.records.size,0,"Une archive média orpheline doit être refusée avant confirmation et écriture.");
  assert.match(orphanUi.mediaStatus.textContent,/sans fiche correspondante/i);
  console.log("An Dutu restore UI runtime interaction tests passed: encrypted/legacy text and media, cancel/confirm, orphan rejection, no writes before confirmation.");

  console.log("An Dutu complete encrypted new-device restore: blank local storage, contribution, review history/comments/statuses, encrypted media association and publication safeguards passed.");
  console.log("An Dutu IndexedDB media save, read, delete, archive export/restore, association and integrity checks passed.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});


require("./an-dutu-review.test.cjs");
