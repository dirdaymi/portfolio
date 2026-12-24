/**
 * @fileoverview Adaptateur Supabase — implémentation complète du contrat IAdaptateurStockage
 * Toutes les requêtes Supabase passent par cet adaptateur.
 * Jamais appelé directement par le frontend — uniquement via StorageManager.
 */

import { ErreurStockage } from './interfaces.js';

export class SupabaseAdapter {

  /** @type {import('@supabase/supabase-js').SupabaseClient|null} */
  #client = null;

  /** @type {Object} */
  #config = null;

  /** @type {boolean} */
  #initialise = false;

  /**
   * @param {Object} config - CONFIG.supabase
   */
  constructor(config) {
    this.#config = config;
  }

  /* ──────────────────────────────────────
     INITIALISATION
  ────────────────────────────────────── */

  async initialiser() {
    if (this.#initialise) return;

    if (!this.#config.url || !this.#config.anonKey) {
      throw new ErreurStockage(
        'Credentials Supabase manquants. Vérifiez CONFIG.supabase.',
        'CONFIG_MANQUANTE'
      );
    }

    const { createClient } = await import(
      'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
    );

    this.#client = createClient(this.#config.url, this.#config.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });

    this.#initialise = true;
    console.info('[Supabase] Client initialisé.');
  }

  /* ──────────────────────────────────────
     ARTICLES — LECTURE PUBLIQUE
  ────────────────────────────────────── */

  async obtenirArticles({
    page = 1,
    parPage = 9,
    ordrePar = 'date_publication',
    sens = 'desc',
    filtres = {},
    recherche = ''
  } = {}) {
    const debut = (page - 1) * parPage;
    const fin   = debut + parPage - 1;

    let req = this.#client
      .from('articles')
      .select('id,slug,titre,sous_titre,extrait,image_couverture,image_couverture_alt,date_publication,temps_lecture,vues,categories(nom,slug)', { count: 'exact' })
      .eq('publie', true)
      .order(ordrePar, { ascending: sens === 'asc' })
      .range(debut, fin);

    if (filtres.categorie) req = req.eq('categorie_id', filtres.categorie);
    if (filtres.tag)       req = req.contains('tags', [filtres.tag]);
    if (recherche) {
      req = req.textSearch(
        'titre',
        recherche,
        { type: 'websearch', config: 'french' }
      );
    }

    const { data, error, count } = await req;
    if (error) throw new ErreurStockage(`Requête articles : ${error.message}`, 'REQUETE', error);

    return this.#paginer(data, count, page, parPage);
  }

  async obtenirArticle(slug) {
    const { data, error } = await this.#client
      .from('articles')
      .select('*, categories(nom,slug), profil_auteur(nom,avatar,bio_courte)')
      .eq('slug', slug)
      .eq('publie', true)
      .single();

    if (error) return null;
    return data;
  }

  /* ──────────────────────────────────────
     ARTICLES — ÉCRITURE (auth admin)
  ────────────────────────────────────── */

  async obtenirArticlesAdmin({ page = 1, parPage = 20, filtres = {} } = {}) {
    const debut = (page - 1) * parPage;
    const fin   = debut + parPage - 1;

    let req = this.#client
      .from('articles')
      .select('id,slug,titre,statut,publie,epingle,date_modification,vues,categories(nom)', { count: 'exact' })
      .order('date_modification', { ascending: false })
      .range(debut, fin);

    if (filtres.statut) req = req.eq('statut', filtres.statut);

    const { data, error, count } = await req;
    if (error) throw new ErreurStockage(`Articles admin : ${error.message}`, 'REQUETE', error);

    return this.#paginer(data, count, page, parPage);
  }

  async creerArticle(donnees) {
    const { data, error } = await this.#client
      .from('articles')
      .insert([{
        ...donnees,
        date_creation: new Date().toISOString(),
        date_modification: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) throw new ErreurStockage(`Création article : ${error.message}`, 'ECRITURE', error);
    return data;
  }

  async mettreAJourArticle(id, donnees) {
    const { data, error } = await this.#client
      .from('articles')
      .update({ ...donnees, date_modification: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new ErreurStockage(`Mise à jour article : ${error.message}`, 'ECRITURE', error);
    return data;
  }

  async supprimerArticle(id) {
    const { error } = await this.#client.from('articles').delete().eq('id', id);
    if (error) throw new ErreurStockage(`Suppression article : ${error.message}`, 'ECRITURE', error);
  }

  /* ──────────────────────────────────────
     PROJETS
  ────────────────────────────────────── */

  async obtenirProjets({ page = 1, parPage = 12, filtres = {}, recherche = '' } = {}) {
    const debut = (page - 1) * parPage;
    const fin   = debut + parPage - 1;

    let req = this.#client
      .from('projets_portfolio')
      .select('id,slug,titre,description_courte,image_principale,image_principale_alt,technologies,annee,categories(nom,slug)', { count: 'exact' })
      .eq('publie', true)
      .order('ordre_affichage', { ascending: true })
      .order('date_creation', { ascending: false })
      .range(debut, fin);

    if (filtres.categorie)   req = req.eq('categorie_id', filtres.categorie);
    if (filtres.technologie) req = req.contains('technologies', [filtres.technologie]);

    const { data, error, count } = await req;
    if (error) throw new ErreurStockage(`Requête projets : ${error.message}`, 'REQUETE', error);

    return this.#paginer(data, count, page, parPage);
  }

  async obtenirProjet(slug) {
    const { data, error } = await this.#client
      .from('projets_portfolio')
      .select('*, categories(nom,slug)')
      .eq('slug', slug)
      .eq('publie', true)
      .single();

    if (error) return null;
    return data;
  }

  async creerProjet(donnees) {
    const { data, error } = await this.#client
      .from('projets_portfolio')
      .insert([donnees])
      .select()
      .single();

    if (error) throw new ErreurStockage(`Création projet : ${error.message}`, 'ECRITURE', error);
    return data;
  }

  async mettreAJourProjet(id, donnees) {
    const { data, error } = await this.#client
      .from('projets_portfolio')
      .update({ ...donnees, date_modification: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new ErreurStockage(`Mise à jour projet : ${error.message}`, 'ECRITURE', error);
    return data;
  }

  async supprimerProjet(id) {
    const { error } = await this.#client.from('projets_portfolio').delete().eq('id', id);
    if (error) throw new ErreurStockage(`Suppression projet : ${error.message}`, 'ECRITURE', error);
  }

  /* ──────────────────────────────────────
     TAXONOMIE
  ────────────────────────────────────── */

  async obtenirCategories(type = null) {
    let req = this.#client.from('categories').select('*').order('ordre', { ascending: true });
    if (type) req = req.or(`type.eq.${type},type.eq.mixte`);

    const { data, error } = await req;
    if (error) throw new ErreurStockage(`Catégories : ${error.message}`, 'REQUETE', error);
    return data;
  }

  async obtenirTags(type = null) {
    let req = this.#client.from('tags').select('*').order('nom', { ascending: true });
    if (type) req = req.or(`type.eq.${type},type.eq.mixte`);

    const { data, error } = await req;
    if (error) throw new ErreurStockage(`Tags : ${error.message}`, 'REQUETE', error);
    return data;
  }

  /* ──────────────────────────────────────
     PARAMÈTRES
  ────────────────────────────────────── */

  async obtenirParametres() {
    const { data, error } = await this.#client.from('parametres_site').select('*');
    if (error) throw new ErreurStockage(`Paramètres : ${error.message}`, 'REQUETE', error);

    /* Transformer le tableau [{cle, valeur}] en objet plat */
    return data.reduce((acc, row) => {
      acc[row.cle] = row.valeur_json ?? row.valeur;
      return acc;
    }, {});
  }

  async mettreAJourParametre(cle, valeur) {
    const { error } = await this.#client
      .from('parametres_site')
      .upsert({ cle, valeur: String(valeur), date_modification: new Date().toISOString() });

    if (error) throw new ErreurStockage(`Mise à jour paramètre : ${error.message}`, 'ECRITURE', error);
  }

  /* ──────────────────────────────────────
     AUTEUR
  ────────────────────────────────────── */

  async obtenirAuteur() {
    const { data, error } = await this.#client
      .from('profil_auteur')
      .select('*')
      .limit(1)
      .single();

    if (error) return null;
    return data;
  }

  async mettreAJourAuteur(donnees) {
    const auteur = await this.obtenirAuteur();
    if (!auteur) throw new ErreurStockage('Profil auteur introuvable.', 'INTROUVABLE');

    const { data, error } = await this.#client
      .from('profil_auteur')
      .update({ ...donnees, date_modification: new Date().toISOString() })
      .eq('id', auteur.id)
      .select()
      .single();

    if (error) throw new ErreurStockage(`Mise à jour auteur : ${error.message}`, 'ECRITURE', error);
    return data;
  }

  /* ──────────────────────────────────────
     MÉDIAS
  ────────────────────────────────────── */

  async obtenirMedias({ page = 1, parPage = 24, filtres = {} } = {}) {
    const debut = (page - 1) * parPage;
    const fin   = debut + parPage - 1;

    let req = this.#client
      .from('medias')
      .select('*', { count: 'exact' })
      .order('date_upload', { ascending: false })
      .range(debut, fin);

    if (filtres.type)    req = req.like('type_mime', `${filtres.type}%`);
    if (filtres.dossier) req = req.eq('dossier', filtres.dossier);

    const { data, error, count } = await req;
    if (error) throw new ErreurStockage(`Médias : ${error.message}`, 'REQUETE', error);

    return this.#paginer(data, count, page, parPage);
  }

  async uploadMedia(fichier, options = {}) {
    const bucket  = options.bucket || this.#config.buckets?.images || 'images-publiques';
    const dossier = options.dossier || '/';
    const nomFichier = `${Date.now()}-${fichier.name.replace(/[^a-z0-9.\-_]/gi, '_')}`;
    const cheminStorage = `${dossier.replace(/^\//, '')}${nomFichier}`.replace(/^\//, '');

    /* Upload vers Supabase Storage */
    const { error: errUpload } = await this.#client.storage
      .from(bucket)
      .upload(cheminStorage, fichier, {
        cacheControl: '31536000',
        upsert: false,
        contentType: fichier.type
      });

    if (errUpload) {
      throw new ErreurStockage(`Upload Storage : ${errUpload.message}`, 'UPLOAD', errUpload);
    }

    /* URL publique */
    const { data: urlData } = this.#client.storage.from(bucket).getPublicUrl(cheminStorage);
    const urlPublique = urlData.publicUrl;

    /* Enregistrement en base */
    const { data: media, error: errDb } = await this.#client
      .from('medias')
      .insert([{
        nom_fichier: nomFichier,
        nom_original: fichier.name,
        url: urlPublique,
        type_mime: fichier.type,
        taille_octets: fichier.size,
        alt_text: options.altText || '',
        dossier,
        bucket,
        date_upload: new Date().toISOString()
      }])
      .select()
      .single();

    if (errDb) throw new ErreurStockage(`Enregistrement média : ${errDb.message}`, 'ECRITURE', errDb);
    return media;
  }

  async supprimerMedia(id) {
    /* Récupérer le média pour connaître le chemin */
    const { data: media } = await this.#client.from('medias').select('url,bucket').eq('id', id).single();

    if (media) {
      /* Supprimer de Storage */
      const chemin = media.url.split('/').slice(-1)[0];
      await this.#client.storage.from(media.bucket).remove([chemin]);
    }

    const { error } = await this.#client.from('medias').delete().eq('id', id);
    if (error) throw new ErreurStockage(`Suppression média : ${error.message}`, 'ECRITURE', error);
  }

  /* ──────────────────────────────────────
     UTILITAIRE INTERNE
  ────────────────────────────────────── */

  #paginer(donnees, total, page, parPage) {
    return {
      donnees: donnees ?? [],
      total: total ?? 0,
      page,
      parPage,
      aPageSuivante: (page - 1) * parPage + (donnees?.length ?? 0) < (total ?? 0),
      aPagePrecedente: page > 1
    };
  }
}
