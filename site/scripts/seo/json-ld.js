/**
 * @fileoverview JSON-LD — Schémas de données structurées complets
 * Couvre : Person, WebSite, WebPage, BlogPosting, Blog,
 *          BreadcrumbList, ItemList (portfolio), FAQPage, CreativeWork
 *
 * Référence : https://schema.org
 * Validation : https://validator.schema.org
 */

/* ═══════════════════════════════════════════════════════
   INJECTION
═══════════════════════════════════════════════════════ */

/**
 * Injecte (ou remplace) un script JSON-LD dans le <head>
 * @param {Object} schema - Objet schema.org
 * @param {string} [id='schema-principal'] - ID unique de la balise script
 */
export function injecterJsonLd(schema, id = 'schema-principal') {
  /* Nettoyer les valeurs undefined pour JSON valide */
  const propre = JSON.parse(JSON.stringify(schema, (_, v) => v === undefined ? undefined : v));

  const existant = document.getElementById(id);
  if (existant) existant.remove();

  const script = document.createElement('script');
  script.id   = id;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(propre, null, 0);
  document.head.appendChild(script);
}

/* ═══════════════════════════════════════════════════════
   SCHÉMAS
═══════════════════════════════════════════════════════ */

/* ─── Person ─── */

/**
 * @param {Object} auteur
 * @param {Object} siteConfig
 */
export function schemaPersonne(auteur, siteConfig) {
  return {
    '@context':   'https://schema.org',
    '@type':      'Person',
    '@id':        `${siteConfig.urlBase}/#person`,
    name:         auteur.nom,
    alternateName: auteur.nom_affichage || undefined,
    url:          siteConfig.urlBase,
    image: auteur.avatar ? {
      '@type':    'ImageObject',
      url:        auteur.avatar.startsWith('http') ? auteur.avatar : `${siteConfig.urlBase}${auteur.avatar}`,
      caption:    auteur.avatar_alt || `Portrait de ${auteur.nom}`
    } : undefined,
    jobTitle:     auteur.titre_metier || auteur.titre,
    description:  auteur.bio_courte || auteur.bio,
    email:        auteur.email       ? `mailto:${auteur.email}` : undefined,
    worksFor: {
      '@type': 'Organization',
      name:    'Université Mundiapolis',
      url:     'https://mundiapolis.ma'
    },
    alumniOf: {
      '@type': 'EducationalOrganization',
      name:    'Université Mundiapolis'
    },
    knowsAbout:   auteur.competences || [],
    sameAs:       Object.values(auteur.reseaux || {}).filter(Boolean),
    inLanguage:   'fr-FR'
  };
}

/* ─── WebSite ─── */

/**
 * @param {Object} siteConfig
 */
export function schemaSiteWeb(siteConfig) {
  return {
    '@context':  'https://schema.org',
    '@type':     'WebSite',
    '@id':       `${siteConfig.urlBase}/#website`,
    name:        siteConfig.nomSite,
    url:         siteConfig.urlBase,
    inLanguage:  'fr-FR',
    description: siteConfig.slogan,
    author: {
      '@id': `${siteConfig.urlBase}/#person`
    },
    publisher: {
      '@id': `${siteConfig.urlBase}/#person`
    },
    copyrightYear: new Date().getFullYear(),
    potentialAction: {
      '@type':  'SearchAction',
      target: {
        '@type':      'EntryPoint',
        urlTemplate:  `${siteConfig.urlBase}/blog/?q={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    }
  };
}

/* ─── WebPage (générique) ─── */

/**
 * @param {Object} opts
 * @param {Object} siteConfig
 */
export function schemaWebPage({ url, titre, description, dateModification }, siteConfig) {
  return {
    '@context':   'https://schema.org',
    '@type':      'WebPage',
    '@id':        url || siteConfig.urlBase,
    url:          url || siteConfig.urlBase,
    name:         titre,
    description:  description,
    inLanguage:   'fr-FR',
    isPartOf: {
      '@id': `${siteConfig.urlBase}/#website`
    },
    about: {
      '@id': `${siteConfig.urlBase}/#person`
    },
    dateModified: dateModification || new Date().toISOString()
  };
}

/* ─── BlogPosting ─── */

/**
 * @param {Object} article
 * @param {Object} auteur
 * @param {Object} siteConfig
 */
export function schemaBlogPosting(article, auteur, siteConfig) {
  const urlArticle = `${siteConfig.urlBase}/blog/article.html?slug=${article.slug}`;
  const urlImage   = article.image_couverture
    ? (article.image_couverture.startsWith('http')
        ? article.image_couverture
        : `${siteConfig.urlBase}${article.image_couverture}`)
    : undefined;

  /* Calcul du nombre de mots */
  const nbMots = article.contenu_html
    ? article.contenu_html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').length
    : undefined;

  return {
    '@context':          'https://schema.org',
    '@type':             'BlogPosting',
    '@id':               urlArticle,
    url:                 urlArticle,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id':   urlArticle
    },
    headline:            article.titre,
    name:                article.titre,
    alternativeHeadline: article.sous_titre || undefined,
    description:         article.extrait || article.seo_description || undefined,
    inLanguage:          'fr-FR',
    datePublished:       article.date_publication,
    dateModified:        article.date_modification || article.date_publication,
    image: urlImage ? {
      '@type':       'ImageObject',
      url:           urlImage,
      description:   article.image_couverture_alt || article.titre,
      width:         1200,
      height:        630
    } : undefined,
    author: {
      '@type': 'Person',
      '@id':   `${siteConfig.urlBase}/#person`,
      name:    auteur?.nom || siteConfig.auteur,
      url:     siteConfig.urlBase
    },
    publisher: {
      '@type': 'Person',
      '@id':   `${siteConfig.urlBase}/#person`,
      name:    auteur?.nom || siteConfig.auteur,
      url:     siteConfig.urlBase
    },
    isPartOf: {
      '@type': 'Blog',
      '@id':   `${siteConfig.urlBase}/blog/`
    },
    keywords:        article.seo_mots_cles?.join(', ') || article.tags?.join(', ') || undefined,
    articleSection:  article.categories?.nom || undefined,
    articleBody:     article.contenu_html
                       ? article.contenu_html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 500) + '...'
                       : undefined,
    wordCount:       nbMots,
    timeRequired:    article.temps_lecture ? `PT${article.temps_lecture}M` : undefined,
    commentCount:    0
  };
}

