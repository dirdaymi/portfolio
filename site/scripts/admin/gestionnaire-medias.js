/**
 * @fileoverview Gestionnaire de médias admin
 * Upload drag & drop, compression WebP, prévisualisation, progress, Supabase Storage.
 * S'appuie sur : compression.js, storage-manager.js
 */

import { CompresseurImage, PRESETS, formaterTailleImage } from '../images/compression.js';
import { stockage } from '../storage/storage-manager.js';
import { initialiserIcones } from '../ui/lucide-init.js';

/* ═══════════════════════════════════════════════════════
   CONSTANTES
═══════════════════════════════════════════════════════ */

const TYPES_AUTORISES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const TAILLE_MAX_AFFICHEE = '10 Mo';

/* ═══════════════════════════════════════════════════════
   GESTIONNAIRE PRINCIPAL
═══════════════════════════════════════════════════════ */

export class GestionnaireMedias {

  /** @type {HTMLElement} */
  #zone = null;

  /** @type {HTMLElement} */
  #grille = null;

  /** @type {HTMLElement} */
  #fileInput = null;

  /** @type {Map<string, Object>} Fichiers en attente d'upload */
  #file = new Map();

  /**
   * @param {Object} options
   * @param {string} options.idZone       - ID de la zone de dépôt
   * @param {string} options.idGrille     - ID de la grille d'aperçu
   * @param {string} options.idInput      - ID de l'input file
   * @param {string} [options.preset='couverture']
   * @param {string} [options.dossier='/']
   * @param {Function} [options.onUploadComplet]
   * @param {Function} [options.onErreur]
   */
  constructor(options) {
    this.#zone      = document.getElementById(options.idZone);
    this.#grille    = document.getElementById(options.idGrille);
    this.#fileInput = document.getElementById(options.idInput);

    this.preset    = options.preset    || 'couverture';
    this.dossier   = options.dossier   || '/';
    this.onUploadComplet = options.onUploadComplet || null;
    this.onErreur        = options.onErreur        || null;

    this.#attacherEvenements();
    initialiserIcones();
  }

  /* ──────────────────────────────────────
     ÉVÉNEMENTS
  ────────────────────────────────────── */

