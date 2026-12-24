/**
 * @fileoverview Pipeline de compression d'images — Canvas API natif
 * Étapes : Validation → Redimensionnement → Suppression EXIF → Conversion WebP → Compression
 * Zéro dépendance externe — uniquement APIs navigateur natives.
 */

import { ErreurStockage } from '../storage/interfaces.js';

/* ═══════════════════════════════════════════════════════
   PRESETS DE COMPRESSION
═══════════════════════════════════════════════════════ */

export const PRESETS = {
  couverture: { largeurMax: 1920, hauteurMax: 1080, qualite: 0.85 },
  vignette:   { largeurMax: 800,  hauteurMax: 600,  qualite: 0.80 },
  miniature:  { largeurMax: 400,  hauteurMax: 300,  qualite: 0.75 },
  og:         { largeurMax: 1200, hauteurMax: 630,  qualite: 0.90 },
  avatar:     { largeurMax: 200,  hauteurMax: 200,  qualite: 0.85 },
  galerie:    { largeurMax: 1200, hauteurMax: 900,  qualite: 0.82 }
};

/* Types MIME autorisés */
const TYPES_AUTORISES = new Set([
  'image/jpeg', 'image/jpg', 'image/png',
  'image/webp', 'image/gif', 'image/avif', 'image/tiff'
]);

/** Taille maximale avant compression : 10 Mo */
const TAILLE_MAX_OCTETS = 10 * 1024 * 1024;

/* ═══════════════════════════════════════════════════════
   CLASSE PRINCIPALE
═══════════════════════════════════════════════════════ */

export class CompresseurImage {

  /**
   * Pipeline complet : validation → redimensionnement → WebP → compression
   *
   * @param {File}   fichier
   * @param {string|Object} preset - Nom du preset ou options personnalisées
   * @param {Function} [onProgres] - Callback progression (0–100)
   * @returns {Promise<{
   *   blob: Blob,
   *   largeur: number,
   *   hauteur: number,
   *   taille: number,
   *   tarilleOriginale: number,
   *   nomFichier: string,
   *   url: string
   * }>}
   */
  static async compresser(fichier, preset = 'couverture', onProgres = null) {
    /* 1. Validation */
    onProgres?.(5);
    this.#valider(fichier);

    /* 2. Résolution des options */
    const options = typeof preset === 'string'
      ? (PRESETS[preset] ?? PRESETS.couverture)
      : { ...PRESETS.couverture, ...preset };

    /* 3. Chargement du fichier comme ImageBitmap (supprime EXIF automatiquement) */
    onProgres?.(20);
    const imageBitmap = await createImageBitmap(fichier, {
      imageOrientation: 'from-image'   /* Respecte l'orientation EXIF, puis la supprime */
    });

    /* 4. Calcul des dimensions cibles */
    onProgres?.(35);
    const { largeur, hauteur } = this.#calculerDimensions(
      imageBitmap.width,
      imageBitmap.height,
      options.largeurMax,
      options.hauteurMax
    );

    /* 5. Dessin sur OffscreenCanvas (thread principal non bloqué) */
    onProgres?.(50);
    const canvas = new OffscreenCanvas(largeur, hauteur);
    const ctx = canvas.getContext('2d');

