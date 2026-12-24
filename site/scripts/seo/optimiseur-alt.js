/**
 * @fileoverview Optimiseur d'attributs alt pour les images
 * Audite, suggère et corrige les alt manquants ou non descriptifs.
 * Intégré à l'éditeur d'articles et à la médiathèque admin.
 */

/* ═══════════════════════════════════════════════════════
   MOTS INTERDITS DANS LES ALT
═══════════════════════════════════════════════════════ */

/** Préfixes/mots inutiles à éviter dans un alt */
const MOTS_INTERDITS = [
  'image', 'photo', 'img', 'image de', 'photo de',
  'icône', 'icon', 'illustration', 'image d\'', 'picture'
];

/** Longueur max recommandée pour un alt (caractères) */
const ALT_MAX = 125;

/** Longueur min significative */
const ALT_MIN = 10;

/* ═══════════════════════════════════════════════════════
   AUDIT
═══════════════════════════════════════════════════════ */

/**
 * Audite toutes les images d'un conteneur
 * @param {Element} [conteneur=document.body]
 * @returns {Array<{img: HTMLImageElement, statut: string, alt: string, suggestion: string}>}
 */
export function auditerAlts(conteneur = document.body) {
  const images = conteneur.querySelectorAll('img');
  const resultats = [];

  images.forEach((img) => {
    const alt = img.getAttribute('alt');
    const src = img.src || img.dataset.src || '';
    const nom = src.split('/').pop().split('?')[0].replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');

    /* Images décoratives — OK */
    if (alt === '' || img.getAttribute('role') === 'presentation' || img.getAttribute('aria-hidden') === 'true') {
      resultats.push({ img, statut: 'decoration', alt: alt || '', suggestion: '' });
      return;
    }

    /* Alt manquant */
    if (alt === null) {
      resultats.push({
        img,
        statut:     'manquant',
        alt:        '',
        suggestion: _suggererAlt(nom, img)
      });
      return;
    }

    /* Alt trop court */
    if (alt.trim().length < ALT_MIN) {
      resultats.push({
        img,
        statut:     'trop-court',
        alt,
        suggestion: _suggererAlt(nom, img)
      });
      return;
    }

    /* Alt trop long */
    if (alt.length > ALT_MAX) {
      resultats.push({
        img,
        statut:     'trop-long',
        alt,
        suggestion: alt.substring(0, ALT_MAX - 3) + '...'
      });
      return;
    }

    /* Alt avec mot interdit */
    const altMin = alt.toLowerCase();
    const motInterdit = MOTS_INTERDITS.find((m) => altMin.startsWith(m));
    if (motInterdit) {
      resultats.push({
        img,
        statut:     'non-descriptif',
        alt,
        suggestion: alt.slice(motInterdit.length).trim() || _suggererAlt(nom, img)
      });
      return;
    }

    /* OK */
    resultats.push({ img, statut: 'ok', alt, suggestion: '' });
  });

  return resultats;
}

/**
 * Corrige automatiquement les alt manquants dans un conteneur
 * (à n'utiliser qu'en admin, jamais en prod sans validation humaine)
 * @param {Element} conteneur
 * @returns {number} Nombre d'images corrigées
 */
export function corrigerAlts(conteneur) {
  const resultats = auditerAlts(conteneur);
  let corriges = 0;

  resultats
    .filter((r) => r.statut === 'manquant' && r.suggestion)
    .forEach((r) => {
      r.img.alt = r.suggestion;
      corriges++;
    });

  return corriges;
}

/**
 * Valide un texte alt saisi manuellement
 * @param {string} alt
 * @param {string} [contexte] - Titre de l'article ou contexte
 * @returns {{ valide: boolean, message: string }}
 */
export function validerAlt(alt, contexte = '') {
  if (!alt || !alt.trim()) {
    return { valide: false, message: 'Le texte alternatif est requis pour les images non décoratives.' };
  }

  const altMin = alt.toLowerCase();

  if (alt.length > ALT_MAX) {
    return { valide: false, message: `Trop long (${alt.length} car.). Maximum : ${ALT_MAX}.` };
  }

  if (alt.trim().length < ALT_MIN) {
    return { valide: false, message: `Trop court (${alt.length} car.). Minimum : ${ALT_MIN}.` };
  }

  for (const mot of MOTS_INTERDITS) {
    if (altMin.startsWith(mot)) {
      return { valide: false, message: `Évitez de commencer par "${mot}". Décrivez le contenu directement.` };
    }
  }

  if (contexte && altMin.includes(contexte.toLowerCase().substring(0, 20))) {
    return { valide: true, message: 'Contextualisé — excellent.' };
  }

  return { valide: true, message: 'Valide.' };
}

/* ═══════════════════════════════════════════════════════
   UTILITAIRES INTERNES
═══════════════════════════════════════════════════════ */

function _suggererAlt(nomFichier, img) {
  /* Utiliser title, aria-label ou figure figcaption si disponibles */
  const sources = [
    img.title,
    img.getAttribute('aria-label'),
    img.closest('figure')?.querySelector('figcaption')?.textContent?.trim()
  ];

  for (const src of sources) {
    if (src?.trim().length >= ALT_MIN) return src.trim();
  }

  /* Nettoyer le nom de fichier */
  return nomFichier
    .replace(/\d{4,}/g, '')         /* retirer timestamps */
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 80) || 'Image';
}
