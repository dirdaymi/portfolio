/**
 * @fileoverview StorageManager — Façade centrale de la couche stockage
 *
 * RÈGLE ABSOLUE : Le frontend ne doit JAMAIS appeler Supabase directement.
 * Toutes les opérations de données passent par ce module.
 *
 * Architecture :
 *   Frontend → StorageManager → [Adaptateur actif] → [Source de données]
 *
 * Usage :
 *   import { stockage } from '/scripts/storage/storage-manager.js';
 *   const articles = await stockage.obtenirArticles({ page: 1 });
 */

import { CONFIG } from '../core/config.js';
import { SupabaseAdapter }  from './supabase.adapter.js';
import { LocalJsonAdapter } from './local-json.adapter.js';
import { CacheAdapter }     from './cache.adapter.js';
import { ErreurStockage }   from './interfaces.js';

/* ═══════════════════════════════════════════════════════
   CLASSE STORAGE MANAGER
═══════════════════════════════════════════════════════ */

class StorageManager {

  /** @type {import('./supabase.adapter.js').SupabaseAdapter|import('./local-json.adapter.js').LocalJsonAdapter|null} */
  #adaptateur = null;

  /** @type {CacheAdapter} */
  #cache = null;

  /** @type {'supabase'|'local'} */
  #mode = 'local';

  /** @type {boolean} */
  #initialise = false;

  /** @type {Promise<void>|null} Verrou d'initialisation */
  #promesseInit = null;

  /* ──────────────────────────────────────
     INITIALISATION
  ────────────────────────────────────── */

  /**
   * Initialise le StorageManager (idempotent)
   * @returns {Promise<void>}
   */
  async initialiser() {
    /* Éviter les initialisations concurrentes */
    if (this.#initialise) return;
    if (this.#promesseInit) return this.#promesseInit;

    this.#promesseInit = this.#effectuerInitialisation();
    await this.#promesseInit;
    this.#promesseInit = null;
  }

  async #effectuerInitialisation() {
    this.#cache = new CacheAdapter();
    this.#mode  = CONFIG.mode ?? 'local';

    if (this.#mode === 'supabase') {
      this.#adaptateur = new SupabaseAdapter(CONFIG.supabase);
    } else {
      this.#adaptateur = new LocalJsonAdapter('/data/');
    }

    await this.#adaptateur.initialiser();
    this.#initialise = true;
    console.info(`[StorageManager] Mode : ${this.#mode}`);
  }

  /**
   * Garantit que le manager est initialisé avant toute opération
   */
  async #assurer() {
    if (!this.#initialise) await this.initialiser();
  }

  /* ──────────────────────────────────────
     CACHE AUTOMATIQUE
  ────────────────────────────────────── */

  /**
   * Exécute une requête avec cache automatique
   * @template T
   * @param {string}            cle  - Clé de cache unique
   * @param {() => Promise<T>}  fn   - Fonction source de données
   * @param {number}            [ttl]
   * @returns {Promise<T>}
   */
  async #avecCache(cle, fn, ttl) {
    const enCache = this.#cache.obtenir(cle);
    if (enCache !== null) return enCache;

    const resultat = await fn();
    this.#cache.definir(cle, resultat, ttl);
    return resultat;
  }

  /* ──────────────────────────────────────
     ARTICLES
  ────────────────────────────────────── */

  /**
   * Récupère une page d'articles publiés
   * @param {import('./interfaces.js').OptionsRequete} [options]
   * @returns {Promise<import('./interfaces.js').ResultatPagine>}
   */
  async obtenirArticles(options = {}) {
    await this.#assurer();
    const cle = `articles:${JSON.stringify(options)}`;
    return this.#avecCache(cle, () => this.#adaptateur.obtenirArticles(options));
  }

