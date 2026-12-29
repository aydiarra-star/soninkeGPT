/* Mesure reproductible du démarrage et de la recherche (Node/jsdom-like sandbox).
 * Usage : node scripts/measure-perf.cjs
 * Mesure, sur la même machine : temps avant lexique de base prêt
 * (coreDataReady), temps avant chargement lexical complet (dataReady),
 * temps de chargement des métadonnées audio si elles sont séparées,
 * plus long blocage synchrone approximatif (écart entre ticks de 5 ms),
 * et temps médian de buildLocalCorpusContext / generateResponse.
 * Ce n'est PAS une mesure iPhone : elle sert de comparaison avant/après.
 */
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("app.js", "utf8");
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  fetch: async (url) => {
    const clean = String(url).split("?")[0];
    try {
      const content = fs.readFileSync(clean, "utf8");
      return { ok: true, text: async () => content, json: async () => JSON.parse(content) };
    } catch {
      return { ok: false, text: async () => "", json: async () => null };
    }
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ""), sandbox);
const evaluate = (expr) => vm.runInContext(expr, sandbox);

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return Math.round(sorted[Math.floor(sorted.length / 2)] * 10) / 10;
}

(async () => {
  let lastTick = Date.now();
  let maxGapMs = 0;
  const timer = setInterval(() => {
    const now = Date.now();
    maxGapMs = Math.max(maxGapMs, now - lastTick - 5);
    lastTick = now;
  }, 5);

  const startedAt = Date.now();
  const loaded = evaluate("loadAllData()");
  const coreReadyAt = evaluate("state.coreDataReady")
    ? await evaluate("state.coreDataReady").then(() => Date.now() - startedAt)
    : null;
  await loaded;
  const lexicalReadyMs = Date.now() - startedAt;

  let audioReadyMs = null;
  if (evaluate("typeof state.audioDataReady !== 'undefined' && state.audioDataReady")) {
    const audioStartedAt = Date.now();
    await evaluate("ensureAudioMetadataLoaded ? ensureAudioMetadataLoaded() : state.audioDataReady");
    audioReadyMs = Date.now() - audioStartedAt;
  }
  clearInterval(timer);

  const entries = evaluate("state.entries.length");
  const audioCount = evaluate("state.audioByWord.size");
  const audioLoaded = evaluate("typeof state.audioMetadataLoaded !== 'undefined' ? state.audioMetadataLoaded : '(phase audio integree)'");

  const query = "Le chien a mordu les enfants";
  evaluate("buildLocalCorpusContext(" + JSON.stringify(query) + ")");
  const contextTimes = [];
  for (let i = 0; i < 7; i += 1) {
    const t0 = Date.now();
    evaluate("buildLocalCorpusContext(" + JSON.stringify(query) + ")");
    contextTimes.push(Date.now() - t0);
  }
  const sentence = "Traduis « je mange le riz chaque jour » en soninké";
  evaluate("generateResponse(" + JSON.stringify(sentence) + ")");
  const responseTimes = [];
  for (let i = 0; i < 7; i += 1) {
    const t0 = Date.now();
    evaluate("generateResponse(" + JSON.stringify(sentence) + ")");
    responseTimes.push(Date.now() - t0);
  }

  console.log(JSON.stringify({
    environment: "node-vm-sandbox (not iPhone Safari)",
    coreReadyMs: coreReadyAt,
    lexicalReadyMs,
    audioMetadataLoadedSeparatelyMs: audioReadyMs,
    audioMetadataLoadedAtMeasureTime: audioLoaded,
    maxSyntheticTickGapMs: maxGapMs,
    entries,
    audioFormsIndexed: audioCount,
    buildLocalCorpusContextMedianMs: median(contextTimes),
    generateResponseMedianMs: median(responseTimes),
  }, null, 2));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
