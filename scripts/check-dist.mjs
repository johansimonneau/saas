// Après le build : aucune donnée d'identité de l'éditeur ne doit apparaître en clair dans un fichier publié
// (HTML, texte, XML, JSON, JS, CSS). Les pages légales ne contiennent que la version masquée (voir src/lib/mask.ts).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const dist = 'dist';
const IDENTITY = /simonneau|\bjohan\b|879 ?545 ?564|\bligner\b|johansimonneau/i;
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const hits = [];
for (const f of walk(dist).filter(f => /\.(html|txt|xml|json|js|mjs|css|webmanifest|svg|map)$/i.test(f))) {
  const m = readFileSync(f, 'utf8').match(IDENTITY);
  if (m) hits.push(`${f} : « ${m[0]} »`);
}
if (hits.length) { console.error('Identité en clair dans le site publié :\n' + hits.join('\n')); process.exit(1); }
console.log('Site publié : aucune donnée d\'identité en clair.');
