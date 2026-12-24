/**
 * @fileoverview Point d'entrée global — page d'accueil
 * Initialise les modules dans l'ordre de priorité.
 */

import { CONFIG } from './config.js';
import { injecterJsonLd, schemaPersonne, schemaSiteWeb } from '../seo/json-ld.js';
import { initialiserTheme } from '../ui/theme.js';
import { initialiserAccessibilite } from '../ui/accessibilite.js';
import { initialiserAccueil } from '../ui/accueil.js';

/**
 * Injecte les schémas JSON-LD de la page d'accueil
 */
function initialiserSeo() {
  const balise = document.getElementById('donnees-seo');
  if (!balise?.textContent.trim()) return;

  try {
    const { description = '', auteur = {} } = JSON.parse(balise.textContent);
    const site = { ...CONFIG.site, description };

    injecterJsonLd(schemaSiteWeb(site), 'schema-site');
    injecterJsonLd(schemaPersonne(auteur, CONFIG.site), 'schema-personne');
  } catch (erreur) {
    console.warn('[SEO] Erreur parsing données JSON-LD :', erreur.message);
  }
}

/**
 * Point d'entrée principal — initialisation séquentielle
 */
function demarrer() {
  initialiserTheme();
  initialiserAccessibilite();
  initialiserSeo();
  initialiserAccueil();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', demarrer);
} else {
  demarrer();
}
