const fs = require('node:fs');
const assert = require('node:assert/strict');

const app = fs.readFileSync('app.js', 'utf8');
const api = fs.readFileSync('voice_api/main.py', 'utf8');

assert(!app.includes('sources: retrieved.sources'),
  'Le frontend ne doit pas transmettre de liste de références au modèle');
assert(!app.includes('payload.web_sources'),
  'Le frontend ne doit jamais afficher les résultats Web ou leurs URL');
assert(!app.includes('**Sources Web :**'),
  'Aucun bloc de sources Web ne doit être ajouté aux réponses publiques');

for (const forbidden of [' | Provenance: ', ' | Note/provenance: ', ' | Exemple/source: ', ' | URL: ']) {
  assert(!app.includes(forbidden),
    'Le contexte linguistique transmis au modèle ne doit pas contenir de métadonnées publiques : ' + forbidden);
}

assert(!api.includes('"sources": request.sources'),
  'L’API ne doit pas renvoyer les références du client');
assert(!api.includes('"web_sources": web_sources'),
  'L’API ne doit pas renvoyer les résultats Web au frontend');
assert(!api.includes('Cite les URL exactes'),
  'Le modèle ne doit pas recevoir de consigne de citation publique');
assert(api.includes('Ne cite jamais de source'),
  'Le modèle doit recevoir une consigne explicite de non-citation');
assert(app.includes('normalizedEntryStatus.startsWith("valide")'),
  'Les statuts accentués doivent être normalisés avant leur présentation');
assert(api.includes('formes, traductions et statuts de validation'),
  'Le contexte interne doit être décrit sans provenance documentaire');

console.log('Public response privacy tests passed');