/* ─── Blog (liste) ─── */

/**
 * @param {Object} siteConfig
 * @param {Array}  articles
 */
export function schemaBlog(siteConfig, articles = []) {
  return {
    '@context':  'https://schema.org',
    '@type':     'Blog',
    '@id':       `${siteConfig.urlBase}/blog/`,
    url:         `${siteConfig.urlBase}/blog/`,
    name:        `Blog — ${siteConfig.nomSite}`,
    description: `Articles sur la cybersécurité, les réseaux et l'ingénierie informatique par ${siteConfig.auteur}.`,
    inLanguage:  'fr-FR',
    author: {
      '@id': `${siteConfig.urlBase}/#person`
    },
    blogPost: articles.slice(0, 10).map((a) => ({
      '@type':       'BlogPosting',
      '@id':         `${siteConfig.urlBase}/blog/article.html?slug=${a.slug}`,
      url:           `${siteConfig.urlBase}/blog/article.html?slug=${a.slug}`,
      headline:      a.titre,
      datePublished: a.date_publication,
      image:         a.image_couverture
                       ? (a.image_couverture.startsWith('http') ? a.image_couverture : `${siteConfig.urlBase}${a.image_couverture}`)
                       : undefined
    }))
  };
}

/* ─── BreadcrumbList ─── */

/**
 * @param {Array<{nom: string, url: string}>} miettes
 * @param {string} urlBase
 */
export function schemaBreadcrumb(miettes, urlBase) {
  return {
    '@context': 'https://schema.org',
    '@type':    'BreadcrumbList',
    itemListElement: miettes.map((m, i) => ({
      '@type':   'ListItem',
      position:  i + 1,
      name:      m.nom,
      item:      m.url
        ? (m.url.startsWith('http') ? m.url : `${urlBase}${m.url}`)
        : undefined
    }))
  };
}

/* ─── Portfolio (ItemList) ─── */

/**
 * @param {Array}  projets
 * @param {Object} siteConfig
 */
export function schemaPortfolio(projets, siteConfig) {
  return {
    '@context':       'https://schema.org',
    '@type':          'ItemList',
    '@id':            `${siteConfig.urlBase}/portfolio/`,
    url:              `${siteConfig.urlBase}/portfolio/`,
    name:             `Portfolio — ${siteConfig.nomSite}`,
    description:      `Projets de ${siteConfig.auteur} en cybersécurité, réseaux et développement.`,
    numberOfItems:    projets.length,
    itemListElement:  projets.map((p, i) => ({
      '@type':    'ListItem',
      position:   i + 1,
      name:       p.titre,
      url:        `${siteConfig.urlBase}/portfolio/${p.slug}/`,
      description: p.description_courte || undefined
    }))
  };
}

/* ─── CreativeWork (projet individuel) ─── */

/**
 * @param {Object} projet
 * @param {Object} auteur
 * @param {Object} siteConfig
 */
export function schemaProjet(projet, auteur, siteConfig) {
  const urlProjet = `${siteConfig.urlBase}/portfolio/${projet.slug}/`;
  return {
    '@context':    'https://schema.org',
    '@type':       'CreativeWork',
    '@id':         urlProjet,
    url:           urlProjet,
    name:          projet.titre,
    description:   projet.description_courte || projet.description,
    inLanguage:    'fr-FR',
    dateCreated:   projet.date_creation,
    dateModified:  projet.date_modification || projet.date_creation,
    author: {
      '@id':  `${siteConfig.urlBase}/#person`,
      '@type': 'Person',
      name:   auteur?.nom || siteConfig.auteur
    },
    keywords:      projet.technologies?.join(', ') || undefined,
    image:         projet.image_principale
      ? { '@type': 'ImageObject', url: `${siteConfig.urlBase}${projet.image_principale}` }
      : undefined,
    sameAs:        projet.liens?.github || undefined
  };
}

/* ─── FAQPage ─── */

/**
 * @param {Array<{question: string, reponse: string}>} items
 */
export function schemaFAQ(items) {
  return {
    '@context':    'https://schema.org',
    '@type':       'FAQPage',
    mainEntity:    items.map((item) => ({
      '@type':           'Question',
      name:              item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text:    item.reponse
      }
    }))
  };
}