  #attacherEvenements() {
    /* Zone drag & drop */
    if (this.#zone) {
      this.#zone.addEventListener('dragover',  (e) => this.#onDragOver(e));
      this.#zone.addEventListener('dragleave', (e) => this.#onDragLeave(e));
      this.#zone.addEventListener('drop',      (e) => this.#onDrop(e));
      this.#zone.addEventListener('click', () => this.#fileInput?.click());
      this.#zone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.#fileInput?.click();
        }
      });
    }

    /* Input file */
    if (this.#fileInput) {
      this.#fileInput.addEventListener('change', (e) => {
        const fichiers = Array.from(e.target.files || []);
        this.#traiterFichiers(fichiers);
        e.target.value = '';
      });
    }
  }

  /* ──────────────────────────────────────
     DRAG & DROP HANDLERS
  ────────────────────────────────────── */

  #onDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    this.#zone.classList.add('zone-depot--survol');
    this.#zone.setAttribute('aria-label', 'Déposer les images ici');
  }

  #onDragLeave(e) {
    /* Ignorer les sorties vers les enfants de la zone */
    if (this.#zone.contains(e.relatedTarget)) return;
    this.#zone.classList.remove('zone-depot--survol');
    this.#zone.setAttribute('aria-label', 'Zone de dépôt d\'images');
  }

  #onDrop(e) {
    e.preventDefault();
    this.#zone.classList.remove('zone-depot--survol');

    const fichiers = Array.from(e.dataTransfer.files).filter(
      (f) => TYPES_AUTORISES.includes(f.type)
    );

    if (!fichiers.length) {
      this.#afficherErreur('Aucune image valide dans les fichiers déposés.');
      return;
    }

    this.#traiterFichiers(fichiers);
  }

  /* ──────────────────────────────────────
     TRAITEMENT DES FICHIERS
  ────────────────────────────────────── */

  /**
   * Traite un lot de fichiers : prévisualisation + compression + upload
   * @param {File[]} fichiers
   */
  async #traiterFichiers(fichiers) {
    for (const fichier of fichiers) {
      const id = `media-${Date.now()}-${Math.random().toString(36).slice(2)}`;

      /* Créer la carte d'aperçu immédiatement */
      const carte = this.#creerCarteMedia(id, fichier.name, fichier.size);
      this.#grille?.prepend(carte);

      /* Pipeline : prévisualisation → compression → upload */
      this.#pipeline(id, fichier, carte);
    }
  }

  /**
   * Pipeline complet pour un fichier
   */
  async #pipeline(id, fichier, carte) {
    try {
      /* Étape 1 : Prévisualisation rapide */
      this.#mettreAJourStatut(carte, 'Génération aperçu...', 10);
      const urlApercu = await CompresseurImage.previsualiser(fichier, 300);
      this.#mettreAJourApercu(carte, urlApercu, fichier.name);
      URL.revokeObjectURL(urlApercu); // libérer

      /* Étape 2 : Compression WebP */
      this.#mettreAJourStatut(carte, 'Compression...', 30);
      const resultat = await CompresseurImage.compresser(
        fichier,
        this.preset,
        (p) => this.#mettreAJourProgres(carte, 30 + Math.round(p * 0.4))
      );

      /* Étape 3 : Upload */
      this.#mettreAJourStatut(carte, 'Envoi en cours...', 70);
      const fichierWebP = new File([resultat.blob], resultat.nomFichier, { type: 'image/webp' });

      const media = await stockage.uploadMedia(fichierWebP, {
        preset:  this.preset,
        dossier: this.dossier,
        altText: ''
      });

      /* Succès */
      this.#mettreAJourSucces(carte, media, resultat);
      this.onUploadComplet?.(media, resultat);
      URL.revokeObjectURL(resultat.url);

    } catch (erreur) {
      this.#mettreAJourErreur(carte, erreur.message || 'Erreur lors de l\'upload.');
      this.onErreur?.(erreur);
      console.error('[GestionnaireMedias]', erreur);
    }
  }

  /* ──────────────────────────────────────
     MISE À JOUR DE L'UI
  ────────────────────────────────────── */

  #creerCarteMedia(id, nom, taille) {
    const carte = document.createElement('article');
    carte.id = id;
    carte.className = 'carte-media carte-media--chargement';
    carte.setAttribute('aria-label', `Image en cours d'upload : ${nom}`);

    carte.innerHTML = `
      <div class="carte-media__apercu" aria-hidden="true">
        <div class="carte-media__placeholder">
          <i data-lucide="image" aria-hidden="true"></i>
        </div>
      </div>
      <div class="carte-media__infos">
        <p class="carte-media__nom" title="${nom}">${this.#tronquer(nom, 30)}</p>
        <p class="carte-media__taille meta-editoriale">${formaterTailleImage(taille)}</p>
        <div class="carte-media__progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <div class="carte-media__progress-barre" style="width:0%"></div>
        </div>
        <p class="carte-media__statut label-ui" aria-live="polite">Préparation...</p>
      </div>
    `;

    initialiserIcones();
    return carte;
  }

  #mettreAJourApercu(carte, urlApercu, alt) {
    const conteneur = carte.querySelector('.carte-media__apercu');
    if (!conteneur) return;

    const img = document.createElement('img');
    img.src = urlApercu;
    img.alt = alt;
    img.className = 'carte-media__img';
    img.loading = 'lazy';
    img.decoding = 'async';

    conteneur.innerHTML = '';
    conteneur.appendChild(img);
  }

  #mettreAJourStatut(carte, texte, progres) {
    const statut = carte.querySelector('.carte-media__statut');
    if (statut) statut.textContent = texte;
    this.#mettreAJourProgres(carte, progres);
  }

  #mettreAJourProgres(carte, valeur) {
    const barre    = carte.querySelector('.carte-media__progress-barre');
    const progress = carte.querySelector('.carte-media__progress');

    if (barre)    barre.style.width = `${valeur}%`;
    if (progress) progress.setAttribute('aria-valuenow', valeur);
  }

  #mettreAJourSucces(carte, media, resultat) {
    carte.className = 'carte-media carte-media--succes';
    carte.setAttribute('aria-label', `Image uploadée : ${media.nom_fichier || media.nom}`);

    const progress = carte.querySelector('.carte-media__progress');
    const statut   = carte.querySelector('.carte-media__statut');
    const taille   = carte.querySelector('.carte-media__taille');

    if (progress) progress.hidden = true;
    if (statut)   statut.textContent = `WebP • ${resultat.reductionPct}% réduit`;
    if (taille)   taille.textContent = `${formaterTailleImage(resultat.taille)} (original : ${formaterTailleImage(resultat.tailleOriginale)})`;

    /* Bouton de copie URL */
    const infos = carte.querySelector('.carte-media__infos');
    if (infos && media.url) {
      const boutonCopie = document.createElement('button');
      boutonCopie.type = 'button';
      boutonCopie.className = 'bouton-copie-url label-ui';
      boutonCopie.setAttribute('aria-label', 'Copier l\'URL de l\'image');
      boutonCopie.textContent = 'Copier l\'URL';
      boutonCopie.addEventListener('click', () => this.#copierUrl(media.url, boutonCopie));
      infos.appendChild(boutonCopie);
    }
  }

  #mettreAJourErreur(carte, message) {
    carte.className = 'carte-media carte-media--erreur';

    const progress = carte.querySelector('.carte-media__progress');
    const statut   = carte.querySelector('.carte-media__statut');

    if (progress) progress.hidden = true;
    if (statut) {
      statut.textContent = message;
      statut.className = 'carte-media__statut label-ui carte-media__statut--erreur';
    }
  }

  async #copierUrl(url, bouton) {
    try {
      await navigator.clipboard.writeText(url);
      const texteOriginal = bouton.textContent;
      bouton.textContent = 'Copié !';
      setTimeout(() => { bouton.textContent = texteOriginal; }, 2000);
    } catch {
      /* Fallback pour navigateurs sans clipboard API */
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
  }

  #afficherErreur(message) {
    const zone = this.#zone;
    if (!zone) return;

    const alerte = document.createElement('div');
    alerte.role = 'alert';
    alerte.className = 'message-formulaire message-formulaire--erreur';
    alerte.textContent = message;
    zone.parentElement?.insertBefore(alerte, zone.nextSibling);
    setTimeout(() => alerte.remove(), 5000);
  }

  #tronquer(texte, longueur) {
    return texte.length > longueur
      ? `${texte.substring(0, longueur - 3)}...`
      : texte;
  }
}
