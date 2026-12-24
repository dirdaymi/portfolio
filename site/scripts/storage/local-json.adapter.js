/**
 * @fileoverview Adaptateur JSON local — mode développement et fallback
 * Charge les fichiers /data/*.json et les expose via le contrat IAdaptateurStockage.
 * Les opérations d'écriture sont simulées (non persistées sur disque).
 */

import { ErreurStockage } from './interfaces.js';

export class LocalJsonAdapter {

  /** @type {string} Chemin de base vers les fichiers JSON */
  #basePath = '';

  /** @type {Object} Données chargées en mémoire */
  #donnees = {
    articles:   [],
    projets:    [],
    categories: [],
    tags:       [],
    parametres: {},
    auteur:     null,
    medias:     []
  };

  /** @type {boolean} */
  #initialise = false;

  /**
   * @param {string} [basePath='/data/']
   */
  constructor(basePath = '/data/') {
    this.#basePath = basePath;
  }

  /* ──────────────────────────────────────
     INITIALISATION
  ────────────────────────────────────── */

  async initialiser() {
    if (this.#initialise) return;

    const fichiers = ['articles', 'projets', 'categories', 'tags', 'parametres', 'auteur', 'medias'];

    await Promise.all(
      fichiers.map(async (nom) => {
        try {
          const res = await fetch(`${this.#basePath}${nom}.json`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          this.#donnees[nom] = await res.json();
        } catch {
          /* Valeurs par défaut si le fichier est absent */
          this.#donnees[nom] = nom === 'parametres' || nom === 'auteur' ? {} : [];
        }
      })
    );

    this.#initialise = true;
    console.info('[LocalJson] Données chargées depuis /data/');
  }

  /* ──────────────────────────────────────
     ARTICLES
  ────────────────────────────────────── */

  async obtenirArticles({
    page = 1,
    parPage = 9,
    ordrePar = 'date_publication',
    sens = 'desc',
    filtres = {},
    recherche = ''
  } = {}) {
    let articles = this.#donnees.articles.filter((a) => a.publie);

    /* Filtres */
    // On permet au filtre de vérifier à la fois l'ID strict et le slug SEO
    if (filtres.categorie) {
      articles = articles.filter(a => 
        a.categorie_id === filtres.categorie || 
        (a.categories && a.categories.slug === filtres.categorie)
      );
    }
    // ----------------------------

    if (filtres.recherche) {
      const terme = filtres.recherche.toLowerCase();
      articles = articles.filter(a =>
        a.titre.toLowerCase().includes(terme) ||
        (a.extrait || '').toLowerCase().includes(terme)
      );
    }

    articles.sort((a, b) => new Date(b.date_publication) - new Date(a.date_publication));
    const total = articles.length;
    const debut = (page - 1) * parPage;
    const donnees = articles.slice(debut, debut + parPage);

    return { donnees, total, page, parPage, aPageSuivante: debut + parPage < total, aPagePrecedente: page > 1 };
  }

  

  async obtenirArticle(slug) {
    return this.#donnees.articles.find((a) => a.slug === slug && a.publie) ?? null;
  }

  async obtenirArticlesAdmin({ page = 1, parPage = 20, filtres = {} } = {}) {
    let articles = [...this.#donnees.articles];

    if (filtres.statut) articles = articles.filter((a) => a.statut === filtres.statut);

    articles.sort((a, b) =>
      new Date(b.date_modification ?? b.date_creation) -
      new Date(a.date_modification ?? a.date_creation)
    );

    return this.#paginer(articles, page, parPage);
  }

  async creerArticle(donnees) {
    const article = {
      id: crypto.randomUUID(),
      date_creation: new Date().toISOString(),
      date_modification: new Date().toISOString(),
      vues: 0,
      statut: 'brouillon',
      publie: false,
      ...donnees
    };
    this.#donnees.articles.push(article);
    console.warn('[LocalJson] Écriture simulée — non persistée sur disque.');
    return article;
  }

  async mettreAJourArticle(id, donnees) {
    const index = this.#donnees.articles.findIndex((a) => a.id === id);
    if (index === -1) throw new ErreurStockage(`Article introuvable : ${id}`, 'INTROUVABLE');

    this.#donnees.articles[index] = {
      ...this.#donnees.articles[index],
      ...donnees,
      id,
      date_modification: new Date().toISOString()
    };
    return this.#donnees.articles[index];
  }

  async supprimerArticle(id) {
    this.#donnees.articles = this.#donnees.articles.filter((a) => a.id !== id);
    console.warn('[LocalJson] Suppression simulée — non persistée sur disque.');
  }

  /* ──────────────────────────────────────
     PROJETS
  ────────────────────────────────────── */

  async obtenirProjets({
    page = 1,
    parPage = 12,
    filtres = {},
    recherche = ''
  } = {}) {
    let projets = this.#donnees.projets.filter((p) => p.publie);

    if (filtres.categorie) {
      projets = projets.filter((p) => p.categorie_id === filtres.categorie);
    }
    if (filtres.technologie) {
      projets = projets.filter((p) => p.technologies?.includes(filtres.technologie));
    }
    if (recherche) {
      const terme = recherche.toLowerCase();
      projets = projets.filter((p) =>
        p.titre?.toLowerCase().includes(terme) ||
        p.description_courte?.toLowerCase().includes(terme)
      );
    }

    projets.sort((a, b) =>
      (a.ordre_affichage ?? 0) - (b.ordre_affichage ?? 0) ||
      new Date(b.date_creation) - new Date(a.date_creation)
    );

    return this.#paginer(projets, page, parPage);
  }

  async obtenirProjet(slug) {
    return this.#donnees.projets.find((p) => p.slug === slug && p.publie) ?? null;
  }

  async creerProjet(donnees) {
    const projet = {
      id: crypto.randomUUID(),
      date_creation: new Date().toISOString(),
      date_modification: new Date().toISOString(),
      publie: false,
      epingle: false,
      ordre_affichage: 0,
      images: [],
      liens: {},
      ...donnees
    };
    this.#donnees.projets.push(projet);
    return projet;
  }

  async mettreAJourProjet(id, donnees) {
    const index = this.#donnees.projets.findIndex((p) => p.id === id);
    if (index === -1) throw new ErreurStockage(`Projet introuvable : ${id}`, 'INTROUVABLE');

    this.#donnees.projets[index] = {
      ...this.#donnees.projets[index],
      ...donnees,
      id,
      date_modification: new Date().toISOString()
    };
    return this.#donnees.projets[index];
  }

  async supprimerProjet(id) {
    this.#donnees.projets = this.#donnees.projets.filter((p) => p.id !== id);
  }

  /* ──────────────────────────────────────
     TAXONOMIE
  ────────────────────────────────────── */

  async obtenirCategories(type = null) {
    const cats = this.#donnees.categories;
    return type ? cats.filter((c) => c.type === type || c.type === 'mixte') : cats;
  }

  async obtenirTags(type = null) {
    const tags = this.#donnees.tags;
    return type ? tags.filter((t) => t.type === type || t.type === 'mixte') : tags;
  }

  /* ──────────────────────────────────────
     PARAMÈTRES
  ────────────────────────────────────── */

  async obtenirParametres() {
    return this.#donnees.parametres ?? {};
  }

  async mettreAJourParametre(cle, valeur) {
    if (!this.#donnees.parametres) this.#donnees.parametres = {};
    this.#donnees.parametres[cle] = valeur;
    console.warn('[LocalJson] Mise à jour paramètre simulée.');
  }

  /* ──────────────────────────────────────
     AUTEUR
  ────────────────────────────────────── */

  async obtenirAuteur() {
    return this.#donnees.auteur ?? null;
  }

  async mettreAJourAuteur(donnees) {
    this.#donnees.auteur = { ...this.#donnees.auteur, ...donnees };
    return this.#donnees.auteur;
  }

  /* ──────────────────────────────────────
     MÉDIAS
  ────────────────────────────────────── */

  async obtenirMedias({ page = 1, parPage = 24, filtres = {} } = {}) {
    let medias = [...this.#donnees.medias];

    if (filtres.type) {
      medias = medias.filter((m) => m.type_mime?.startsWith(filtres.type));
    }
    if (filtres.dossier) {
      medias = medias.filter((m) => m.dossier === filtres.dossier);
    }

    return this.#paginer(medias, page, parPage);
  }

  async uploadMedia(fichier, options = {}) {
    /* En mode local, créer une URL objet temporaire */
    const urlTemp = URL.createObjectURL(fichier);
    const media = {
      id: crypto.randomUUID(),
      nom_fichier: fichier.name,
      nom_original: fichier.name,
      url: urlTemp,
      type_mime: fichier.type,
      taille_octets: fichier.size,
      alt_text: options.altText || '',
      dossier: options.dossier || '/',
      bucket: options.bucket || 'images-publiques',
      date_upload: new Date().toISOString()
    };
    this.#donnees.medias.unshift(media);
    console.warn('[LocalJson] Upload simulé — URL temporaire (révoquée au rechargement).');
    return media;
  }

  async supprimerMedia(id) {
    this.#donnees.medias = this.#donnees.medias.filter((m) => m.id !== id);
  }

  /* ──────────────────────────────────────
     UTILITAIRES INTERNES
  ────────────────────────────────────── */

  /**
   * @param {Array}  liste
   * @param {number} page
   * @param {number} parPage
   * @returns {import('./interfaces.js').ResultatPagine}
   */
  #paginer(liste, page, parPage) {
    const total = liste.length;
    const debut = (page - 1) * parPage;
    const donnees = liste.slice(debut, debut + parPage);

    return {
      donnees,
      total,
      page,
      parPage,
      aPageSuivante: debut + parPage < total,
      aPagePrecedente: page > 1
    };
  }
}
