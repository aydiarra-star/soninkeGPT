const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const tracked = execFileSync(
  "git",
  ["ls-files", "-z", "data/source", "data/candidates", "data/grammaire", "data/validation", "reports", "data/voice-memory.json", "data/cultural-audio.json"],
  { encoding: "utf8" }
).split("\0").filter(Boolean);

const inputs = tracked
  .filter((file) => /\.(?:csv|json|jsonl|ya?ml|tsv)$/i.test(file))
  .filter((file) => !file.startsWith("data/audio/") && !/\.(?:wav|mp3|ogg|flac)$/i.test(file))
  .sort();

const hash = crypto.createHash("sha256");
for (const file of inputs) {
  hash.update(file);
  hash.update("\0");
  hash.update(fs.readFileSync(file));
  hash.update("\0");
}

const commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
const payload = {
  version: hash.digest("hex"),
  commit,
  files: inputs.length,
  scope: "lexicon-grammar-samples-validation-audio-metadata"
};
fs.writeFileSync(
  path.join("data", "corpus-version.json"),
  JSON.stringify(payload, null, 2) + "\n",
  "utf8"
);
console.log(`Corpus version generated: ${payload.version} (${inputs.length} data files, commit ${commit})`);
