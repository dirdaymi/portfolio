/**
 * @fileoverview Injecteur SEO dynamique — title, description, OG, Twitter Card, canonical
 * Vise Lighthouse SEO 100 : toutes les balises requises sont couvertes.
 */

export const MetaInjector = {

  /**
   * Met à jour toutes les balises SEO d'une page.
   *
   * @param {Object} opts
   * @param {string}  opts.titre              - Titre de la page (requis)
   * @param {string}  opts.description        - Méta description (requis)
   * @param {string}  [opts.canonical]        - URL canonique absolue
   * @param {string}  [opts.image]            - URL absolue image OG (1200×630)
   * @param {string}  [opts.imageAlt]         - Alt de l'image OG
   * @param {'website'|'article'} [opts.type] - Type OG
   * @param {string}  [opts.locale]           - Locale (défaut: fr_FR)
   * @param {string}  [opts.auteur]           - Nom de l'auteur (article)
   * @param {string}  [opts.datePublication]  - ISO date (article)
   * @param {string}  [opts.dateModification] - ISO date (article)
   * @param {boolean} [opts.noindex]          - Si true → noindex, nofollow
   * @param {string}  [opts.nomSite]          - Nom du site (pour og:site_name)
   */
  definir(opts) {
    const {
      titre,
      description,
      canonical,
      image,
      imageAlt       = '',
      type           = 'website',
      locale         = 'fr_FR',
      auteur,
      datePublication,
      dateModification,
      noindex        = false,
      nomSite        = 'AM Louki — Portfolio Éditorial'
    } = opts;

    if (!titre || !description) {
      console.warn('[MetaInjector] titre et description sont requis pour un SEO optimal.');
    }

    /* ── Title ── */
    const titrePage = titre?.includes(nomSite) ? titre : `${titre} | ${nomSite}`;
    document.title = titrePage;
    _defMeta('property', 'og:title', titre);
    _defMeta('name',     'twitter:title', titre);

    /* ── Description ── */
    _defMeta('name',     'description',          description);
    _defMeta('property', 'og:description',       description);
    _defMeta('name',     'twitter:description',  description);

    /* ── Canonical ── */
    if (canonical) {
      let balise = document.querySelector('link[rel="canonical"]');
      if (!balise) {
        balise = document.createElement('link');
        balise.rel = 'canonical';
        document.head.appendChild(balise);
      }
      balise.href = canonical;
      _defMeta('property', 'og:url', canonical);
    }

    /* ── Type & locale ── */
    _defMeta('property', 'og:type',      type);
    _defMeta('property', 'og:locale',    locale);
    _defMeta('property', 'og:site_name', nomSite);

    /* ── Image ── */
    if (image) {
      _defMeta('property', 'og:image',        image);
      _defMeta('property', 'og:image:alt',    imageAlt || titre);
      _defMeta('property', 'og:image:width',  '1200');
      _defMeta('property', 'og:image:height', '630');
      _defMeta('property', 'og:image:type',   'image/png');
      _defMeta('name',     'twitter:card',    'summary_large_image');
      _defMeta('name',     'twitter:image',   image);
      _defMeta('name',     'twitter:image:alt', imageAlt || titre);
    } else {
      _defMeta('name', 'twitter:card', 'summary');
    }

    /* ── Article-specific ── */
    if (type === 'article') {
      if (auteur)           _defMeta('name',     'author',                    auteur);
      if (auteur)           _defMeta('property', 'article:author',            auteur);
      if (datePublication)  _defMeta('property', 'article:published_time',    datePublication);
      if (dateModification) _defMeta('property', 'article:modified_time',     dateModification);
      _defMeta('property', 'article:section', 'Cybersécurité & Réseaux');
    }

    /* ── Robots ── */
    _defMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');

    /* ── Langue ── */
    document.documentElement.setAttribute('lang', locale.split('_')[0] || 'fr');
  },

  /**
   * Met à jour uniquement le titre (ex : après navigation SPA)
   * @param {string} titre
   */
  mettreAJourTitre(titre) {
    if (titre) document.title = titre;
  },

  /**
   * Force noindex sur la page courante (ex: page admin, erreur 404)
   */
  noindex() {
    _defMeta('name', 'robots', 'noindex, nofollow');
  }
};

/* ═══════════════════════════════════════════════════════
   UTILITAIRE INTERNE
═══════════════════════════════════════════════════════ */

/**
 * Crée ou met à jour une balise <meta>
 * @param {'name'|'property'} attribut
 * @param {string} valeurAttr
 * @param {string} contenu
 */
function _defMeta(attribut, valeurAttr, contenu) {
  if (contenu === undefined || contenu === null || contenu === '') return;

  let balise = document.querySelector(`meta[${attribut}="${valeurAttr}"]`);
  if (!balise) {
    balise = document.createElement('meta');
    balise.setAttribute(attribut, valeurAttr);
    document.head.appendChild(balise);
  }
  balise.setAttribute('content', String(contenu));
}
