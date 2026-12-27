const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const DOSSIER = 'data/candidates/recherche-2026-12-23/lots';
const lots = Object.fromEntries(fs.readdirSync(DOSSIER).map(nom => [
  nom.replace('.jsonl', ''),
  fs.readFileSync(`${DOSSIER}/${nom}`, 'utf8').split('\n').filter(Boolean).map(ligne => JSON.parse(ligne)),
]));

const source = fs.readFileSync('app.js', 'utf8');
const demandes = [];
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    demandes.push(String(url));
    try {
      const value = fs.readFileSync(url, 'utf8');
      return { ok: true, text: async () => value, json: async () => JSON.parse(value) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

(async () => {
  await evaluate('loadAllData()');
  assert(!demandes.some(url => url.includes('recherche-2026-12-23')),
    "L'application ne doit charger aucun lot de recherche avant validation");
  const entrees = evaluate('state.entries');
  assert(entrees.length > 5000, 'Le lexique du projet doit rester chargé');
  assert(!entrees.some(entry => String(entry.id).startsWith('RECH23-')),
    'Aucun candidat de recherche ne doit apparaître parmi les entrées');

  // Simulation en mémoire : une fois retenus, les mots seraient trouvés comme candidats.
  const mots = ['lot-a1-mots-recoupes', 'lot-a2-mots-modernes']
    .flatMap(nom => lots[nom])
    .filter(e => e.francais);
  assert(mots.length > 10, 'Des mots traduits doivent servir à la simulation');
  const avant = entrees.length;
  for (const mot of mots) {
    const soninke = mot.forme_normalisee_proposee || mot.soninke;
    assert(evaluate('normalizeLexicalKey(' + JSON.stringify(soninke) + ')'), 'Clé de recherche vide : ' + soninke);
    entrees.push({ id: mot.candidate_id, soninke, francais: mot.francais, categorie: mot.categorie_proposee,
      source: mot.attribution, statut: mot.validation_status, variantes: '', isCandidate: true });
  }
  for (const mot of mots) {
    const soninke = mot.forme_normalisee_proposee || mot.soninke;
    const trouve = evaluate('lookupTerm(' + JSON.stringify(soninke) + ').exact');
    const fiche = trouve.find(entry => entry.id === mot.candidate_id);
    assert(fiche && fiche.isCandidate, 'Le mot doit être retrouvé, avec son statut de candidat : ' + soninke);
  }
  entrees.length = avant;

  console.log('Lots de recherche du 2026-12-23 : isolés de l\'application, compatibles avec sa recherche.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
