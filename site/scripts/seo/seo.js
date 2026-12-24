/**
 * @fileoverview SEO Engine — Orchestrateur central
 * Point d'entrée unique pour toute la logique SEO du site.
 *
 * Usage :
 *   import { SEO } from '/scripts/seo/seo.js';
 *   SEO.initialiserPage({ titre, description, canonical, ... });
 */

import { CONFIG }      from '../core/config.js';
import { MetaInjector } from './meta-injector.js';
import {
  injecterJsonLd,
  schemaSiteWeb,
  schemaPersonne,
  schemaBlogPosting,
  schemaBlog,
  schemaBreadcrumb,
  schemaPortfolio,
  schemaFAQ
} from './json-ld.js';

/* ═══════════════════════════════════════════════════════
   MOTEUR SEO PRINCIPAL
═══════════════════════════════════════════════════════ */

export const SEO = {

  /* ─── Page d'accueil ─── */
  initialiserAccueil(auteur) {
    MetaInjector.definir({
      titre:       CONFIG.site.nomSite,
      description: auteur?.bio_courte || CONFIG.site.slogan,
      canonical:   CONFIG.site.urlBase + '/',
      image:       auteur?.avatar ? CONFIG.site.urlBase + auteur.avatar : null,
      imageAlt:    auteur?.avatar_alt || `Portrait de ${CONFIG.site.auteur}`,
      type:        'website'
    });

    injecterJsonLd(schemaSiteWeb(CONFIG.site), 'schema-site');

    if (auteur) {
      injecterJsonLd(schemaPersonne(auteur, CONFIG.site), 'schema-personne');
    }

    injecterJsonLd(schemaBreadcrumb([
      { nom: 'Accueil', url: '/' }
    ], CONFIG.site.urlBase), 'schema-breadcrumb');
  },

  /* ─── Page liste articles ─── */
  initialiserBlogListe({ articles = [], categories = [], page = 1, categorie = null, tag = null, recherche = '' }) {
    const titreContextuel = _titreListeBlog({ categorie, tag, recherche, categories, page });
    const canonical       = CONFIG.site.urlBase + '/blog/' + _queryCanonique({ page, categorie, tag, q: recherche });

    MetaInjector.definir({
      titre:       titreContextuel,
      description: `Explorez ${articles.length > 0 ? articles.length + ' articles' : 'les articles'} de ${CONFIG.site.auteur} sur la cybersécurité, les réseaux et l'ingénierie informatique.`,
      canonical,
      type:        'website'
    });

    injecterJsonLd(schemaBlog(CONFIG.site, articles), 'schema-blog');
    injecterJsonLd(schemaSiteWeb(CONFIG.site), 'schema-site');
    injecterJsonLd(schemaBreadcrumb([
      { nom: 'Accueil', url: '/' },
      { nom: 'Blog',    url: '/blog/' }
    ], CONFIG.site.urlBase), 'schema-breadcrumb');
  },

  /* ─── Page article individuel ─── */
  initialiserArticle({ article, auteur }) {
    const urlArticle = `${CONFIG.site.urlBase}/blog/article.html?slug=${article.slug}`;

    MetaInjector.definir({
      titre:            article.seo_titre || article.titre,
      description:      article.seo_description || article.extrait || '',
      canonical:        urlArticle,
      image:            article.image_couverture
                          ? (article.image_couverture.startsWith('http') ? article.image_couverture : CONFIG.site.urlBase + article.image_couverture)
                          : null,
      imageAlt:         article.image_couverture_alt || article.titre,
      type:             'article',
      auteur:           auteur?.nom || CONFIG.site.auteur,
      datePublication:  article.date_publication,
      dateModification: article.date_modification,
      noindex:          article.seo_noindex || false
    });

    injecterJsonLd(schemaBlogPosting(article, auteur, CONFIG.site), 'schema-article');
    injecterJsonLd(schemaBreadcrumb([
      { nom: 'Accueil',                             url: '/' },
      { nom: 'Blog',                                url: '/blog/' },
      { nom: article.categories?.nom || 'Article',  url: `/blog/?categorie=${article.categories?.slug || ''}` },
      { nom: article.titre,                         url: `/blog/article.html?slug=${article.slug}` }
    ], CONFIG.site.urlBase), 'schema-breadcrumb');
    injecterJsonLd(schemaSiteWeb(CONFIG.site), 'schema-site');
  },

  /* ─── Page portfolio ─── */
  initialiserPortfolio({ projets = [] }) {
    MetaInjector.definir({
      titre:       `Portfolio — ${CONFIG.site.nomSite}`,
      description: `Découvrez les projets de ${CONFIG.site.auteur} en cybersécurité, réseaux et développement.`,
      canonical:   CONFIG.site.urlBase + '/portfolio/',
      type:        'website'
    });

    injecterJsonLd(schemaPortfolio(projets, CONFIG.site), 'schema-portfolio');
    injecterJsonLd(schemaBreadcrumb([
      { nom: 'Accueil',    url: '/' },
      { nom: 'Portfolio',  url: '/portfolio/' }
    ], CONFIG.site.urlBase), 'schema-breadcrumb');
    injecterJsonLd(schemaSiteWeb(CONFIG.site), 'schema-site');
  },

  /* ─── Page générique (erreur, contact...) ─── */
  initialiserPage({ titre, description, canonical, noindex = false, miettes = [] }) {
    MetaInjector.definir({ titre, description, canonical, noindex });
    if (miettes.length) {
      injecterJsonLd(schemaBreadcrumb(miettes, CONFIG.site.urlBase), 'schema-breadcrumb');
    }
  }
};

/* ─── Utilitaires internes ─── */

function _titreListeBlog({ categorie, tag, recherche, categories, page }) {
  if (recherche) return `Recherche : "${recherche}" — Blog | ${CONFIG.site.nomSite}`;
  if (categorie) {
    const cat = categories?.find((c) => c.id === categorie || c.slug === categorie);
    if (cat) return `${cat.nom} — Blog | ${CONFIG.site.nomSite}`;
  }
  if (tag)    return `#${tag} — Blog | ${CONFIG.site.nomSite}`;
  if (page > 1) return `Blog — Page ${page} | ${CONFIG.site.nomSite}`;
  return `Blog — Cybersécurité, Réseaux & Ingénierie | ${CONFIG.site.nomSite}`;
}

function _queryCanonique({ page, categorie, tag, q }) {
  const p = new URLSearchParams();
  if (page > 1)  p.set('page', String(page));
  if (categorie) p.set('categorie', categorie);
  if (tag)       p.set('tag', tag);
  if (q)         p.set('q', q);
  const s = p.toString();
  return s ? `?${s}` : '';
}
