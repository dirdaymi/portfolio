/**
 * @fileoverview Contrats d'interface pour la couche stockage
 *
 * Tout adaptateur DOIT implémenter toutes ces méthodes.
 * Ce fichier sert de documentation contractuelle et de référence JSDoc.
 * Aucune logique — uniquement des typedefs et des descriptions.
 */

/* ═══════════════════════════════════════════════════════
   TYPES PARTAGÉS
═══════════════════════════════════════════════════════ */

/**
 * @typedef {Object} ResultatPagine
 * @property {Array<Object>} donnees     - Entrées de la page courante
 * @property {number}        total       - Nombre total d'entrées
 * @property {number}        page        - Numéro de page courante (1-indexed)
 * @property {number}        parPage     - Taille de la page
 * @property {boolean}       aPageSuivante
 * @property {boolean}       aPagePrecedente
 */

/**
 * @typedef {Object} OptionsRequete
 * @property {number}  [page=1]
 * @property {number}  [parPage=9]
 * @property {string}  [ordrePar='date_publication']
 * @property {string}  [sens='desc']   - 'asc' | 'desc'
 * @property {Object}  [filtres]       - ex: { categorie: 'uuid', publie: true }
 * @property {string}  [recherche]     - Terme de recherche full-text
 */

/**
 * @typedef {Object} DonneesArticle
 * @property {string}  titre
 * @property {string}  slug
 * @property {string}  contenu_html
 * @property {string}  [contenu_markdown]
 * @property {string}  [extrait]
 * @property {string}  [image_couverture]
 * @property {string}  [image_couverture_alt]
 * @property {string}  [categorie_id]
 * @property {string}  [statut='brouillon']
 * @property {boolean} [publie=false]
 * @property {boolean} [epingle=false]
 * @property {string}  [seo_titre]
 * @property {string}  [seo_description]
 * @property {string[]}[seo_mots_cles]
 * @property {boolean} [seo_noindex=false]
 */

/**
 * @typedef {Object} DonneesProjet
 * @property {string}  titre
 * @property {string}  slug
 * @property {string}  [description]
 * @property {string}  [description_courte]
 * @property {string}  [contenu_html]
 * @property {string}  [client]
 * @property {number}  [annee]
 * @property {string}  [categorie_id]
 * @property {Object[]}[images]
 * @property {string}  [image_principale]
 * @property {string}  [image_principale_alt]
 * @property {string[]}[technologies]
 * @property {Object}  [liens]
 * @property {boolean} [publie=false]
 * @property {boolean} [epingle=false]
 * @property {number}  [ordre_affichage=0]
 */

/**
 * @typedef {Object} DonneesMedia
 * @property {string} nom_fichier
 * @property {string} url
 * @property {string} [url_miniature]
 * @property {string} [type_mime]
 * @property {number} [taille_octets]
 * @property {number} [largeur]
 * @property {number} [hauteur]
 * @property {string} [alt_text]
 * @property {string} [legende]
 * @property {string} [dossier='/']
 * @property {string} [bucket='images-publiques']
 */

/**
 * @typedef {Object} OptionsUpload
 * @property {string} [preset='couverture'] - Preset de compression
 * @property {string} [dossier='/']
 * @property {string} [bucket]
 * @property {string} [altText]
 */

/* ═══════════════════════════════════════════════════════
   INTERFACE ADAPTATEUR
   Chaque adaptateur doit exposer ces méthodes.
═══════════════════════════════════════════════════════ */

/**
 * @interface IAdaptateurStockage
 *
 * ARTICLES
 *   async initialiser(): Promise<void>
 *   async obtenirArticles(options: OptionsRequete): Promise<ResultatPagine>
 *   async obtenirArticle(slug: string): Promise<Object|null>
 *   async creerArticle(donnees: DonneesArticle): Promise<Object>
 *   async mettreAJourArticle(id: string, donnees: Partial<DonneesArticle>): Promise<Object>
 *   async supprimerArticle(id: string): Promise<void>
 *
 * PROJETS
 *   async obtenirProjets(options: OptionsRequete): Promise<ResultatPagine>
 *   async obtenirProjet(slug: string): Promise<Object|null>
 *   async creerProjet(donnees: DonneesProjet): Promise<Object>
 *   async mettreAJourProjet(id: string, donnees: Partial<DonneesProjet>): Promise<Object>
 *   async supprimerProjet(id: string): Promise<void>
 *
 * TAXONOMIE
 *   async obtenirCategories(type?: string): Promise<Array>
 *   async obtenirTags(type?: string): Promise<Array>
 *
 * PARAMÈTRES
 *   async obtenirParametres(): Promise<Object>
 *   async mettreAJourParametre(cle: string, valeur: any): Promise<void>
 *
 * MÉDIAS
 *   async obtenirMedias(options: OptionsRequete): Promise<ResultatPagine>
 *   async uploadMedia(fichier: File, options: OptionsUpload): Promise<DonneesMedia>
 *   async supprimerMedia(id: string): Promise<void>
 *
 * AUTEUR
 *   async obtenirAuteur(): Promise<Object|null>
 *   async mettreAJourAuteur(donnees: Object): Promise<Object>
 */

/**
 * Erreur personnalisée pour la couche stockage
 */
export class ErreurStockage extends Error {
  /**
   * @param {string} message
   * @param {string} [code]
   * @param {Error}  [cause]
   */
  constructor(message, code = 'ERREUR_STOCKAGE', cause = null) {
    super(message);
    this.name = 'ErreurStockage';
    this.code = code;
    if (cause) this.cause = cause;
  }
}
