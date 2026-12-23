(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SoninkeAnDutuMedia = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const DB_NAME = "soninkegpt-an-dutu-media";
  const DB_VERSION = 1;
  const STORE_NAME = "attachments";
  const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
  const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
  const ALLOWED_TYPES = new Set([
    "image/jpeg", "image/png", "image/webp",
    "audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-wav"
  ]);

  function validateMediaFile(file) {
    if (!file || typeof file !== "object") return { valid: false, error: "Sélectionnez un fichier." };
    const type = String(file.type || "").toLowerCase();
    if (!ALLOWED_TYPES.has(type)) return { valid: false, error: "Format refusé. Choisissez une image JPEG, PNG, WebP ou un audio WebM, OGG, MP4, MP3 ou WAV." };
    const isImage = type.startsWith("image/");
    const maxBytes = isImage ? MAX_IMAGE_BYTES : MAX_AUDIO_BYTES;
    if (!Number.isFinite(file.size) || file.size <= 0) return { valid: false, error: "Le fichier est vide ou illisible." };
    if (file.size > maxBytes) return { valid: false, error: isImage ? "Image trop volumineuse : limite de 8 Mo." : "Audio trop volumineux : limite de 20 Mo." };
    if (typeof file.slice !== "function") return { valid: false, error: "Ce fichier ne peut pas être stocké localement." };
    return { valid: true, kind: isImage ? "image" : "audio", maxBytes };
  }

  function openDatabase(indexedDB) {
    if (!indexedDB || typeof indexedDB.open !== "function") return Promise.reject(new Error("Le stockage local des médias n'est pas disponible dans ce navigateur."));
    return new Promise((resolve, reject) => {
      let request;
      try { request = indexedDB.open(DB_NAME, DB_VERSION); }
      catch { reject(new Error("Impossible d'ouvrir le stockage local des médias.")); return; }
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: "recordId" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error("Impossible d'ouvrir le stockage local des médias."));
      request.onblocked = () => reject(new Error("Le stockage local est bloqué par un autre onglet. Fermez les autres onglets de l'application et réessayez."));
    });
  }

  function matchesSignature(type, bytes) {
    if (!bytes || bytes.length < 4) return false;
    const b = Array.from(bytes);
    const ascii = (start, value) => value.split("").every((char, index) => b[start + index] === char.charCodeAt(0));
    if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    if (type === "image/png") return b[0] === 0x89 && ascii(1, "PNG") && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a;
    if (type === "image/webp") return ascii(0, "RIFF") && ascii(8, "WEBP");
    if (type === "audio/wav" || type === "audio/x-wav") return ascii(0, "RIFF") && ascii(8, "WAVE");
    if (type === "audio/ogg") return ascii(0, "OggS");
    if (type === "audio/webm") return b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
    if (type === "audio/mp4") return ascii(4, "ftyp");
    if (type === "audio/mpeg") return ascii(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
    return false;
  }

  function validRecordId(recordId) {
    return typeof recordId === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(recordId);
  }

  async function saveAttachment(indexedDB, recordId, file) {
    if (!validRecordId(recordId)) return { saved: false, error: "Brouillon introuvable." };
    const checked = validateMediaFile(file);
    if (!checked.valid) return { saved: false, error: checked.error };
    let db;
    try {
      if (typeof file.slice(0, Math.min(16, file.size)).arrayBuffer !== "function") return { saved: false, error: "Impossible de vérifier le format réel du fichier." };
      const signature = new Uint8Array(await file.slice(0, Math.min(16, file.size)).arrayBuffer());
      if (!matchesSignature(String(file.type).toLowerCase(), signature)) return { saved: false, error: "Le contenu du fichier ne correspond pas au format annoncé. Aucun média n’a été enregistré." };
      db = await openDatabase(indexedDB);
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put({
          recordId, blob: file.slice(0, file.size, file.type),
          name: String(file.name || (checked.kind === "image" ? "image" : "audio")).slice(0, 120),
          type: String(file.type).toLowerCase(), size: file.size, kind: checked.kind,
          savedAt: new Date().toISOString()
        });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(new Error("Enregistrement local impossible. Vérifiez l'espace disponible sur cet appareil."));
        tx.onabort = () => reject(new Error("Enregistrement local annulé. Les autres brouillons sont conservés."));
      });
      return { saved: true, recordId, kind: checked.kind, size: file.size };
    } catch (error) {
      return { saved: false, error: error && error.message ? error.message : "Enregistrement local impossible." };
    } finally { if (db) db.close(); }
  }

  async function getAttachment(indexedDB, recordId) {
    if (!validRecordId(recordId)) return null;
    let db;
    try {
      db = await openDatabase(indexedDB);
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const request = tx.objectStore(STORE_NAME).get(recordId);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(new Error("Lecture du média impossible."));
      });
    } catch { return null; }
    finally { if (db) db.close(); }
  }

  async function deleteAttachment(indexedDB, recordId) {
    if (!validRecordId(recordId)) return { deleted: false };
    let db;
    try {
      db = await openDatabase(indexedDB);
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(recordId);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(new Error("Suppression locale impossible."));
        tx.onabort = () => reject(new Error("Suppression locale annulée."));
      });
      return { deleted: true };
    } catch (error) { return { deleted: false, error: error && error.message ? error.message : "Suppression locale impossible." }; }
    finally { if (db) db.close(); }
  }

  function formatSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "";
    return bytes < 1024 * 1024 ? Math.ceil(bytes / 1024) + " Ko" : (bytes / (1024 * 1024)).toFixed(1) + " Mo";
  }

  return { DB_NAME, DB_VERSION, STORE_NAME, MAX_IMAGE_BYTES, MAX_AUDIO_BYTES, ALLOWED_TYPES, validateMediaFile, matchesSignature, openDatabase, saveAttachment, getAttachment, deleteAttachment, formatSize };
});
