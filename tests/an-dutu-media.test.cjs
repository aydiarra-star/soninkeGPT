"use strict";
const assert = require("node:assert/strict");
const media = require("../an-dutu-media.js");

function file(type, bytes, name = "sample") {
  const data = Uint8Array.from(bytes);
  return {
    type, name, size: data.length,
    slice(start = 0, end = data.length) {
      const part = data.slice(start, end);
      return { arrayBuffer: async () => part.buffer.slice(part.byteOffset, part.byteOffset + part.byteLength) };
    }
  };
}

(async () => {
  assert.equal(media.validateMediaFile(file("image/jpeg", [0xff, 0xd8, 0xff, 0xe0])).valid, true);
  assert.equal(media.validateMediaFile(file("audio/ogg", [0x4f, 0x67, 0x67, 0x53])).kind, "audio");
  assert.equal(media.validateMediaFile(file("image/svg+xml", [1, 2, 3, 4])).valid, false);
  assert.equal(media.validateMediaFile(file("image/png", [1, 2, 3, 4])).valid, true,
    "Le type MIME est un premier filtre ; la signature est contrôlée avant stockage.");
  assert.equal(media.validateMediaFile({type:"image/jpeg", size:media.MAX_IMAGE_BYTES + 1, slice(){}}).valid, false);
  assert.equal(media.validateMediaFile({type:"audio/wav", size:media.MAX_AUDIO_BYTES + 1, slice(){}}).valid, false);

  assert.equal(media.matchesSignature("image/jpeg", Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), true);
  assert.equal(media.matchesSignature("image/png", Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), true);
  assert.equal(media.matchesSignature("image/jpeg", Uint8Array.from([0x89, 0x50, 0x4e, 0x47])), false);
  assert.equal(media.matchesSignature("audio/ogg", Uint8Array.from([0x52, 0x49, 0x46, 0x46])), false);

  assert.deepEqual(await media.saveAttachment(null, "../private", file("image/jpeg", [0xff, 0xd8, 0xff, 0xe0])),
    {saved:false, error:"Brouillon introuvable."});
  const mismatch = await media.saveAttachment(null, "draft_1", file("image/png", [0xff, 0xd8, 0xff, 0xe0]));
  assert.equal(mismatch.saved, false);
  assert.match(mismatch.error, /ne correspond pas au format annoncé/i);
  assert.equal(await media.getAttachment(null, "../private"), null);
  assert.deepEqual(await media.deleteAttachment(null, "../private"), {deleted:false});
  const unavailable = await media.saveAttachment(null, "draft_1", file("image/jpeg", [0xff, 0xd8, 0xff, 0xe0]));
  assert.equal(unavailable.saved, false);
  assert.match(unavailable.error, /stockage local.*pas disponible/i);
  assert.equal(media.formatSize(2048), "2 Ko");
  assert.equal(media.formatSize(1048576), "1.0 Mo");
  console.log("An Dutu media validation, signature checks and local-storage failure tests passed.");
})().catch(error => { console.error(error); process.exitCode = 1; });
