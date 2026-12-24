/**
 * @fileoverview Générateur de sitemap XML dynamique
 * Génère le sitemap depuis les données JSON et le propose au téléchargement,
 * ou l'exporte en chaîne XML pour une injection côté serveur.
 *
 * Usage admin :
 *   import { genererSitemap } from '/scripts/seo/sitemap-generator.js';
 *   const xml = await genererSitemap();
 */

import { stockage }  from '../storage/storage-manager.js';
import { CONFIG }    from '../core/config.js';

/* ═══════════════════════════════════════════════════════
   CONFIGURATION
═══════════════════════════════════════════════════════ */

/** Pages statiques toujours présentes */
const PAGES_STATIQUES = [
  {
    url:         '/',
    changefreq:  'monthly',
    priority:    '1.0',
    lastmod:     null    /* sera la date du jour */
  },
  {
    url:         '/blog/',
    changefreq:  'weekly',
    priority:    '0.9',
    lastmod:     null
  },
  {
    url:         '/portfolio/',
    changefreq:  'monthly',
    priority:    '0.8',
    lastmod:     null
  }
];

/* ═══════════════════════════════════════════════════════
   GÉNÉRATION
═══════════════════════════════════════════════════════ */

/**
 * Génère le XML du sitemap complet
 * @param {Object} [opts]
 * @param {boolean} [opts.avecPortfolio=true]
 * @returns {Promise<string>} Chaîne XML
 */
export async function genererSitemap({ avecPortfolio = true } = {}) {
  const urlBase    = CONFIG.site.urlBase;
  const aujourdhui = new Date().toISOString().split('T')[0];

  const entrees = [];

  /* ── Pages statiques ── */
  PAGES_STATIQUES.forEach((page) => {
    entrees.push({
      loc:        `${urlBase}${page.url}`,
      changefreq: page.changefreq,
      priority:   page.priority,
      lastmod:    page.lastmod || aujourdhui
    });
  });

  /* ── Articles ── */
  try {
    const { donnees: articles } = await stockage.obtenirArticles({ parPage: 500 });
    articles.forEach((a) => {
      entrees.push({
        loc:        `${urlBase}/blog/article.html?slug=${a.slug}`,
        changefreq: 'monthly',
        priority:   '0.7',
        lastmod:    (a.date_modification || a.date_publication || aujourdhui).split('T')[0]
      });
    });
  } catch (err) {
    console.warn('[Sitemap] Erreur chargement articles :', err.message);
  }

  /* ── Projets ── */
  if (avecPortfolio) {
    try {
      const { donnees: projets } = await stockage.obtenirProjets({ parPage: 100 });
      projets.forEach((p) => {
        entrees.push({
          loc:        `${urlBase}/portfolio/${p.slug}/`,
          changefreq: 'monthly',
          priority:   '0.6',
          lastmod:    (p.date_modification || p.date_creation || aujourdhui).split('T')[0]
        });
      });
    } catch { /* silencieux */ }
  }

  return _construireXml(entrees);
}

/**
 * Génère et déclenche le téléchargement du sitemap
 */
export async function telechargerSitemap() {
  const xml  = await genererSitemap();
  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'sitemap.xml';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return xml;
}

/**
 * Construit le XML bien formaté
 * @param {Array<{loc, changefreq, priority, lastmod}>} entrees
 * @returns {string}
 */
function _construireXml(entrees) {
  const items = entrees.map((e) => `  <url>
    <loc>${_echapper(e.loc)}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
    http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${items}
</urlset>`;
}

function _echapper(str) {
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&apos;');
}
