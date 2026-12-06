// Fonction serverless Vercel : reçoit le formulaire et crée une issue GitHub (file de modération).
// Variables d'environnement : GITHUB_TOKEN (droit « issues »), SUBMISSIONS_REPO ("owner/repo").
// ATTENTION : l'issue contient l'e-mail du contact. Utilisez un dépôt PRIVÉ pour SUBMISSIONS_REPO.
const CATEGORIES = ['Facturation','Comptabilité','Banque pro','Juridique','RH et paie','CRM','Emailing','Marketing et SEO','Support client','Gestion de projet','Automatisation','Outils IA','Autre'];
const AUDIENCES = ['Freelance','Micro-entrepreneur','TPE (1-10)','PME (10-50)','Agence','E-commerçant'];
const PRICING = ['Gratuit','Freemium','Essai gratuit','Payant','Sur devis'];
const TEAM = ['1','2-10','11-50','51-200','200+'];
const APPS = ['Web','iOS','Android','Desktop'];

const str = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) : '');
const list = (v, sep, max, itemMax = 80) => (typeof v === 'string' ? v.split(sep) : Array.isArray(v) ? v : [])
  .map(x => str(x, itemMax)).filter(Boolean).slice(0, max);
// Liste « une par ligne », mais accepte aussi virgules, points-virgules ou puces si tout est sur une seule ligne.
const lines = (v, max, itemMax) => {
  const raw = typeof v === 'string' ? v : Array.isArray(v) ? v.join('\n') : '';
  let parts = raw.split(/\r?\n/).map(x => x.replace(/^[\s\-•*·]+/, '')).filter(x => x.trim());
  if (parts.length < 3) parts = raw.split(/[\n;,•·]+/).map(x => x.replace(/^[\s\-*]+/, '')).filter(x => x.trim());
  return parts.map(x => str(x, itemMax)).filter(Boolean).slice(0, max);
};
const url = v => { const s = str(v, 300); try { const u = new URL(s); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } };
const q = s => JSON.stringify(s); // chaîne YAML sûre (JSON est du YAML valide)
// Texte libre affiché hors du bloc de code : en `code` pour neutraliser liens, @mentions et mise en forme Markdown.
const code = s => '`' + String(s).replace(/`/g, "'") + '`';

export function validate(b) {
  const e = [];
  const d = {
    name: str(b.name, 60), website: url(b.website), tagline: str(b.tagline, 90), description: str(b.description, 1500),
    category: str(b.category, 40), tags: list(b.tags, ',', 8, 30), audiences: list(b.audiences, ',', 6).filter(a => AUDIENCES.includes(a)),
    logo: url(b.logo), demoUrl: url(b.demoUrl), pricingModel: str(b.pricingModel, 20), startingPrice: str(b.startingPrice, 60),
    freeTrialDays: Number.isInteger(+b.freeTrialDays) && b.freeTrialDays !== '' ? Math.min(Math.max(+b.freeTrialDays, 0), 365) : null,
    features: lines(b.features, 12, 140), integrations: lines(b.integrations, 40, 40),
    languages: list(b.languages, ',', 10, 30), supportChannels: list(b.supportChannels, ',', 8, 30),
    apps: list(b.apps, ',', 4).filter(a => APPS.includes(a)), frenchSupport: !!b.frenchSupport, api: !!b.api,
    companyName: str(b.companyName, 80), companyCountry: str(b.companyCountry, 40), founded: Number.isInteger(+b.founded) && b.founded !== '' ? +b.founded : null,
    teamSize: TEAM.includes(b.teamSize) ? b.teamSize : '', linkedin: url(b.linkedin),
    hosting: str(b.hosting, 60), certifications: list(b.certifications, ',', 10, 40), gdpr: !!b.gdpr, dpa: !!b.dpa,
    contactName: str(b.contactName, 80), contactEmail: str(b.contactEmail, 120), affiliateProgram: str(b.affiliateProgram, 300),
  };
  if (!d.name) e.push('Nom de l\'outil requis');
  if (!d.website) e.push('Site web en https requis');
  if (!d.tagline) e.push('Slogan requis');
  if (d.description.length < 300) e.push('Description : 300 caractères minimum');
  if (!CATEGORIES.includes(d.category)) e.push('Catégorie invalide');
  if (!d.audiences.length) e.push('Choisissez au moins un profil');
  if (!PRICING.includes(d.pricingModel)) e.push('Modèle tarifaire invalide');
  if (d.features.length < 3) e.push('Au moins 3 fonctionnalités (une par ligne)');
  if (!d.companyName || !d.companyCountry) e.push('Société et pays requis');
  if (!d.contactName || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.contactEmail)) e.push('Contact (nom + e-mail valide) requis');
  if (!b.consent) e.push('Consentement requis');
  return { d, errors: e };
}

