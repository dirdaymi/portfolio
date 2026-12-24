/**
 * @fileoverview Helpers accessibilité
 */

import { $ } from '../core/utils.js';

/**
 * Gère la navigation au clavier dans le menu mobile
 * @param {HTMLElement} menu
 * @param {HTMLElement} bouton
 */
function piegerFocusMenu(menu, bouton) {
  const focusables = menu.querySelectorAll('a[href], button:not([disabled])');
  const premier = focusables[0];
  const dernier = focusables[focusables.length - 1];

  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;

    if (e.shiftKey && document.activeElement === premier) {
      e.preventDefault();
      dernier.focus();
    } else if (!e.shiftKey && document.activeElement === dernier) {
      e.preventDefault();
      premier.focus();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('est-ouverte')) {
      fermerMenu(menu, bouton);
    }
  });
}

/**
 * Ferme le menu mobile
 * @param {HTMLElement} menu
 * @param {HTMLElement} bouton
 */
export function fermerMenu(menu, bouton) {
  menu.classList.remove('est-ouverte');
  bouton.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  bouton.focus();
}

/**
 * Ouvre le menu mobile
 * @param {HTMLElement} menu
 * @param {HTMLElement} bouton
 */
export function ouvrirMenu(menu, bouton) {
  menu.classList.add('est-ouverte');
  bouton.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  const premierLien = menu.querySelector('a');
  premierLien?.focus();
}

/**
 * Initialise les fonctionnalités d'accessibilité globales
 */
export function initialiserAccessibilite() {
  const menu = $('#nav-principale');
  const bouton = $('#bouton-menu');

  if (menu && bouton) {
    piegerFocusMenu(menu, bouton);

    bouton.addEventListener('click', () => {
      const estOuvert = menu.classList.contains('est-ouverte');
      if (estOuvert) {
        fermerMenu(menu, bouton);
      } else {
        ouvrirMenu(menu, bouton);
      }
    });
  }

  if (!$('#zone-annonce')) {
    const zoneLive = document.createElement('div');
    zoneLive.id = 'zone-annonce';
    zoneLive.setAttribute('role', 'status');
    zoneLive.setAttribute('aria-live', 'polite');
    zoneLive.setAttribute('aria-atomic', 'true');
    zoneLive.className = 'sr-only';
    document.body.appendChild(zoneLive);
  }
}
