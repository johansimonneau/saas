import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { SITE, CATEGORIES, AUDIENCES, PRICING_MODELS, TEAM_SIZES, REVIEW_LAYOUTS, BLOG_CATEGORIES } from './config';

// Sécurité : seules les URL https:// sont acceptées (refuse javascript:, data:, http:), et les médias sont hébergés ici.
const httpsUrl = z.string().url().refine(u => u.startsWith('https://'), { message: 'URL https:// requise' });
const assetPath = z.string().refine(v => v.startsWith('/tools/') || v.startsWith('https://'), { message: 'chemin /tools/... ou URL https:// requis' });

const category = z.enum(CATEGORIES);
const audience = z.enum(AUDIENCES);
const pricingModel = z.enum(PRICING_MODELS);

// Tests éditoriaux : un par jour, écrits par l'auteur.
const reviews = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/reviews' }),
  schema: z.object({
    title: z.string().max(70),
    description: z.string().min(80).max(160),
    punchline: z.string().max(90).optional(),        // accroche affichée dans le hero
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    // La mise en page change selon l'article : évite les pages jumelles (contenu dupliqué).
    layout: z.enum(REVIEW_LAYOUTS).default('classique'),
    tool: z.object({
      name: z.string(),
      website: httpsUrl,
      affiliateUrl: httpsUrl.optional(),
      pricing: z.string(),
      bestFor: z.string(),
      freeTrial: z.boolean().default(false),
    }),
    category,
    audiences: z.array(audience).default([]),
    pricingModel: pricingModel.optional(),
    tags: z.array(z.string()).default([]),
    rating: z.number().min(1).max(5).optional(),
    scores: z.record(z.string(), z.number().min(0).max(5)).optional(), // ex. { "Prise en main": 4 }
    pros: z.array(z.string()).default([]),
    cons: z.array(z.string()).default([]),
    goIf: z.array(z.string()).default([]),            // layout « checklist » : prenez-le si…
    skipIf: z.array(z.string()).default([]),          // … évitez-le si…
    versus: z.object({                                 // layout « duel »
      name: z.string(),
      affiliateUrl: httpsUrl.optional(),
      rows: z.array(z.object({ label: z.string(), tool: z.string(), other: z.string() })).min(3),
    }).optional(),
    // Preuve d'expérience directe (E-E-A-T). Obligatoire pour publier.
    handsOn: z.object({
      testedFor: z.string(),
      verdict: z.string(),
    }),
    alternatives: z.array(z.string()).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).max(10).default([]),   // FAQ visible + données structurées
  }),
});

// Annuaire : fiches outils, ajoutées par les éditeurs via le formulaire puis modérées.
const annuaire = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/annuaire' }),
  schema: z.object({
    name: z.string(),
    tagline: z.string().max(90),
    website: httpsUrl,
    logo: assetPath.optional(),               // /tools/<slug>/logo.webp (hébergé ici) ou URL
    summary: z.string().max(320).optional(),   // « En bref » : réponse directe en 1-2 phrases (SEO + GEO)
    screenshots: z.array(z.object({            // captures hébergées dans /public/tools/<slug>/
      src: assetPath, alt: z.string(), caption: z.string().optional(),
      width: z.number().int().optional(), height: z.number().int().optional(),
    })).default([]),
    plans: z.array(z.object({                  // offres et prix relevés sur la page officielle
      name: z.string(), price: z.string(), priceValue: z.number().optional(),  // priceValue : € HT/mois, pour les données structurées
      billing: z.string().optional(), highlights: z.array(z.string()).default([]), popular: z.boolean().default(false),
    })).default([]),
    pros: z.array(z.string()).default([]),
    cons: z.array(z.string()).default([]),
    forWho: z.array(z.string()).default([]),
    notFor: z.array(z.string()).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).max(10).default([]),
    alternatives: z.array(z.string()).default([]),  // ids de fiches annuaire (ex. "tiime")
    seo: z.object({ title: z.string().max(70).optional(), description: z.string().max(165).optional() }).default({}),
    status: z.enum(['pending', 'published']).default('pending'),
    editorial: z.boolean().default(false),   // true = fiche vérifiée et enrichie par la rédaction (mention affichée, listée dans llms.txt)
    sponsored: z.boolean().default(false),
    popularity: z.number().optional(),       // plus haut = plus populaire ; vide = tirage au sort du jour
    listedAt: z.coerce.date(),
    category,
    tags: z.array(z.string()).max(8).default([]),
    audiences: z.array(audience).min(1),
    pricingModel,
    startingPrice: z.string().optional(),     // ex. « 9 €/mois »
    freeTrialDays: z.number().int().optional(),
    features: z.array(z.string()).min(3).max(12),
    integrations: z.array(z.string()).default([]),
    languages: z.array(z.string()).default([]),
    frenchSupport: z.boolean().default(false),
    supportChannels: z.array(z.string()).default([]),
    apps: z.array(z.enum(['iOS', 'Android', 'Web', 'Desktop'])).default([]),
    api: z.boolean().default(false),
    company: z.object({
      name: z.string(),
      country: z.string(),
      founded: z.number().int().optional(),
      teamSize: z.enum(TEAM_SIZES).optional(),
      linkedin: httpsUrl.optional(),
    }),
    compliance: z.object({
      hosting: z.string().optional(),         // ex. « France », « UE », « États-Unis »
      gdpr: z.boolean().default(false),
      dpa: z.boolean().default(false),
      certifications: z.array(z.string()).default([]),
    }).default({ gdpr: false, dpa: false, certifications: [] }),
    demoUrl: httpsUrl.optional(),
    verifiedOn: z.coerce.date().optional(),   // date de la dernière vérification éditoriale
    sources: z.array(z.object({ title: z.string(), url: httpsUrl })).max(6).default([]),  // sources tierces consultées
    affiliateUrl: httpsUrl.optional(),
    directLink: z.boolean().default(false),   // true = autorise un lien direct vers le site (sinon : formulaire « en savoir plus »)
  }),
});

// Blog : guides, comparatifs, retours d'expérience. Mise en page propre, distincte des fiches.
const blog = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().max(90),
    description: z.string().min(80).max(170),
    kicker: z.string().max(40).optional(),    // petite étiquette au-dessus du titre
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    category: z.enum(BLOG_CATEGORIES),
    tags: z.array(z.string()).default([]),
    author: z.string().default(SITE.author),
    takeaways: z.array(z.string()).default([]),   // « L'essentiel en 30 secondes »
    // Pour les « Top / Meilleurs » : classement affiché avant le texte, dans l'ordre du tableau.
    ranking: z.array(z.object({
      name: z.string(),
      slug: z.string().optional(),            // id de la fiche annuaire (lien interne si elle existe)
      bestFor: z.string(),
      price: z.string().optional(),
      verdict: z.string(),
      tested: z.boolean().default(false),     // true = testé par la rédaction
    })).default([]),
  }),
});

export const collections = { reviews, annuaire, blog };
