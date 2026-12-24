/**
 * @fileoverview Gestion de session persistante
 * Stockage dans localStorage avec expiration et vérification d'intégrité.
 * Indépendant de Supabase — fonctionne comme couche de cache locale.
 */

import { CONFIG } from '../core/config.js';

/** Clé de stockage localStorage */
const CLE_SESSION = 'am-louki-session';

/** Clé de stockage du profil utilisateur */
const CLE_PROFIL   = 'am-louki-profil';

export const Session = {

  /**
   * Enregistre une session Supabase dans localStorage
   * @param {object} sessionSupabase - Objet session retourné par Supabase
   */
  definir(sessionSupabase) {
    if (!sessionSupabase) return;

    const donnees = {
      accessToken:  sessionSupabase.access_token,
      refreshToken: sessionSupabase.refresh_token,
      expiresAt:    sessionSupabase.expires_at
        ? sessionSupabase.expires_at * 1000
        : Date.now() + CONFIG.admin.dureeSession,
      utilisateurId: sessionSupabase.user?.id || null,
      email:         sessionSupabase.user?.email || null,
      role:          sessionSupabase.user?.user_metadata?.role
                     || sessionSupabase.user?.app_metadata?.role
                     || null,
      enregistreeLe: Date.now()
    };

    try {
      localStorage.setItem(CLE_SESSION, JSON.stringify(donnees));
    } catch {
      console.warn('[Session] Impossible d\'écrire en localStorage.');
    }
  },

  /**
   * Récupère la session depuis localStorage
   * @returns {object|null}
   */
  obtenir() {
    try {
      const brut = localStorage.getItem(CLE_SESSION);
      if (!brut) return null;
      return JSON.parse(brut);
    } catch {
      return null;
    }
  },

  /**
   * Efface la session et le profil du localStorage
   */
  effacer() {
    try {
      localStorage.removeItem(CLE_SESSION);
      localStorage.removeItem(CLE_PROFIL);
    } catch {
      /* Silencieux — l'utilisateur sera redirigé de toute façon */
    }
  },

  /**
   * Vérifie si une session est expirée
   * @param {object} session - Session obtenue via Session.obtenir()
   * @returns {boolean}
   */
  estExpiree(session) {
    if (!session?.expiresAt) return true;
    /* Marge de 60 secondes pour éviter les conditions de course */
    return Date.now() > session.expiresAt - 60_000;
  },

  /**
   * Vérifie si une session est valide et non expirée
   * @returns {boolean}
   */
  estValide() {
    const session = this.obtenir();
    if (!session) return false;
    return !this.estExpiree(session);
  },

  /**
   * Retourne le rôle de l'utilisateur depuis la session locale
   * @returns {string|null}
   */
  obtenirRole() {
    const session = this.obtenir();
    return session?.role || null;
  },

  /**
   * Retourne l'email de l'utilisateur depuis la session locale
   * @returns {string|null}
   */
  obtenirEmail() {
    const session = this.obtenir();
    return session?.email || null;
  },

  /**
   * Retourne le token d'accès
   * @returns {string|null}
   */
  obtenirToken() {
    const session = this.obtenir();
    return session?.accessToken || null;
  },

  /**
   * Enregistre le profil utilisateur complet en cache local
   * @param {object} profil
   */
  definirProfil(profil) {
    try {
      localStorage.setItem(CLE_PROFIL, JSON.stringify({
        ...profil,
        mis_a_jour: Date.now()
      }));
    } catch { /* silencieux */ }
  },

  /**
   * Récupère le profil utilisateur depuis le cache
   * @returns {object|null}
   */
  obtenirProfil() {
    try {
      const brut = localStorage.getItem(CLE_PROFIL);
      return brut ? JSON.parse(brut) : null;
    } catch {
      return null;
    }
  }
};
