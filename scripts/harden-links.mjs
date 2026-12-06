// Après le build : tout lien externe (http/https) du site reçoit rel="noopener" (et "noreferrer" hors liens d'affiliation),
// y compris ceux produits par le Markdown. Sans dépendance : le processeur Markdown d'Astro 7 n'accepte plus de plugin rehype maison.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const dist = 'dist';
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; });
let fixed = 0;
for (const f of walk(dist)) {
  const html = readFileSync(f, 'utf8');
  const out = html.replace(/<a\b([^>]*)>/g, (tag, attrs) => {
    if (!/\bhref=["']https?:\/\//i.test(attrs)) return tag;
    const m = attrs.match(/\brel=(["'])(.*?)\1/);
    const rel = new Set((m ? m[2] : '').split(/\s+/).filter(Boolean));
    const affiliate = rel.has('sponsored');           // on garde le référent pour l'attribution des affiliés
    const before = [...rel].sort().join(' ');
    rel.add('noopener'); if (!affiliate) rel.add('noreferrer');
    if ([...rel].sort().join(' ') === before) return tag;
    fixed++;
    const value = [...rel].join(' ');
    return m ? `<a${attrs.replace(m[0], `rel="${value}"`)}>` : `<a${attrs} rel="${value}">`;
  });
  if (out !== html) writeFileSync(f, out);
}
console.log(`Liens externes : ${fixed} lien(s) durci(s) (rel noopener noreferrer).`);