    /* Fond blanc pour images avec transparence (PNG → WebP) */
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, largeur, hauteur);
    ctx.drawImage(imageBitmap, 0, 0, largeur, hauteur);
    imageBitmap.close();

    /* 6. Export WebP avec qualité paramétrée */
    onProgres?.(75);
    const blob = await canvas.convertToBlob({
      type: 'image/webp',
      quality: options.qualite
    });

    /* 7. Construction du résultat */
    onProgres?.(95);
    const nomFichier = this.#genererNomFichier(fichier.name);
    const url = URL.createObjectURL(blob);

    onProgres?.(100);

    return {
      blob,
      largeur,
      hauteur,
      taille: blob.size,
      tailleOriginale: fichier.size,
      reductionPct: Math.round((1 - blob.size / fichier.size) * 100),
      nomFichier,
      url,
      type: 'image/webp'
    };
  }

  /**
   * Génère plusieurs tailles depuis un seul fichier source
   * Utile pour les images responsives (srcset)
   *
   * @param {File}   fichier
   * @param {string[]} [tailles=['miniature','vignette','couverture']]
   * @param {Function} [onProgres]
   * @returns {Promise<Object.<string, Object>>}
   */
  static async compresserMultiTaille(fichier, tailles = ['miniature', 'vignette', 'couverture'], onProgres = null) {
    this.#valider(fichier);

    const total = tailles.length;
    const resultats = {};

    for (let i = 0; i < tailles.length; i++) {
      const preset = tailles[i];
      const progresBase = Math.round((i / total) * 100);

      resultats[preset] = await this.compresser(
        fichier,
        preset,
        (p) => onProgres?.(progresBase + Math.round(p / total))
      );
    }

    return resultats;
  }

  /**
   * Prévisualisation rapide (basse qualité) pour aperçu UI
   * @param {File}   fichier
   * @param {number} [largeurMax=300]
   * @returns {Promise<string>} URL objet temporaire
   */
  static async previsualiser(fichier, largeurMax = 300) {
    if (!TYPES_AUTORISES.has(fichier.type)) {
      throw new ErreurStockage('Type de fichier non supporté pour la prévisualisation.', 'TYPE_INVALIDE');
    }

    const bitmap = await createImageBitmap(fichier);
    const { largeur, hauteur } = this.#calculerDimensions(
      bitmap.width, bitmap.height, largeurMax, largeurMax
    );

    const canvas = new OffscreenCanvas(largeur, hauteur);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, largeur, hauteur);
    ctx.drawImage(bitmap, 0, 0, largeur, hauteur);
    bitmap.close();

    const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.7 });
    return URL.createObjectURL(blob);
  }

  /**
   * Lit les métadonnées basiques d'une image (dimensions, type, taille)
   * @param {File} fichier
   * @returns {Promise<{largeur: number, hauteur: number, type: string, taille: number}>}
   */
  static async lireMetadonnees(fichier) {
    const bitmap = await createImageBitmap(fichier);
    const infos = {
      largeur: bitmap.width,
      hauteur: bitmap.height,
      type: fichier.type,
      taille: fichier.size,
      nom: fichier.name
    };
    bitmap.close();
    return infos;
  }

  /* ──────────────────────────────────────
     MÉTHODES PRIVÉES
  ────────────────────────────────────── */

  /**
   * Validation stricte du fichier
   * @param {File} fichier
   */
  static #valider(fichier) {
    if (!(fichier instanceof File)) {
      throw new ErreurStockage('L\'argument doit être un objet File.', 'TYPE_INVALIDE');
    }
    if (!TYPES_AUTORISES.has(fichier.type)) {
      throw new ErreurStockage(
        `Type non autorisé : ${fichier.type}. Types acceptés : JPEG, PNG, WebP, GIF, AVIF.`,
        'TYPE_INVALIDE'
      );
    }
    if (fichier.size > TAILLE_MAX_OCTETS) {
      throw new ErreurStockage(
        `Fichier trop volumineux : ${this.#formaterTaille(fichier.size)}. Maximum : 10 Mo.`,
        'TAILLE_INVALIDE'
      );
    }
    if (fichier.size === 0) {
      throw new ErreurStockage('Le fichier est vide.', 'FICHIER_VIDE');
    }
  }

  /**
   * Calcule les dimensions en conservant le ratio et sans agrandir
   * @param {number} srcL - Largeur source
   * @param {number} srcH - Hauteur source
   * @param {number} maxL - Largeur max cible
   * @param {number} maxH - Hauteur max cible
   * @returns {{ largeur: number, hauteur: number }}
   */
  static #calculerDimensions(srcL, srcH, maxL, maxH) {
    /* Ne jamais agrandir une image plus petite que la cible */
    const ratioL = Math.min(maxL / srcL, 1);
    const ratioH = Math.min(maxH / srcH, 1);
    const ratio  = Math.min(ratioL, ratioH);

    return {
      largeur: Math.max(1, Math.round(srcL * ratio)),
      hauteur: Math.max(1, Math.round(srcH * ratio))
    };
  }

  /**
   * Génère un nom de fichier WebP unique basé sur l'original
   * @param {string} nomOriginal
   * @returns {string}
   */
  static #genererNomFichier(nomOriginal) {
    const base = nomOriginal
      .replace(/\.[^.]+$/, '')                        /* Supprime l'extension */
      .replace(/[^a-z0-9\-_]/gi, '-')                 /* Normalise les caractères */
      .replace(/-+/g, '-')                             /* Dédouble les tirets */
      .toLowerCase()
      .substring(0, 60);

    const horodatage = Date.now();
    return `${base}-${horodatage}.webp`;
  }

  /**
   * Formate une taille en octets de façon lisible
   * @param {number} octets
   * @returns {string}
   */
  static #formaterTaille(octets) {
    if (octets < 1024)        return `${octets} o`;
    if (octets < 1024 ** 2)   return `${(octets / 1024).toFixed(1)} Ko`;
    return `${(octets / 1024 ** 2).toFixed(1)} Mo`;
  }
}

/**
 * Formate une taille en octets — utile pour les composants UI
 * @param {number} octets
 * @returns {string}
 */
export function formaterTailleImage(octets) {
  if (octets < 1024)        return `${octets} o`;
  if (octets < 1024 ** 2)   return `${(octets / 1024).toFixed(1)} Ko`;
  return `${(octets / 1024 ** 2).toFixed(1)} Mo`;
}
