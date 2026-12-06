// Garde-fou sécurité : refuse de construire le site si un contenu (écrit par un humain ou par une routine
// à partir de pages web) contient du HTML brut, un lien non sûr ou une donnée d'identité.
// Le Markdown reste du texte : aucun <script>, <iframe>, attribut onclick, lien javascript:, etc.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIRS = ['src/content/reviews', 'src/content/blog', 'src/content/annuaire'];
const bad = [];
const flag = (file, line, why, text) => bad.push(`${file}:${line}  ${why}  « ${text.trim().slice(0, 70)} »`);

const SCHEME = /\b(javascript|vbscript|data|file|blob):/i;
const IDENTITY = /simonneau|\bjohan\b|879 ?545 ?564|ligner|johansimonneau/i;

for (const dir of DIRS) {
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter(f => f.endsWith('.md'))) {
    const file = join(dir, f);
    const lines = readFileSync(file, 'utf8').split('\n');
    let fence = false, inFront = false, frontDone = false, website = '';
    lines.forEach((raw, i) => {
      const n = i + 1;
      if (raw.trim() === '---' && !frontDone) { if (inFront) frontDone = true; inFront = !inFront; return; }
      if (inFront) { const m = raw.match(/^website:\s*["']?https?:\/\/(?:www\.)?([^/"'\s]+)/); if (m) website = m[1].toLowerCase(); }
      if (/^\s*(```|~~~)/.test(raw)) { fence = !fence; return; }
      if (fence) return;
      const text = raw.replace(/`[^`]*`/g, ''); // le code en ligne n'est pas interprété
      if (/<\/?[a-zA-Z!][^>]*>/.test(text.replace(/<https?:\/\/[^>\s]+>/g, ''))) flag(file, n, 'HTML brut interdit', raw);
      if (SCHEME.test(text)) flag(file, n, 'schéma d\'URL interdit', raw);
      if (/\]\(\s*(?!https:\/\/|\/|#)[^)]/.test(text)) flag(file, n, 'lien Markdown non https/relatif', raw);
      if (/\]\(\s*https:\/\/[^)\s]*@/.test(text) || /https:\/\/[^/\s)]*:[^/\s)]*@/.test(text)) flag(file, n, 'identifiants dans une URL', raw);
      if (/mailto:|tel:/i.test(text)) flag(file, n, 'adresse ou téléphone interdits dans un contenu', raw);
      if (IDENTITY.test(text)) flag(file, n, 'donnée d\'identité de l\'éditeur dans un contenu', raw);
      // Fiche annuaire : pas de lien direct vers le site de l'outil (règle du site), hors métadonnées.
      if (dir.endsWith('annuaire') && frontDone && website) {
        for (const m of text.matchAll(/https?:\/\/(?:www\.)?([^/\s)"'>]+)/g)) {
          const h = m[1].toLowerCase(); if (h === website || h.endsWith('.' + website)) flag(file, n, 'lien direct vers le site de l\'outil', raw);
        }
      }
    });
  }
}
if (bad.length) { console.error('Contenu refusé (sécurité) :\n' + bad.join('\n')); process.exit(1); }
console.log('Contenu : aucun HTML brut, lien non sûr ni donnée d\'identité.');
