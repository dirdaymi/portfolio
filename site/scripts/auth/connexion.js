/**
 * @fileoverview Contrôleur du formulaire de connexion admin
 * Gère la validation, les états de chargement, les erreurs et la redirection.
 */

import { Auth } from '../auth/auth.js';
import { redirigerSiConnecte } from '../auth/garde.js';
import { CONFIG } from '../core/config.js';
import { initialiserIcones } from '../ui/lucide-init.js';

/* ——————————————————————————————————————————
   Sélecteurs DOM
—————————————————————————————————————————— */

const $ = (sel, parent = document) => parent.querySelector(sel);

/* ——————————————————————————————————————————
   Contrôleur principal
—————————————————————————————————————————— */

/**
 * Initialise la page de connexion
 */
async function initialiserConnexion() {
  /* Rediriger si déjà connecté */
  await redirigerSiConnecte();

  /* Activer les icônes */
  initialiserIcones();

  /* Lire les paramètres URL */
  _traiterParamsUrl();

  /* Attacher les événements */
  _initialiserFormulaire();
  _initialiserMotDePasseVisible();
  _initialiserLienOubli();
}

/* ——————————————————————————————————————————
   Gestion du formulaire
—————————————————————————————————————————— */

function _initialiserFormulaire() {
  const formulaire = $('#formulaire-connexion');
  if (!formulaire) return;

  formulaire.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email     = $('#champ-email')?.value?.trim() || '';
    const motDePasse = $('#champ-mot-de-passe')?.value || '';

    /* Validation côté client */
    if (!_validerFormulaire(email, motDePasse)) return;

    /* État chargement */
    _definirEtatChargement(true);
    _effacerErreurs();

    /* Tentative de connexion */
    const resultat = await Auth.connecter(email, motDePasse);

    if (resultat.succes) {
      _afficherSucces();

      /* Redirection après un bref délai visuel */
      const retour = new URLSearchParams(window.location.search).get('retour');
      const destination = _urlSure(retour) || CONFIG.admin.cheminDashboard;

      setTimeout(() => {
        window.location.replace(destination);
      }, 600);
    } else {
      _definirEtatChargement(false);
      _afficherErreur(resultat.erreur || 'Erreur de connexion.');
    }
  });
}

/**
 * Valide les champs avant soumission
 * @param {string} email
 * @param {string} motDePasse
 * @returns {boolean}
 */
function _validerFormulaire(email, motDePasse) {
  let valide = true;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    _afficherErreurChamp('champ-email', 'Adresse email invalide.');
    valide = false;
  }

  if (!motDePasse || motDePasse.length < 6) {
    _afficherErreurChamp('champ-mot-de-passe', 'Mot de passe requis (minimum 6 caractères).');
    valide = false;
  }

  return valide;
}

/* ——————————————————————————————————————————
   Gestion visibilité mot de passe
—————————————————————————————————————————— */

function _initialiserMotDePasseVisible() {
  const bouton = $('#bouton-voir-mdp');
  const champ  = $('#champ-mot-de-passe');
  if (!bouton || !champ) return;

  bouton.addEventListener('click', () => {
    const estVisible = champ.type === 'text';
    champ.type = estVisible ? 'password' : 'text';

    const icone = bouton.querySelector('[data-lucide]');
    if (icone) {
      icone.setAttribute('data-lucide', estVisible ? 'eye' : 'eye-off');
      initialiserIcones();
    }

    bouton.setAttribute(
      'aria-label',
      estVisible ? 'Afficher le mot de passe' : 'Masquer le mot de passe'
    );
  });
}

/* ——————————————————————————————————————————
   Réinitialisation mot de passe
—————————————————————————————————————————— */

