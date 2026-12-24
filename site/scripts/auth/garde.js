/**
 * @fileoverview Garde de routes — Protection des pages admin
 * À importer en premier dans chaque page /admin/*.html.
 * Redirige vers la page de connexion si non authentifié ou non admin.
 */

import { CONFIG } from '../core/config.js';
import { Session } from './session.js';
import { Auth } from './auth.js';

/* ——————————————————————————————————————————
   Garde principal
—————————————————————————————————————————— */

/**
 * Vérifie l'authentification et le rôle avant de rendre la page admin.
 * Masque le contenu pendant la vérification pour éviter le flash.
 *
 * @param {object} [options]
 * @param {boolean} [options.roleAdminRequis=true] - Exiger le rôle admin
 * @param {string}  [options.redirection] - URL de redirection (défaut: config)
 * @returns {Promise<{autorise: boolean, utilisateur?: object}>}
 */
export async function verifierAccesAdmin(options = {}) {
  const {
    roleAdminRequis = true,
    redirection = CONFIG.admin.cheminConnexion
  } = options;

  /* Masquer immédiatement le contenu pendant la vérification */
  _masquerContenu();

  /* 1. Vérification rapide session locale */
  if (!Session.estValide()) {
    _redirigerConnexion(redirection, 'session_expiree');
    return { autorise: false };
  }

  /* 2. Vérification du rôle depuis session locale (rapide) */
  if (roleAdminRequis) {
    const role = Session.obtenirRole();
    /* Si rôle connu localement et n'est pas admin, refus immédiat */
    if (role && role !== 'admin' && role !== 'super_admin') {
      _redirigerConnexion(redirection, 'acces_refuse');
      return { autorise: false };
    }
  }

  /* 3. Vérification complète via Supabase (si configuré) */
  if (CONFIG.supabase.url) {
    const estAuth = await Auth.estAuthentifie();
    if (!estAuth) {
      _redirigerConnexion(redirection, 'non_authentifie');
      return { autorise: false };
    }

    if (roleAdminRequis) {
      const estAdmin = await Auth.estAdmin();
      if (!estAdmin) {
        _redirigerConnexion(redirection, 'acces_refuse');
        return { autorise: false };
      }
    }

    const utilisateur = await Auth.obtenirUtilisateur();
    _afficherContenu();
    return { autorise: true, utilisateur };
  }

  /* Mode local : session locale suffisante */
  _afficherContenu();
  return { autorise: true, utilisateur: { email: Session.obtenirEmail() } };
}

/**
 * Garde simplifié — Vérifie uniquement l'authentification (sans rôle)
 * Utile pour des pages semi-protégées.
 * @param {string} [redirection]
 * @returns {Promise<boolean>}
 */
export async function verifierAuthentification(redirection = CONFIG.admin.cheminConnexion) {
  _masquerContenu();

  if (!Session.estValide()) {
    _redirigerConnexion(redirection, 'session_expiree');
    return false;
  }

  _afficherContenu();
  return true;
}

/**
 * Redirige si l'utilisateur est déjà connecté (pour la page de connexion)
 * Évite de montrer le formulaire à un admin déjà authentifié.
 * @returns {Promise<void>}
 */
export async function redirigerSiConnecte() {
  if (Session.estValide()) {
    /* Vérification renforcée si Supabase configuré */
    if (CONFIG.supabase.url) {
      const estAuth = await Auth.estAuthentifie();
      if (estAuth) {
        window.location.replace(CONFIG.admin.cheminDashboard);
        return;
      }
    } else {
      window.location.replace(CONFIG.admin.cheminDashboard);
    }
  }
}

/* ——————————————————————————————————————————
   Fonctions internes
—————————————————————————————————————————— */

/**
 * Masque le body pendant la vérification d'auth
 */
function _masquerContenu() {
  document.documentElement.style.visibility = 'hidden';
}

/**
 * Révèle le body après autorisation
 */
function _afficherContenu() {
  document.documentElement.style.visibility = '';
}

/**
 * Redirige vers la page de connexion avec la raison encodée
 * @param {string} url
 * @param {string} raison
 */
function _redirigerConnexion(url, raison) {
  const params = new URLSearchParams({
    retour: window.location.pathname,
    raison
  });
  window.location.replace(`${url}?${params.toString()}`);
}
