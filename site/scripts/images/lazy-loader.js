/**
 * @fileoverview Chargement différé d'images — IntersectionObserver
 * Optimise les Core Web Vitals (LCP, FID) via lazy loading natif enrichi.
 * Supporte : attribut loading="lazy", srcset, picture, placeholders blur.
 */

/* ═══════════════════════════════════════════════════════
   CONSTANTES
═══════════════════════════════════════════════════════ */

/** Sélecteur des images à charger différemment */
const SELECTEUR_LAZY = 'img[data-src], img[data-srcset]';

/** Sélecteur des sources dans <picture> à charger différemment */
const SELECTEUR_SOURCE = 'source[data-srcset]';

/** Marge de déclenchement avant l'entrée dans le viewport */
const MARGE_DECLENCHEMENT = '200px 0px';

/* ═══════════════════════════════════════════════════════
   CLASSE LAZY LOADER
═══════════════════════════════════════════════════════ */

class LazyLoader {

  /** @type {IntersectionObserver|null} */
  #observer = null;

  /** @type {Set<Element>} Images en cours de chargement */
  #enChargement = new Set();

  constructor() {
    this.#initialiserObserver();
  }

  /* ──────────────────────────────────────
     INITIALISATION
  ────────────────────────────────────── */

  #initialiserObserver() {
    if (!('IntersectionObserver' in window)) {
      /* Fallback : charger toutes les images immédiatement */
      this.#chargerToutImmediatement();
      return;
    }

    this.#observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.#chargerElement(entry.target);
            this.#observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: MARGE_DECLENCHEMENT,
        threshold: 0
      }
    );
  }

  /* ──────────────────────────────────────
     API PUBLIQUE
  ────────────────────────────────────── */

  /**
   * Observe toutes les images lazy dans le document
   * @param {Element|Document} [parent=document]
   */
  observer(parent = document) {
    const images = parent.querySelectorAll(SELECTEUR_LAZY);
    images.forEach((img) => this.#observerElement(img));
  }

  /**
   * Observe un élément individuel
   * @param {HTMLImageElement} img
   */
  #observerElement(img) {
    if (this.#enChargement.has(img)) return;

    /* Image déjà dans le viewport au chargement — charger immédiatement */
    if (img.getBoundingClientRect().top < window.innerHeight + 200) {
      this.#chargerElement(img);
      return;
    }

    this.#observer?.observe(img);
  }

  /**
   * Force le chargement immédiat d'un élément
   * @param {HTMLImageElement} img
   */
  #chargerElement(img) {
    this.#enChargement.add(img);

    /* Charger les sources dans un élément <picture> parent */
    const picture = img.closest('picture');
    if (picture) {
      picture.querySelectorAll(SELECTEUR_SOURCE).forEach((source) => {
        if (source.dataset.srcset) {
          source.srcset = source.dataset.srcset;
          delete source.dataset.srcset;
        }
      });
    }

    /* Charger l'image principale */
    const src    = img.dataset.src;
    const srcset = img.dataset.srcset;

    const charger = () => {
      img.classList.add('lazy--charge');
      img.classList.remove('lazy--en-attente');
      this.#enChargement.delete(img);
    };

    img.addEventListener('load',  charger, { once: true });
    img.addEventListener('error', () => {
      img.classList.add('lazy--erreur');
      this.#enChargement.delete(img);
    }, { once: true });

    if (srcset) {
      img.srcset = srcset;
      delete img.dataset.srcset;
    }
    if (src) {
      img.src = src;
      delete img.dataset.src;
    }
  }

  #chargerToutImmediatement() {
    document.querySelectorAll(SELECTEUR_LAZY).forEach((img) => this.#chargerElement(img));
    document.querySelectorAll(SELECTEUR_SOURCE).forEach((source) => {
      if (source.dataset.srcset) {
        source.srcset = source.dataset.srcset;
        delete source.dataset.srcset;
      }
    });
  }

  /**
   * Observe les nouvelles images ajoutées dynamiquement au DOM
   * @param {Element} conteneur
   */
  observerNouveau(conteneur) {
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((noeud) => {
          if (noeud.nodeType !== Node.ELEMENT_NODE) return;
          if (noeud.matches?.(SELECTEUR_LAZY)) this.#observerElement(noeud);
          noeud.querySelectorAll?.(SELECTEUR_LAZY).forEach((img) => this.#observerElement(img));
        });
      });
    });

    mutationObserver.observe(conteneur, { childList: true, subtree: true });
  }
}

/* Singleton exporté */
export const lazyLoader = new LazyLoader();

/* ═══════════════════════════════════════════════════════
   FONCTIONS UTILITAIRES
═══════════════════════════════════════════════════════ */

/**
 * Initialise le lazy loading sur tout le document
 * À appeler une fois au chargement de la page
 */
export function initialiserLazyLoading() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => lazyLoader.observer());
  } else {
    lazyLoader.observer();
  }
}

/**
 * Construit un élément <picture> avec srcset responsive et lazy loading
 * @param {Object} options
 * @param {string} options.src      - URL WebP principale
 * @param {string} options.alt      - Texte alternatif
 * @param {string} [options.srcMini]    - URL miniature
 * @param {string} [options.srcVignette] - URL vignette
 * @param {number} [options.largeur]
 * @param {number} [options.hauteur]
 * @param {string} [options.classes]
 * @param {string} [options.chargement='lazy'] - 'lazy' | 'eager'
 * @returns {HTMLPictureElement}
 */
export function creerElementImage({ src, alt, srcMini, srcVignette, largeur, hauteur, classes = '', chargement = 'lazy' }) {
  const picture = document.createElement('picture');

  /* Source WebP responsive */
  if (srcVignette || srcMini) {
    const source = document.createElement('source');
    source.type = 'image/webp';

    const srcsetVal = [
      srcMini    && `${srcMini} 400w`,
      srcVignette && `${srcVignette} 800w`,
      src        && `${src} 1200w`
    ].filter(Boolean).join(', ');

    if (chargement === 'lazy') {
      source.dataset.srcset = srcsetVal;
    } else {
      source.srcset = srcsetVal;
    }

    source.sizes = '(max-width: 400px) 400px, (max-width: 800px) 800px, 1200px';
    picture.appendChild(source);
  }

  /* Élément img */
  const img = document.createElement('img');
  img.alt = alt || '';
  if (classes) img.className = classes;
  if (largeur) img.width  = largeur;
  if (hauteur) img.height = hauteur;
  img.decoding = 'async';

  if (chargement === 'lazy') {
    img.loading = 'lazy';
    img.dataset.src = src;
    img.className += ' lazy--en-attente';
    img.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"%3E%3C/svg%3E';
    lazyLoader.observer(picture);
  } else {
    img.loading = 'eager';
    img.src = src;
    img.fetchPriority = 'high';
  }

  picture.appendChild(img);
  return picture;
}