function _initialiserLienOubli() {
  const lien = $('#lien-mot-de-passe-oublie');
  if (!lien) return;

  lien.addEventListener('click', async (e) => {
    e.preventDefault();

    const email = $('#champ-email')?.value?.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      _afficherErreur('Saisissez votre adresse email ci-dessus puis cliquez sur ce lien.');
      $('#champ-email')?.focus();
      return;
    }

    lien.setAttribute('aria-busy', 'true');
    lien.textContent = 'Envoi en cours...';

    const resultat = await Auth.reinitialiserMotDePasse(email);

    lien.removeAttribute('aria-busy');
    lien.textContent = 'Mot de passe oublié ?';

    if (resultat.succes) {
      _afficherMessage(
        `Un email de réinitialisation a été envoyé à ${email}.`,
        'succes'
      );
    } else {
      _afficherErreur(resultat.erreur || 'Erreur lors de l\'envoi.');
    }
  });
}

/* ——————————————————————————————————————————
   Paramètres URL
—————————————————————————————————————————— */

function _traiterParamsUrl() {
  const params = new URLSearchParams(window.location.search);
  const raison  = params.get('raison');

  const messages = {
    session_expiree: 'Votre session a expiré. Veuillez vous reconnecter.',
    acces_refuse:    'Accès refusé. Vous n\'avez pas les permissions nécessaires.',
    non_authentifie: 'Vous devez être connecté pour accéder à cette page.',
    deconnecte:      'Vous avez été déconnecté avec succès.'
  };

  if (raison && messages[raison]) {
    _afficherMessage(
      messages[raison],
      raison === 'deconnecte' ? 'succes' : 'info'
    );
  }
}

/* ——————————————————————————————————————————
   Helpers UI
—————————————————————————————————————————— */

function _definirEtatChargement(enChargement) {
  const bouton  = $('#bouton-connexion');
  const spinner = $('#spinner-connexion');
  const texte   = $('#texte-bouton-connexion');

  if (!bouton) return;

  bouton.disabled = enChargement;
  bouton.setAttribute('aria-busy', enChargement ? 'true' : 'false');

  if (spinner) spinner.hidden = !enChargement;
  if (texte) texte.textContent = enChargement ? 'Connexion...' : 'Se connecter';
}

function _afficherSucces() {
  _afficherMessage('Connexion réussie. Redirection en cours...', 'succes');
}

function _afficherErreur(message) {
  _afficherMessage(message, 'erreur');
}

function _afficherMessage(message, type = 'info') {
  const zone = $('#zone-message-connexion');
  if (!zone) return;

  zone.hidden = false;
  zone.className = `message-formulaire message-formulaire--${type}`;
  zone.setAttribute('role', type === 'erreur' ? 'alert' : 'status');
  zone.textContent = message;
}

function _afficherErreurChamp(idChamp, message) {
  const champ = $(`#${idChamp}`);
  if (!champ) return;

  champ.setAttribute('aria-invalid', 'true');
  champ.setAttribute('aria-describedby', `erreur-${idChamp}`);

  let erreurEl = $(`#erreur-${idChamp}`);
  if (!erreurEl) {
    erreurEl = document.createElement('p');
    erreurEl.id = `erreur-${idChamp}`;
    erreurEl.className = 'champ-erreur';
    champ.parentElement?.appendChild(erreurEl);
  }

  erreurEl.textContent = message;
  erreurEl.hidden = false;
}

function _effacerErreurs() {
  document.querySelectorAll('[aria-invalid]').forEach((el) => {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  });
  document.querySelectorAll('.champ-erreur').forEach((el) => {
    el.hidden = true;
    el.textContent = '';
  });
  const zone = $('#zone-message-connexion');
  if (zone) zone.hidden = true;
}

/**
 * Valide une URL de retour pour éviter les redirections ouvertes
 * @param {string|null} url
 * @returns {string|null}
 */
function _urlSure(url) {
  if (!url) return null;
  /* Accepte uniquement les chemins relatifs internes */
  if (url.startsWith('/admin/') && !url.includes('//')) return url;
  return null;
}

/* ——————————————————————————————————————————
   Démarrage
—————————————————————————————————————————— */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialiserConnexion);
} else {
  initialiserConnexion();
}
