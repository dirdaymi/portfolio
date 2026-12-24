/**
 * @fileoverview Gestionnaire d'authentification Supabase
 * Façade principale pour toutes les opérations d'auth.
 * Dépend de : config.js, session.js
 */

import { CONFIG } from '../core/config.js';
import { Session } from './session.js';

/* ——————————————————————————————————————————
   Client Supabase — chargé à la demande
—————————————————————————————————————————— */

/** @type {import('@supabase/supabase-js').SupabaseClient|null} */
let _client = null;

/**
 * Initialise et retourne le client Supabase (singleton)
 * @returns {Promise<import('@supabase/supabase-js').SupabaseClient>}
 * @throws {Error} Si les credentials ne sont pas configurés
 */
async function obtenirClient() {
  if (_client) return _client;

  const { url, anonKey } = CONFIG.supabase;

  if (!url || !anonKey) {
    throw new Error('[Auth] Credentials Supabase non configurés. Vérifiez CONFIG.supabase.');
  }

  const { createClient } = await import(
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
  );

  _client = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'am-louki-auth'
    }
  });

  /* Écoute les changements d'état d'authentification */
  _client.auth.onAuthStateChange((evenement, sessionSupabase) => {
    if (evenement === 'SIGNED_IN' && sessionSupabase) {
      Session.definir(sessionSupabase);
    } else if (evenement === 'SIGNED_OUT') {
      Session.effacer();
    } else if (evenement === 'TOKEN_REFRESHED' && sessionSupabase) {
      Session.definir(sessionSupabase);
    }
  });

  return _client;
}

/* ——————————————————————————————————————————
   Module Auth — API publique
—————————————————————————————————————————— */

export const Auth = {

  /**
   * Connexion par email et mot de passe
   * @param {string} email
   * @param {string} motDePasse
   * @returns {Promise<{succes: boolean, erreur?: string, utilisateur?: object}>}
   */
  async connecter(email, motDePasse) {
    try {
      const client = await obtenirClient();

      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: motDePasse
      });

      if (error) {
        /* Message générique pour éviter l'énumération utilisateurs */
        console.error('[Auth] Échec connexion :', error.message);
        return { succes: false, erreur: 'Identifiants invalides. Veuillez réessayer.' };
      }

      Session.definir(data.session);
      return { succes: true, utilisateur: data.user };

    } catch (erreur) {
      console.error('[Auth] Erreur inattendue :', erreur.message);
      return { succes: false, erreur: 'Erreur de connexion. Vérifiez votre connexion internet.' };
    }
  },

  /**
   * Déconnexion de l'utilisateur courant
   * @returns {Promise<void>}
   */
  async deconnecter() {
    try {
      const client = await obtenirClient();
      await client.auth.signOut();
    } catch (erreur) {
      console.warn('[Auth] Erreur lors de la déconnexion :', erreur.message);
    } finally {
      Session.effacer();
    }
  },

  /**
   * Récupère la session active (Supabase ou locale)
   * @returns {Promise<object|null>}
   */
  async obtenirSession() {
    /* Vérifier d'abord le cache local */
    const sessionLocale = Session.obtenir();
    if (sessionLocale && !Session.estExpiree(sessionLocale)) {
      return sessionLocale;
    }

    /* Aucune session locale — tenter Supabase si configuré */
    if (!CONFIG.supabase.url) return null;

    try {
      const client = await obtenirClient();
      const { data, error } = await client.auth.getSession();

      if (error || !data.session) return null;

      Session.definir(data.session);
      return data.session;
    } catch {
      return null;
    }
  },

  /**
   * Récupère l'utilisateur actuellement connecté
   * @returns {Promise<object|null>}
   */
  async obtenirUtilisateur() {
    const session = await this.obtenirSession();
    if (!session) return null;

    try {
      const client = await obtenirClient();
      const { data, error } = await client.auth.getUser();
      if (error) return null;
      return data.user;
    } catch {
      return null;
    }
  },

  /**
   * Vérifie si l'utilisateur a le rôle admin
   * Repose sur les métadonnées utilisateur Supabase (user_metadata.role)
   * @returns {Promise<boolean>}
   */
  async estAdmin() {
    const utilisateur = await this.obtenirUtilisateur();
    if (!utilisateur) return false;

    const role = utilisateur.user_metadata?.role
      || utilisateur.app_metadata?.role;

    return role === 'admin' || role === 'super_admin';
  },

  /**
   * Vérifie si une session est active (sans vérifier le rôle)
   * @returns {Promise<boolean>}
   */
  async estAuthentifie() {
    const session = await this.obtenirSession();
    return session !== null;
  },

  /**
   * Demande de réinitialisation de mot de passe
   * @param {string} email
   * @returns {Promise<{succes: boolean, erreur?: string}>}
   */
  async reinitialiserMotDePasse(email) {
    try {
      const client = await obtenirClient();
      const { error } = await client.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: `${CONFIG.site.urlBase}/admin/connexion.html?reinitialisation=true` }
      );

      if (error) throw error;
      return { succes: true };
    } catch (erreur) {
      return { succes: false, erreur: 'Impossible d\'envoyer l\'email de réinitialisation.' };
    }
  }
};
