/**
 * @fileoverview Moteur de blog — orchestrateur principal
 * Détecte le contexte (liste / article) et délègue au bon module.
 */

import { stockage } from '../storage/storage-manager.js';
import { CONFIG }   from '../core/config.js';
import { MetaInjector } from '../seo/meta-injector.js';
import {
  injecterJsonLd,
  schemaBlog,
  schemaBreadcrumb,
  schemaBlogPosting
} from '../seo/json-ld.js';
import { initialiserIcones } from '../ui/lucide-init.js';
import { initialiserLazyLoading } from '../images/lazy-loader.js';
import { rendreListe }         from './liste-articles.js';
import { rendreArticle }       from './rendu-article.js';
import { initialiserRecherche } from './recherche.js';

/* ═══════════════════════════════════════════════════════
   POINT D'ENTRÉE PRINCIPAL
═══════════════════════════════════════════════════════ */

export async function initialiserBlog() {
  const estListe   = !!document.getElementById('liste-articles');
  const estArticle = !!document.getElementById('contenu-article');

  try {
    await stockage.initialiser();
  } catch (err) {
    console.error('[Blog] Erreur initialisation stockage :', err);
  }

  if (estListe)   await _initialiserListe();
  if (estArticle) await _initialiserArticle();

  /* Icônes après le rendu complet */
  await initialiserIcones();
}

/* ─── LISTE ─── */

async function _initialiserListe() {
  const params    = new URLSearchParams(window.location.search);
  const page      = Math.max(1, parseInt(params.get('page') || '1', 10));
  const categorie = params.get('categorie') || null;
  const tag       = params.get('tag')       || null;
  const recherche = params.get('q')         || '';

  let articles = [], total = 0, categories = [], auteur = null;

  try {
    ([{ donnees: articles, total }, categories, auteur] = await Promise.all([
      stockage.obtenirArticles({
        page, parPage: 9,
        filtres: {
          ...(categorie && { categorie }),
          ...(tag       && { tag })
        },
        recherche
      }),
      stockage.obtenirCategories('blog'),
      stockage.obtenirAuteur()
    ]));
  } catch (err) {
    console.error('[Blog] Erreur chargement liste :', err);
  }

  /* SEO */
  const titreListe = _construireTitreListe({ categorie, tag, recherche, categories, page });
  MetaInjector.definir({
    titre: titreListe,
    description: `Explorez les articles de ${CONFIG.site.auteur} sur la cybersécurité, les réseaux et l'ingénierie informatique.`,
    canonical: `${CONFIG.site.urlBase}/blog/${_construireCanonique(params)}`,
    type: 'website'
  });

  injecterJsonLd(schemaBlog(CONFIG.site, articles), 'schema-blog');
  injecterJsonLd(schemaBreadcrumb([
    { nom: 'Accueil', url: '/' },
    { nom: 'Blog',    url: '/blog/' }
  ], CONFIG.site.urlBase), 'schema-breadcrumb');

  await rendreListe({ articles, total, page, parPage: 9, categories, categorieActive: categorie, tagActif: tag, recherche, auteur });

  /* Sidebar catégories */
  _remplirSidebarCategories(categories, categorie);

  initialiserRecherche();
  initialiserLazyLoading();
}

/* ─── ARTICLE ─── */

async function _initialiserArticle() {
  const params = new URLSearchParams(window.location.search);
  const slug   = params.get('slug');

  if (!slug) {
    _afficherErreurArticle('Aucun article spécifié.');
    return;
  }

  let article = null, auteur = null;

  try {
    ([article, auteur] = await Promise.all([
      stockage.obtenirArticle(slug),
      stockage.obtenirAuteur()
    ]));
  } catch (err) {
    console.error('[Blog] Erreur chargement article :', err);
  }

  if (!article) {
    _afficherErreurArticle('Article introuvable ou non publié.');
    return;
  }

  /* Articles similaires */
  let similaires = [];
  try {
    const { donnees } = await stockage.obtenirArticles({
      parPage: 4,
      filtres: article.categorie_id ? { categorie: article.categorie_id } : {}
    });
    similaires = donnees.filter((a) => a.slug !== slug).slice(0, 3);
  } catch { /* silencieux */ }

  /* SEO */
  const urlArticle = `${CONFIG.site.urlBase}/blog/article.html?slug=${slug}`;
  MetaInjector.definir({
    titre:           article.seo_titre || article.titre,
    description:     article.seo_description || article.extrait || '',
    canonical:       urlArticle,
    image:           article.image_couverture,
    imageAlt:        article.image_couverture_alt,
    type:            'article',
    auteur:          auteur?.nom || CONFIG.site.auteur,
    datePublication: article.date_publication,
    dateModification: article.date_modification,
    noindex:         article.seo_noindex || false
  });

  injecterJsonLd(schemaBlogPosting(article, auteur, CONFIG.site), 'schema-article');
  injecterJsonLd(schemaBreadcrumb([
    { nom: 'Accueil', url: '/' },
    { nom: 'Blog',    url: '/blog/' },
    { nom: article.categories?.nom || 'Article', url: `/blog/?categorie=${article.categories?.slug || ''}` },
    { nom: article.titre, url: `/blog/article.html?slug=${slug}` }
  ], CONFIG.site.urlBase), 'schema-breadcrumb');

  await rendreArticle({ article, auteur, similaires });
  initialiserLazyLoading();
}

/* ─── Utilitaires ─── */

function _construireTitreListe({ categorie, tag, recherche, categories, page }) {
  if (recherche) return `Recherche : "${recherche}" — Blog`;
  if (categorie) {
    const cat = categories?.find((c) => c.id === categorie || c.slug === categorie);
    if (cat) return `${cat.nom} — Blog`;
  }
  if (tag)    return `#${tag} — Blog`;
  if (page > 1) return `Blog — Page ${page}`;
  return 'Blog — Cybersécurité, Réseaux & Ingénierie';
}

function _construireCanonique(params) {
  const p = new URLSearchParams();
  ['page', 'categorie', 'tag', 'q'].forEach((cle) => {
    const val = params.get(cle);
    if (val && !(cle === 'page' && val === '1')) p.set(cle, val);
  });
  const str = p.toString();
  return str ? `?${str}` : '';
}

function _remplirSidebarCategories(categories, active) {
  const zone = document.getElementById('sidebar-categories');
  if (!zone || !categories?.length) return;

  zone.innerHTML = `<li><a href="/blog/"${!active ? ' aria-current="true" style="font-weight:700;"' : ''}>Tous les articles</a></li>`;
  categories.forEach((c) => {
    const li = document.createElement('li');
    const a  = document.createElement('a');
    a.href = `/blog/?categorie=${c.slug}`;
    a.textContent = c.nom;
    if (active === c.id || active === c.slug) {
      a.setAttribute('aria-current', 'true');
      a.style.fontWeight = '700';
      a.style.color = 'var(--couleur-encre)';
    }
    li.appendChild(a);
    zone.appendChild(li);
  });
}

function _afficherErreurArticle(message) {
  const zone = document.getElementById('contenu-article');
  if (!zone) return;
  zone.innerHTML = `
    <div class="erreur-article conteneur">
      <p class="label-ui meta-editoriale">Erreur</p>
      <h1>Article non disponible</h1>
      <p class="lead">${message}</p>
      <a href="/blog/" class="bouton bouton--primaire">Retour au blog</a>
    </div>`;
}
