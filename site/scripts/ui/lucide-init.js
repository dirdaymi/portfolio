/**
 * @fileoverview Initialisation des icônes Lucide (sans framework)
 */

/**
 * Crée les icônes Lucide pour tous les éléments [data-lucide]
 */
export async function initialiserIcones() {
  const elements = document.querySelectorAll('[data-lucide]');
  if (!elements.length) return;

  try {
    const { createIcons, icons } = await import('https://cdn.jsdelivr.net/npm/lucide@0.469.0/dist/esm/lucide.js');
    createIcons({ icons, attrs: { 'stroke-width': 1.75 } });
  } catch (erreur) {
    console.warn('[Lucide] Chargement des icônes impossible :', erreur.message);
  }
}
