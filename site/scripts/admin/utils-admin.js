/**
 * @fileoverview Utilitaires partagés admin : toasts, navigation, déconnexion
 */
import { Auth }    from '../auth/auth.js';
import { Session } from '../auth/session.js';
import { CONFIG }  from '../core/config.js';
import { verifierAccesAdmin } from '../auth/garde.js';
import { initialiserIcones } from '../ui/lucide-init.js';

/** Initialise la barre admin commune à toutes les pages */
export async function initialiserBarreAdmin() {
  const { autorise, utilisateur } = await verifierAccesAdmin();
  if (!autorise) return false;

  initialiserIcones();

  const email = utilisateur?.email || Session.obtenirEmail();
  const el = document.getElementById('admin-email');
  if (el && email) el.textContent = email;

  const btn = document.getElementById('bouton-deconnexion');
  btn?.addEventListener('click', async () => {
    btn.disabled = true;
    await Auth.deconnecter();
    window.location.replace(`${CONFIG.admin.cheminConnexion}?raison=deconnecte`);
  });

  /* Nav active */
  const chemin = window.location.pathname;
  document.querySelectorAll('.nav-admin__lien').forEach((lien) => {
    const href = lien.getAttribute('href');
    if (href && chemin.startsWith(href) && href !== '/admin/') {
      lien.classList.add('actif');
      lien.setAttribute('aria-current', 'page');
    } else if (href === '/admin/' && chemin === '/admin/') {
      lien.classList.add('actif');
      lien.setAttribute('aria-current', 'page');
    }
  });

  return true;
}

/* ——— TOASTS ——— */

let _conteneurToast = null;

function _obtenirConteneur() {
  if (!_conteneurToast) {
    _conteneurToast = document.createElement('div');
    _conteneurToast.className = 'toast-conteneur';
    _conteneurToast.setAttribute('role', 'status');
    _conteneurToast.setAttribute('aria-live', 'polite');
    document.body.appendChild(_conteneurToast);
  }
  return _conteneurToast;
}

/**
 * Affiche un toast notification
 * @param {string} message
 * @param {'succes'|'erreur'|'info'} [type='info']
 * @param {number} [duree=3000]
 */
export function toast(message, type = 'info', duree = 3000) {
  const ct = _obtenirConteneur();
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `<span>${message}</span>`;
  ct.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.3s';
    setTimeout(() => el.remove(), 300);
  }, duree);
}

/** Formate une date ISO en français */
export function formaterDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Génère un slug depuis un texte */
export function genererSlug(texte) {
  return texte.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 80);
}

/** Débounce générique */
export function debounce(fn, delai = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delai);
  };
}
