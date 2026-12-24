/**
 * @fileoverview Utilitaires partagés
 */

/**
 * Sélectionne un élément DOM avec vérification
 * @param {string} selecteur
 * @param {ParentNode} [parent=document]
 * @returns {Element|null}
 */
export function $(selecteur, parent = document) {
  return parent.querySelector(selecteur);
}

/**
 * Sélectionne plusieurs éléments DOM
 * @param {string} selecteur
 * @param {ParentNode} [parent=document]
 * @returns {NodeListOf<Element>}
 */
export function $$(selecteur, parent = document) {
  return parent.querySelectorAll(selecteur);
}

/**
 * Vérifie si l'utilisateur préfère les animations réduites
 * @returns {boolean}
 */
export function prefereMouvementReduit() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Attend le prochain frame d'animation
 * @returns {Promise<void>}
 */
export function prochainFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}
