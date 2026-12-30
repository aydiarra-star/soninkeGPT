(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SoninkeAnDutuMediaArchive = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const FORMAT = "soninkegpt-an-dutu-media-tar-v1";
  const MAX_ARCHIVE_BYTES = 150 * 1024 * 1024;
  const MAX_MEDIA = 500;
  const BLOCK = 512;

  function bytesOf(value) {
    if (value instanceof Uint8Array) return value;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    throw new Error("Contenu binaire invalide.");
  }
  function octal(value, length) {
    const text = Math.floor(value).toString(8);
    if (text.length > length - 1) throw new Error("Archive trop volumineuse.");
    return text.padStart(length - 1, "0") + "\0";
  }
  function header(path, size) {
    const out = new Uint8Array(BLOCK);
    const enc = new TextEncoder();
    const put = (offset, length, value) => out.set(enc.encode(value).slice(0, length), offset);
    put(0, 100, path); put(100, 8, "0000644\0"); put(108, 8, "0000000\0");
    put(116, 8, "0000000\0"); put(124, 12, octal(size, 12)); put(136, 12, octal(0, 12));
    out.fill(32, 148, 156); put(156, 1, "0"); put(257, 6, "ustar\0"); put(263, 2, "00");
    const sum = out.reduce((total, byte) => total + byte, 0);
    put(148, 8, octal(sum, 8));
    return out;
  }
  function concat(parts) {
    const length = parts.reduce((sum, part) => sum + part.length, 0);
    const result = new Uint8Array(length);
    let offset = 0;
    for (const part of parts) { result.set(part, offset); offset += part.length; }
    return result;
  }
  function padded(bytes) {
    const out = new Uint8Array(Math.ceil(bytes.length / BLOCK) * BLOCK);
    out.set(bytes); return out;
  }
  async function buildArchive(items) {
    if (!Array.isArray(items) || !items.length || items.length > MAX_MEDIA) throw new Error("L’archive doit contenir de 1 à 500 médias.");
    const seen = new Set(), entries = [], parts = [];
    let total = 0;
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      if (!item || !/^[A-Za-z0-9_-]{1,100}$/.test(item.recordId) || seen.has(item.recordId)) throw new Error("Identifiant de brouillon invalide ou dupliqué.");
      seen.add(item.recordId);
      const blob = item.blob;
      if (!blob || typeof blob.arrayBuffer !== "function") throw new Error("Un média local est illisible.");
      const type = String(item.type || "").toLowerCase();
      const check = globalThis.SoninkeAnDutuMedia.validateMediaFile({type,size:blob.size,slice:blob.slice.bind(blob)});
      if (!check.valid || check.kind !== item.kind) throw new Error("Un média ne respecte plus les limites ou formats autorisés.");
      const data = new Uint8Array(await blob.arrayBuffer());
      if (data.length !== blob.size || !globalThis.SoninkeAnDutuMedia.matchesSignature(type, data.slice(0, 16))) throw new Error("La signature d’un média est invalide.");
      total += data.length;
      if (total > MAX_ARCHIVE_BYTES) throw new Error("La sauvegarde dépasse la limite de 150 Mo.");
      const path = "media/" + String(index + 1).padStart(4, "0") + ".bin";
      entries.push({recordId:item.recordId,name:String(item.name || "media").slice(0,120),type,kind:item.kind,size:data.length,path});
      parts.push({path,data});
    }
    const manifest = new TextEncoder().encode(JSON.stringify({format:FORMAT,createdAt:new Date().toISOString(),entries}));
    const output = [header("manifest.json",manifest.length),padded(manifest)];
    for (const part of parts) output.push(header(part.path,part.data.length),padded(part.data));
    output.push(new Uint8Array(BLOCK * 2));
    const result = concat(output);
    if (result.length > MAX_ARCHIVE_BYTES) throw new Error("La sauvegarde dépasse la limite de 150 Mo.");
    return new Blob([result],{type:"application/x-tar"});
  }
  function parseArchive(input) {
    const data = bytesOf(input);
    if (data.length < BLOCK * 3 || data.length > MAX_ARCHIVE_BYTES || data.length % BLOCK) throw new Error("Archive absente, tronquée ou trop volumineuse.");
    const decoder = new TextDecoder("utf-8",{fatal:true});
    const files = new Map();
    let offset = 0;
    while (offset + BLOCK <= data.length) {
      const block = data.subarray(offset,offset+BLOCK);
      if (block.every(byte=>byte===0)) break;
      const name = decoder.decode(block.subarray(0,100)).replace(/\0.*$/s,"");
      const sizeText = decoder.decode(block.subarray(124,136)).replace(/\0.*$/s,"").trim();
      const checksumText = decoder.decode(block.subarray(148,156)).replace(/\0.*$/s,"").trim();
      if (!name || name.startsWith("/") || name.includes("..") || !/^[0-7]+$/.test(sizeText) || !/^[0-7]+$/.test(checksumText) || block[156] !== 48) throw new Error("Entrée d’archive refusée.");
      const expected = parseInt(checksumText,8);
      let actual = 0;
      for(let i=0;i<BLOCK;i++) actual += i>=148 && i<156 ? 32 : block[i];
      if(actual!==expected) throw new Error("Somme de contrôle TAR invalide.");
      const size = parseInt(sizeText,8), start = offset + BLOCK, end = start + size;
      if(!Number.isSafeInteger(size) || size<0 || end>data.length || files.has(name)) throw new Error("Archive incohérente ou tronquée.");
      files.set(name,data.slice(start,end));
      offset = start + Math.ceil(size/BLOCK)*BLOCK;
    }
    const manifestBytes = files.get("manifest.json");
    if(!manifestBytes) throw new Error("Manifeste de sauvegarde absent.");
    const manifest = JSON.parse(decoder.decode(manifestBytes));
    if(manifest.format!==FORMAT || !Array.isArray(manifest.entries) || !manifest.entries.length || manifest.entries.length>MAX_MEDIA) throw new Error("Format de sauvegarde non reconnu.");
    const seen = new Set(), result = [];
    for(const entry of manifest.entries) {
      if(!entry || !/^[A-Za-z0-9_-]{1,100}$/.test(entry.recordId) || seen.has(entry.recordId) ||
        typeof entry.name!=="string" || entry.name.length>120 || !/^[a-z0-9/._-]+$/.test(entry.path) ||
        !/^media\/[0-9]{4}\.bin$/.test(entry.path) || !Number.isSafeInteger(entry.size) || entry.size<=0) throw new Error("Métadonnées média invalides.");
      seen.add(entry.recordId);
      const bytes=files.get(entry.path);
      if(!bytes || bytes.length!==entry.size) throw new Error("Un fichier média manque ou sa taille est incorrecte.");
      const check=globalThis.SoninkeAnDutuMedia.validateMediaFile({type:entry.type,size:bytes.length,slice(){return {arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};}});
      if(!check.valid || check.kind!==entry.kind || !globalThis.SoninkeAnDutuMedia.matchesSignature(entry.type,bytes.slice(0,16))) throw new Error("Type, taille ou signature d’un média refusé.");
      result.push({...entry,bytes});
    }
    if(files.size!==manifest.entries.length+1) throw new Error("L’archive contient des fichiers inattendus.");
    return result;
  }
  async function exportFromStorage(indexedDB, records) {
    if(!Array.isArray(records) || !records.length) throw new Error("Aucun brouillon à sauvegarder.");
    const items=[];
    for(const record of records) {
      const metadata=await globalThis.SoninkeAnDutuMedia.getAttachment(indexedDB,record.id);
      if(metadata) items.push(metadata);
    }
    if(!items.length) throw new Error("Aucun média local à exporter.");
    return buildArchive(items);
  }
  async function restoreToStorage(indexedDB, archive, records) {
    let parsed;
    try { parsed=parseArchive(archive); } catch(error) { return {restored:0,error:error.message}; }
    const existing=new Set((Array.isArray(records)?records:[]).map(record=>record.id));
    if(parsed.some(item=>!existing.has(item.recordId))) return {restored:0,error:"La sauvegarde fait référence à un brouillon absent. Restaurez d’abord les brouillons JSON correspondants."};
    let db;
    try {
      db=await globalThis.SoninkeAnDutuMedia.openDatabase(indexedDB);
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(globalThis.SoninkeAnDutuMedia.STORE_NAME,"readwrite");
        const store=tx.objectStore(globalThis.SoninkeAnDutuMedia.STORE_NAME);
        for(const item of parsed) store.put({recordId:item.recordId,blob:new Blob([item.bytes],{type:item.type}),name:item.name,type:item.type,size:item.size,kind:item.kind,savedAt:new Date().toISOString()});
        tx.oncomplete=resolve; tx.onerror=()=>reject(new Error("Restauration impossible : stockage local insuffisant ou indisponible."));
        tx.onabort=()=>reject(new Error("Restauration annulée. Les médias déjà présents sont conservés."));
      });
      return {restored:parsed.length};
    } catch(error) { return {restored:0,error:error.message || "Restauration impossible."}; }
    finally { if(db) db.close(); }
  }
  return {FORMAT,MAX_ARCHIVE_BYTES,MAX_MEDIA,buildArchive,parseArchive,exportFromStorage,restoreToStorage};
});
