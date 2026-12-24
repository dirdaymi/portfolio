/**
 * @fileoverview Interactions de la page d'accueil
 * Scroll, parallaxe hero, révélation sections, scanline.
 */

import { $$, prefereMouvementReduit } from '../core/utils.js';
import { initialiserIcones } from './lucide-init.js';

/**
 * Ajoute l'ombre à l'en-tête au défilement
 */
function initialiserEnTeteScroll() {
  const enTete = document.getElementById('en-tete-site');
  if (!enTete) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      enTete.classList.toggle('est-scrolle', !entry.isIntersecting);
    },
    { threshold: 0, rootMargin: '-1px 0px 0px 0px' }
  );

  const sentinel = document.getElementById('sentinel-scroll');
  if (sentinel) observer.observe(sentinel);
}

/**
 * Révélation progressive des éléments au scroll
 */
function initialiserRevelationScroll() {
  const elements = $$('.reveler');
  if (!elements.length) return;

  if (prefereMouvementReduit()) {
    elements.forEach((el) => el.classList.add('est-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('est-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );

  elements.forEach((el) => observer.observe(el));
}

/**
 * Parallaxe subtile des étiquettes flottantes au survol du hero
 */
function initialiserParallaxeHero() {
  if (prefereMouvementReduit()) return;

  const scene = document.getElementById('hero-scene');
  if (!scene) return;

  const etiquettes = $$('.etiquette-papier', scene.closest('.hero-visuel') || document);
  if (!etiquettes.length) return;

  scene.addEventListener('mousemove', (e) => {
    const rect = scene.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    etiquettes.forEach((etiquette, i) => {
      const facteur = (i + 1) * 6;
      const rotation = getComputedStyle(etiquette).getPropertyValue('--rotation') || '-3deg';
      etiquette.style.transform = `translate(${x * facteur}px, ${y * facteur}px) rotate(${rotation})`;
    });
  });

  scene.addEventListener('mouseleave', () => {
    etiquettes.forEach((etiquette) => {
      etiquette.style.transform = '';
    });
  });
}

/**
 * Scanline de chargement éditorial (une seule fois au chargement)
 */
function initialiserScanline() {
  if (prefereMouvementReduit()) return;

  const scanline = document.getElementById('scanline-chargement');
  if (!scanline) return;

  scanline.classList.add('est-actif');
  scanline.addEventListener('animationend', () => {
    scanline.classList.remove('est-actif');
  }, { once: true });
}

/**
 * Compteur animé pour les chiffres clés
 */
function initialiserCompteursChiffres() {
  if (prefereMouvementReduit()) return;

  const items = $$('.chiffre-item__valeur');
  if (!items.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const el = entry.target;
        const texte = el.textContent;
        const nombre = parseInt(texte, 10);
        if (isNaN(nombre)) return;

        let courant = 0;
        const pas = Math.max(1, Math.floor(nombre / 20));
        const intervalle = setInterval(() => {
          courant = Math.min(courant + pas, nombre);
          el.textContent = texte.replace(/\d+/, courant);
          if (courant >= nombre) clearInterval(intervalle);
        }, 40);

        observer.unobserve(el);
      });
    },
    { threshold: 0.8 }
  );

  items.forEach((el) => observer.observe(el));
}

/**
 * Initialise toutes les interactions de la page d'accueil
 */
export function initialiserAccueil() {
  initialiserIcones();
  initialiserEnTeteScroll();
  initialiserRevelationScroll();
  initialiserParallaxeHero();
  initialiserScanline();
  initialiserCompteursChiffres();
}
