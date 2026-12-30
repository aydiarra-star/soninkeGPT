(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SoninkeAnDutuBackupCrypto = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const FORMAT = "soninkegpt-an-dutu-encrypted-v1";
  const ITERATIONS = 310000;
  const MAX_PLAINTEXT_BYTES = 1000000;
  const MAX_MEDIA_BYTES = 150 * 1024 * 1024;
  const MEDIA_MAGIC = new Uint8Array([83,78,68,85,84,85,49,10]);
  const MIN_PASSWORD_LENGTH = 12;

  function toBase64(bytes) {
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    if (typeof btoa === "function") return btoa(binary);
    if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
    throw new Error("Encodage local indisponible.");
  }
  function fromBase64(value) {
    if (typeof value !== "string" || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
      throw new Error("Sauvegarde chiffrée invalide.");
    }
    let binary;
    if (typeof atob === "function") binary = atob(value);
    else if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(value, "base64"));
    else throw new Error("Décodage local indisponible.");
    return Uint8Array.from(binary, char => char.charCodeAt(0));
  }
  function getCrypto(cryptoImpl) {
    const value = cryptoImpl || (typeof globalThis !== "undefined" && globalThis.crypto);
    if (!value || !value.subtle || typeof value.getRandomValues !== "function") {
      throw new Error("Le chiffrement sécurisé n’est pas disponible dans ce navigateur.");
    }
    return value;
  }
  function validatePassword(password) {
    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH || password.length > 256) {
      throw new Error("Utilisez une phrase secrète de 12 à 256 caractères.");
    }
  }
  async function deriveKey(password, salt, cryptoApi, iterations) {
    const material = await cryptoApi.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    return cryptoApi.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }
  async function encryptText(plaintext, password, cryptoImpl) {
    validatePassword(password);
    if (typeof plaintext !== "string") throw new Error("Contenu de sauvegarde invalide.");
    const encoded = new TextEncoder().encode(plaintext);
    if (!encoded.length || encoded.length > MAX_PLAINTEXT_BYTES) throw new Error("La sauvegarde doit contenir entre 1 octet et 1 Mo.");
    const cryptoApi = getCrypto(cryptoImpl);
    const salt = cryptoApi.getRandomValues(new Uint8Array(16));
    const iv = cryptoApi.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt, cryptoApi, ITERATIONS);
    const ciphertext = new Uint8Array(await cryptoApi.subtle.encrypt({ name: "AES-GCM", iv, tagLength: 128 }, key, encoded));
    return JSON.stringify({
      format: FORMAT,
      kdf: "PBKDF2-SHA-256",
      iterations: ITERATIONS,
      cipher: "AES-256-GCM",
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(ciphertext)
    }, null, 2);
  }
  async function decryptText(envelopeText, password, cryptoImpl) {
    validatePassword(password);
    if (typeof envelopeText !== "string" || envelopeText.length > 2000000) throw new Error("Fichier chiffré trop volumineux ou illisible.");
    let envelope;
    try { envelope = JSON.parse(envelopeText); } catch { throw new Error("Fichier chiffré invalide."); }
    if (!envelope || envelope.format !== FORMAT || envelope.kdf !== "PBKDF2-SHA-256" ||
        envelope.cipher !== "AES-256-GCM" || envelope.iterations !== ITERATIONS) {
      throw new Error("Format de sauvegarde chiffrée non reconnu.");
    }
    const salt = fromBase64(envelope.salt), iv = fromBase64(envelope.iv), ciphertext = fromBase64(envelope.ciphertext);
    if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 17 || ciphertext.length > MAX_PLAINTEXT_BYTES + 16) {
      throw new Error("Paramètres de chiffrement invalides.");
    }
    const cryptoApi = getCrypto(cryptoImpl);
    const key = await deriveKey(password, salt, cryptoApi, ITERATIONS);
    try {
      const plaintext = await cryptoApi.subtle.decrypt({ name: "AES-GCM", iv, tagLength: 128 }, key, ciphertext);
      const decoded = new TextDecoder("utf-8", { fatal: true }).decode(plaintext);
      if (new TextEncoder().encode(decoded).length > MAX_PLAINTEXT_BYTES) throw new Error("Sauvegarde déchiffrée trop volumineuse.");
      return decoded;
    } catch {
      throw new Error("Impossible de déchiffrer cette sauvegarde : phrase secrète incorrecte ou fichier altéré.");
    }
  }
  function bytesOf(value) {
    if (value instanceof Uint8Array) return value;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    throw new Error("Contenu binaire de sauvegarde invalide.");
  }
  async function encryptBytes(input, password, cryptoImpl) {
    validatePassword(password);
    const plain = bytesOf(input);
    if (!plain.length || plain.length > MAX_MEDIA_BYTES) throw new Error("L’archive média doit contenir entre 1 octet et 150 Mo.");
    const cryptoApi = getCrypto(cryptoImpl);
    const salt = cryptoApi.getRandomValues(new Uint8Array(16));
    const iv = cryptoApi.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt, cryptoApi, ITERATIONS);
    const ciphertext = new Uint8Array(await cryptoApi.subtle.encrypt({name:"AES-GCM",iv,tagLength:128},key,plain));
    const envelope = new Uint8Array(MEDIA_MAGIC.length + salt.length + iv.length + ciphertext.length);
    envelope.set(MEDIA_MAGIC,0);
    envelope.set(salt,MEDIA_MAGIC.length);
    envelope.set(iv,MEDIA_MAGIC.length+salt.length);
    envelope.set(ciphertext,MEDIA_MAGIC.length+salt.length+iv.length);
    return envelope;
  }
  async function decryptBytes(input, password, cryptoImpl) {
    validatePassword(password);
    const envelope = bytesOf(input);
    const headerLength = MEDIA_MAGIC.length + 16 + 12;
    if (envelope.length < headerLength + 16 || envelope.length > headerLength + MAX_MEDIA_BYTES + 16) {
      throw new Error("Archive média chiffrée absente, tronquée ou trop volumineuse.");
    }
    for (let i=0;i<MEDIA_MAGIC.length;i++) if(envelope[i]!==MEDIA_MAGIC[i]) throw new Error("Format d’archive média chiffrée non reconnu.");
    const salt=envelope.slice(MEDIA_MAGIC.length,MEDIA_MAGIC.length+16);
    const iv=envelope.slice(MEDIA_MAGIC.length+16,headerLength);
    const ciphertext=envelope.slice(headerLength);
    const cryptoApi=getCrypto(cryptoImpl);
    const key=await deriveKey(password,salt,cryptoApi,ITERATIONS);
    try {
      const plain=await cryptoApi.subtle.decrypt({name:"AES-GCM",iv,tagLength:128},key,ciphertext);
      const result=new Uint8Array(plain);
      if(!result.length || result.length>MAX_MEDIA_BYTES) throw new Error("Archive média déchiffrée trop volumineuse.");
      return result;
    } catch {
      throw new Error("Impossible de déchiffrer l’archive média : phrase secrète incorrecte ou fichier altéré.");
    }
  }
  return { FORMAT, ITERATIONS, MAX_PLAINTEXT_BYTES, MAX_MEDIA_BYTES, MIN_PASSWORD_LENGTH, encryptText, decryptText, encryptBytes, decryptBytes };
});