  /**
   * Récupère un article par son slug
   * @param {string} slug
   * @returns {Promise<Object|null>}
   */
  async obtenirArticle(slug) {
    await this.#assurer();
    return this.#avecCache(
      `article:${slug}`,
      () => this.#adaptateur.obtenirArticle(slug)
    );
  }

  /**
   * Récupère tous les articles pour l'admin (pas de filtre publie)
   * @param {import('./interfaces.js').OptionsRequete} [options]
   */
  async obtenirArticlesAdmin(options = {}) {
    await this.#assurer();
    /* Pas de cache pour les données admin (doivent être fraîches) */
    return this.#adaptateur.obtenirArticlesAdmin?.(options)
      ?? this.#adaptateur.obtenirArticles(options);
  }

  /**
   * Crée un nouvel article
   * @param {import('./interfaces.js').DonneesArticle} donnees
   * @returns {Promise<Object>}
   */
  async creerArticle(donnees) {
    await this.#assurer();
    const resultat = await this.#adaptateur.creerArticle(donnees);
    this.#cache.invaliderPrefixe('articles:');
    return resultat;
  }

  /**
   * Met à jour un article existant
   * @param {string} id
   * @param {Partial<import('./interfaces.js').DonneesArticle>} donnees
   * @returns {Promise<Object>}
   */
  async mettreAJourArticle(id, donnees) {
    await this.#assurer();
    const resultat = await this.#adaptateur.mettreAJourArticle(id, donnees);
    this.#cache.invaliderPrefixe('articles:');
    if (donnees.slug) this.#cache.invalider(`article:${donnees.slug}`);
    return resultat;
  }

  /**
   * Supprime un article
   * @param {string} id
   */
  async supprimerArticle(id) {
    await this.#assurer();
    await this.#adaptateur.supprimerArticle(id);
    this.#cache.invaliderPrefixe('articles:');
  }

  /* ──────────────────────────────────────
     PROJETS
  ────────────────────────────────────── */

  /**
   * @param {import('./interfaces.js').OptionsRequete} [options]
   * @returns {Promise<import('./interfaces.js').ResultatPagine>}
   */
  async obtenirProjets(options = {}) {
    await this.#assurer();
    const cle = `projets:${JSON.stringify(options)}`;
    return this.#avecCache(cle, () => this.#adaptateur.obtenirProjets(options));
  }

  async obtenirProjet(slug) {
    await this.#assurer();
    return this.#avecCache(
      `projet:${slug}`,
      () => this.#adaptateur.obtenirProjet(slug)
    );
  }

  async creerProjet(donnees) {
    await this.#assurer();
    const resultat = await this.#adaptateur.creerProjet(donnees);
    this.#cache.invaliderPrefixe('projets:');
    return resultat;
  }

  async mettreAJourProjet(id, donnees) {
    await this.#assurer();
    const resultat = await this.#adaptateur.mettreAJourProjet(id, donnees);
    this.#cache.invaliderPrefixe('projets:');
    if (donnees.slug) this.#cache.invalider(`projet:${donnees.slug}`);
    return resultat;
  }

  async supprimerProjet(id) {
    await this.#assurer();
    await this.#adaptateur.supprimerProjet(id);
    this.#cache.invaliderPrefixe('projets:');
  }

  /* ──────────────────────────────────────
     TAXONOMIE
  ────────────────────────────────────── */

  /**
   * @param {string} [type] - 'blog' | 'portfolio' | 'mixte'
   */
  async obtenirCategories(type = null) {
    await this.#assurer();
    return this.#avecCache(
      `categories:${type ?? 'tous'}`,
      () => this.#adaptateur.obtenirCategories(type),
      15 * 60 * 1000   /* 15 min — données peu volatiles */
    );
  }

  async obtenirTags(type = null) {
    await this.#assurer();
    return this.#avecCache(
      `tags:${type ?? 'tous'}`,
      () => this.#adaptateur.obtenirTags(type),
      15 * 60 * 1000
    );
  }

  /* ──────────────────────────────────────
     PARAMÈTRES
  ────────────────────────────────────── */

  async obtenirParametres() {
    await this.#assurer();
    return this.#avecCache(
      'parametres',
      () => this.#adaptateur.obtenirParametres(),
      30 * 60 * 1000   /* 30 min */
    );
  }

  async mettreAJourParametre(cle, valeur) {
    await this.#assurer();
    await this.#adaptateur.mettreAJourParametre(cle, valeur);
    this.#cache.invalider('parametres');
  }

  /* ──────────────────────────────────────
     AUTEUR
  ────────────────────────────────────── */

  async obtenirAuteur() {
    await this.#assurer();
    return this.#avecCache(
      'auteur',
      () => this.#adaptateur.obtenirAuteur(),
      30 * 60 * 1000
    );
  }

  async mettreAJourAuteur(donnees) {
    await this.#assurer();
    const resultat = await this.#adaptateur.mettreAJourAuteur(donnees);
    this.#cache.invalider('auteur');
    return resultat;
  }

  /* ──────────────────────────────────────
     MÉDIAS
  ────────────────────────────────────── */

  /**
   * @param {import('./interfaces.js').OptionsRequete} [options]
   */
  async obtenirMedias(options = {}) {
    await this.#assurer();
    /* Médias jamais mis en cache (fraîcheur critique) */
    return this.#adaptateur.obtenirMedias(options);
  }

  /**
   * @param {File}   fichier
   * @param {import('./interfaces.js').OptionsUpload} [options]
   */
  async uploadMedia(fichier, options = {}) {
    await this.#assurer();
    return this.#adaptateur.uploadMedia(fichier, options);
  }

  async supprimerMedia(id) {
    await this.#assurer();
    return this.#adaptateur.supprimerMedia(id);
  }

  /* ──────────────────────────────────────
     GESTION DU MODE
  ────────────────────────────────────── */

  /**
   * Retourne le mode actif
   * @returns {'supabase'|'local'}
   */
  obtenirMode() {
    return this.#mode;
  }

  /**
   * Vide entièrement le cache
   */
  viderCache() {
    this.#cache?.vider();
  }

  /**
   * Invalide le cache d'une ressource spécifique
   * @param {string} prefixe - ex: 'articles:', 'projets:'
   */
  invaliderCache(prefixe) {
    this.#cache?.invaliderPrefixe(prefixe);
  }
}

/* ═══════════════════════════════════════════════════════
   EXPORT — Singleton partagé dans toute l'application
═══════════════════════════════════════════════════════ */

export const stockage = new StorageManager();
