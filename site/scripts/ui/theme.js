/**
 * @fileoverview Gestion du thème clair/sombre (auto + manuel)
 */

const CLE_STOCKAGE = 'theme-preference';

/**
 * Applique le thème sur l'élément racine
 * @param {'clair'|'sombre'|null} theme - null pour suivre le système
 */
export function appliquerTheme(theme) {
  const racine = document.documentElement;

  if (theme === 'clair' || theme === 'sombre') {
    racine.setAttribute('data-theme', theme);
    localStorage.setItem(CLE_STOCKAGE, theme);
  } else {
    racine.removeAttribute('data-theme');
    localStorage.removeItem(CLE_STOCKAGE);
  }

  mettreAJourBoutonTheme();
}

/**
 * Bascule entre clair, sombre et automatique
 */
export function basculerTheme() {
  const actuel = localStorage.getItem(CLE_STOCKAGE);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  if (!actuel) {
    appliquerTheme(prefersDark ? 'clair' : 'sombre');
  } else if (actuel === 'clair') {
    appliquerTheme('sombre');
  } else {
    appliquerTheme(null);
  }
}

/**
 * Met à jour l'icône et le label du bouton thème
 */
function mettreAJourBoutonTheme() {
  const bouton = document.getElementById('bouton-theme');
  if (!bouton) return;

  const theme = localStorage.getItem(CLE_STOCKAGE);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const estSombre = theme === 'sombre' || (!theme && prefersDark);

  bouton.setAttribute('aria-label', estSombre ? 'Activer le thème clair' : 'Activer le thème sombre');
  bouton.setAttribute('aria-pressed', estSombre ? 'true' : 'false');
}

/**
 * Initialise le gestionnaire de thème
 */
export function initialiserTheme() {
  const sauvegarde = localStorage.getItem(CLE_STOCKAGE);
  if (sauvegarde === 'clair' || sauvegarde === 'sombre') {
    appliquerTheme(sauvegarde);
  }

  const bouton = document.getElementById('bouton-theme');
  bouton?.addEventListener('click', basculerTheme);

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!localStorage.getItem(CLE_STOCKAGE)) {
      mettreAJourBoutonTheme();
    }
  });

  mettreAJourBoutonTheme();
}
