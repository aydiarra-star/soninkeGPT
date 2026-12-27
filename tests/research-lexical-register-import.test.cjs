const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const csvPath = 'data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv';
const csv = fs.readFileSync(csvPath, 'utf8');
const researchProtocol = fs.readFileSync('docs/PROTOCOLE-PERMANENT-RECHERCHE.md', 'utf8');
for (const rule of [
  'Exclure les sources sous licence CC BY 4.0',
  'au moins deux sources indépendantes',
  'Témoignage direct',
  "nom vernaculaire et l'identification taxonomique",
  'registre central',
  'Les données externes non validées restent',
  'Ne jamais écraser une entrée validée',
  'tests automatisés et les contrôles de non-régression'
]) {
  assert(researchProtocol.toLocaleLowerCase('fr').includes(rule.toLocaleLowerCase('fr')),
    'Le protocole général de recherche doit préserver la règle : ' + rule);
}
const researchDocument = fs.readFileSync('docs/GROUPE-LEXICAL-ARBRES-CHAMPS.md', 'utf8');
assert(researchDocument.length > 100000, 'Le dossier arbres/champs doit rester complet');
const researchHeadings = [...researchDocument.matchAll(/^#{1,6}\s+(.+)$/gm)].map(match => match[1]);
assert(researchHeadings.length > 0, 'Le dossier doit conserver ses titres');
assert.equal(new Set(researchHeadings).size, researchHeadings.length, 'Les titres Markdown du dossier doivent être uniques');
const be15Start = researchDocument.indexOf('### BE15');
const be16Start = researchDocument.indexOf('### BE16');
assert(be15Start >= 0 && be16Start > be15Start, 'Les sections BE15 et BE16 doivent être présentes dans l’ordre');
const be15 = researchDocument.slice(be15Start, be16Start);
const be16 = researchDocument.slice(be16Start);
assert(be15.includes('Niger') && be15.includes('Soudan') && be15.includes('Mali'),
  'Le calendrier comparatif doit conserver les régions de ses sources');
assert(be16.includes('`gellé`') && be16.includes('*Hyphaene thebaica*') &&
  be16.includes('Bakel / Gajaaga') &&
  be16.includes('pendant la saison sèche et après l’hivernage') &&
  be16.includes('sans fournir de mois précis'),
  'Le témoignage local sur gellé doit rester explicite sans inventer de mois');
assert(!researchDocument.includes('](http://'), 'Les références documentaires doivent utiliser HTTPS');

const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
  window: { setTimeout },
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    try {
      const value = fs.readFileSync(url, 'utf8');
      return { ok: true, text: async () => value, json: async () => JSON.parse(value) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
  setTimeout,
  clearTimeout,
  AbortController,
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

(async () => {
  const rows = evaluate('parseCSV(' + JSON.stringify(csv) + ', ";")');
  assert(rows.length >= 400, 'Le registre de recherche doit contenir au moins 400 formes et sens');
  assert(rows.every(row => row.candidate_id && row.soninke && row.francais && row.english && row.source),
    'Chaque candidat doit conserver forme, sens FR/EN et provenance');
  assert(rows.every(row => row.statut === 'a_verifier'),
    'Les formes documentaires non directement validées doivent rester en révision');

  await evaluate('loadAllData()');
  const researchContext = evaluate('buildLocalCorpusContext("palmier doum")');
  assert(researchContext.context.includes('LEXIQUE | Soninké: kaye') &&
    researchContext.context.includes('à vérifier'),
    'Les recherches conversationnelles doivent retrouver les données documentaires candidates sans les promouvoir.');
  assert(researchContext.sources.some(source => source.type === 'lexique' && source.status === 'à vérifier'),
    'Le statut de vérification doit rester attaché aux résultats documentaires transmis au moteur conversationnel.');
  assert.equal(evaluate('state.researchLexicalRecords.length'), rows.length,
    'Toutes les lignes du registre doivent être chargées par SoninkeGPT');

  for (const form of [
    'yitte', 'diga', 'mandaxxe', 'jaaje', 'saxaade', 'daaba', 'jarinte',
    'firige', 'kaccinte', 'Moodillenme', 'Fanne', 'ŋaame',
    'Talaxe', 'wandoone', 'Jobi Jobaane', 'Doorase'
  ]) {
    assert(evaluate('lookupTerm(' + JSON.stringify(form) + ').exact').length > 0,
      'La forme documentaire doit être consultable : ' + form);
    assert(evaluate('state.researchLexicalRecords.some(row => row.soninke === ' + JSON.stringify(form) + ' && row.statut === "a_verifier")'),
      'La ligne documentaire doit conserver son statut de vérification : ' + form);
  }

  assert(evaluate('lookupTerm("xaso").exact').some(entry => entry.soninke === 'xaso'),
    'xaso doit rester présent');
  assert(evaluate('lookupTerm("qaso").exact').some(entry => entry.soninke === 'qaso'),
    'qaso doit rester séparé de xaso');
  assert(evaluate('lookupTerm("diabé").exact').length > 0,
    'La forme diabé doit rester consultable avec sa provenance régionale');
  console.log('Research lexical register passed: ' + rows.length + ' searchable review-only rows.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