// Génère un fichier prêt à copier dans src/content/annuaire/<slug>.md
export function toIssueBody(d) {
  const slug = d.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const arr = a => `[${a.map(q).join(', ')}]`;
  const fm = [
    `name: ${q(d.name)}`, `tagline: ${q(d.tagline)}`, `website: ${q(d.website)}`, d.logo && `logo: ${q(d.logo)}`,
    `status: pending`, `editorial: false`, `listedAt: ${new Date().toISOString().slice(0, 10)}`,
    `category: ${q(d.category)}`, `tags: ${arr(d.tags)}`, `audiences: ${arr(d.audiences)}`, `pricingModel: ${q(d.pricingModel)}`,
    d.startingPrice && `startingPrice: ${q(d.startingPrice)}`, d.freeTrialDays != null && `freeTrialDays: ${d.freeTrialDays}`,
    `features: ${arr(d.features)}`, `integrations: ${arr(d.integrations)}`, `languages: ${arr(d.languages)}`,
    `frenchSupport: ${d.frenchSupport}`, `supportChannels: ${arr(d.supportChannels)}`, `apps: ${arr(d.apps)}`, `api: ${d.api}`,
    `company:`, `  name: ${q(d.companyName)}`, `  country: ${q(d.companyCountry)}`, d.founded && `  founded: ${d.founded}`,
    d.teamSize && `  teamSize: ${q(d.teamSize)}`, d.linkedin && `  linkedin: ${q(d.linkedin)}`,
    `compliance:`, d.hosting && `  hosting: ${q(d.hosting)}`, `  gdpr: ${d.gdpr}`, `  dpa: ${d.dpa}`, `  certifications: ${arr(d.certifications)}`,
    d.demoUrl && `demoUrl: ${q(d.demoUrl)}`,
  ].filter(Boolean).join('\n');
  // Bloc de code plus long que toute suite de ` dans la description : impossible d'en sortir.
  const fence = '`'.repeat(Math.max(3, ...[...d.description.matchAll(/`+/g)].map(m => m[0].length + 1)));
  return { slug, body:
`**Fichier à créer : \`src/content/annuaire/${slug}.md\`** (puis \`status: published\` après relecture)

${fence}md
---
${fm}
---

${d.description}
${fence}

**Contact (privé)** : ${code(d.contactName)} ${code(d.contactEmail)}
**Programme d'affiliation proposé** : ${d.affiliateProgram ? code(d.affiliateProgram) : 'non'}

Checklist modération : [ ] site réel et actif · [ ] description non copiée · [ ] aucune promesse mensongère · [ ] RGPD plausible · [ ] liens https`};
}

const MAX_BODY = 40_000;     // octets : le formulaire complet en fait moins de 10 000
const MIN_FILL_MS = 4_000;   // aucun humain ne remplit ce formulaire en moins de 4 s

const reply = (res, status, error) => res.status(status).json(status === 200 ? { ok: true } : { error });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(res, 405, 'Méthode non autorisée'); }
  // Uniquement depuis le formulaire du site : l'en-tête Origin est obligatoire (tout navigateur l'envoie sur un POST)
  // et doit être notre propre domaine ; Sec-Fetch-Site, quand il est présent, doit confirmer la même origine.
  let originHost = '';
  try { originHost = new URL(req.headers.origin || '').host; } catch {}
  if (!originHost || originHost !== req.headers.host) return reply(res, 403, 'Origine non autorisée');
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return reply(res, 403, 'Origine non autorisée');
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) return reply(res, 415, 'Format non supporté');
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > MAX_BODY) return reply(res, 413, 'Envoi trop volumineux');
  let b = {};
  try { b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); } catch { return reply(res, 400, 'Requête illisible'); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return reply(res, 400, 'Requête illisible');
  if (Buffer.byteLength(JSON.stringify(b)) > MAX_BODY) return reply(res, 413, 'Envoi trop volumineux');
  if (b.company_site) return reply(res, 200); // honeypot : on fait semblant
  // Temps de remplissage mesuré par la page : écarte les robots qui postent sans afficher le formulaire.
  const elapsed = Number(b._e);
  if (!Number.isFinite(elapsed)) return reply(res, 400, 'Page obsolète : rechargez la page puis réessayez.');
  if (elapsed < MIN_FILL_MS) return reply(res, 400, 'Envoi trop rapide : patientez quelques secondes puis réessayez.');
  const { d, errors } = validate(b);
  if (errors.length) return reply(res, 400, errors.join(' · '));
  // trim : un retour à la ligne ou un espace collé avec la valeur provoque un refus 401/404.
  const token = (process.env.GITHUB_TOKEN || '').trim(), repo = (process.env.SUBMISSIONS_REPO || '').trim();
  if (!token || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) { console.error('Soumission : GITHUB_TOKEN ou SUBMISSIONS_REPO absent ou invalide'); return reply(res, 500, 'Service momentanément indisponible.'); }
  const { slug, body } = toIssueBody(d);
  let r;
  try {
    r = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'content-type': 'application/json', 'user-agent': 'saasbrief-submit' },
      body: JSON.stringify({ title: `Soumission annuaire : ${d.name}`, body, labels: ['soumission'] }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) { console.error('Soumission : GitHub injoignable', err?.name); return reply(res, 502, 'Envoi impossible pour le moment, réessayez plus tard.'); }
  if (!r.ok) {
    // Le détail (401 jeton, 403 droits, 404 dépôt, 410 issues désactivées) reste dans les journaux du serveur :
    // la réponse publique ne révèle rien de la configuration.
    console.error(`Soumission : GitHub a refusé la création de l'issue (statut ${r.status}, dépôt ${repo})`);
    return reply(res, 502, 'Envoi impossible pour le moment, réessayez plus tard.');
  }
  return res.status(200).json({ ok: true, slug });
}
