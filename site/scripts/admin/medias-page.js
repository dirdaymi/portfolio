/**
 * @fileoverview Contrôleur de la page médiathèque admin
 * Initialise le gestionnaire d'uploads et charge la bibliothèque existante.
 */

import { verifierAccesAdmin } from '../auth/garde.js';
import { Auth } from '../auth/auth.js';
import { Session } from '../auth/session.js';
import { CONFIG } from '../core/config.js';
import { stockage } from '../storage/storage-manager.js';
import { GestionnaireMedias } from './gestionnaire-medias.js';
import { initialiserIcones } from '../ui/lucide-init.js';
import { formaterTailleImage } from '../images/compression.js';

async function initialiserPageMedias() {
  const { autorise, utilisateur } = await verifierAccesAdmin();
  if (!autorise) return;

  initialiserIcones();

  /* Email admin */
  const email = utilisateur?.email || Session.obtenirEmail();
  const elEmail = document.getElementById('admin-email');
  if (elEmail && email) elEmail.textContent = email;

  /* Déconnexion */
  const boutonDeconn = document.getElementById('bouton-deconnexion');
  boutonDeconn?.addEventListener('click', async () => {
    await Auth.deconnecter();
    window.location.replace(`${CONFIG.admin.cheminConnexion}?raison=deconnecte`);
  });

  /* Initialiser le gestionnaire d'uploads */
  const selectPreset  = document.getElementById('preset-compression');
  const selectDossier = document.getElementById('dossier-upload');

  const gestionnaire = new GestionnaireMedias({
    idZone:    'zone-depot',
    idGrille:  'grille-upload',
    idInput:   'input-fichier',
    preset:    selectPreset?.value || 'couverture',
    dossier:   selectDossier?.value || '/',
    onUploadComplet: (media) => {
      /* Afficher la section en cours */
      document.getElementById('section-en-cours')?.removeAttribute('hidden');
      /* Recharger la bibliothèque après succès */
      chargerBibliotheque();
    },
    onErreur: (err) => console.error('[Médias]', err)
  });

  /* Mettre à jour preset/dossier quand sélection change */
  selectPreset?.addEventListener('change', () => {
    gestionnaire.preset = selectPreset.value;
  });
  selectDossier?.addEventListener('change', () => {
    gestionnaire.dossier = selectDossier.value;
  });

  /* Charger la bibliothèque existante */
  await chargerBibliotheque();
}

async function chargerBibliotheque(page = 1) {
  const grille  = document.getElementById('grille-bibliotheque');
  const msgVide = document.getElementById('vide-bibliotheque');
  if (!grille) return;

  grille.innerHTML = '<p class="meta-editoriale" style="padding:var(--espace-5);">Chargement...</p>';

  try {
    const { donnees, total } = await stockage.obtenirMedias({ page, parPage: 24 });

    grille.innerHTML = '';

    if (!donnees.length) {
      grille.innerHTML = '';
      msgVide?.removeAttribute('hidden');
      return;
    }

    msgVide?.setAttribute('hidden', '');

    donnees.forEach((media) => {
      const carte = creerCarteMediaExistant(media);
      grille.appendChild(carte);
    });

    initialiserIcones();
  } catch (erreur) {
    grille.innerHTML = `<p class="message-formulaire message-formulaire--erreur">Erreur de chargement : ${erreur.message}</p>`;
  }
}

function creerCarteMediaExistant(media) {
  const article = document.createElement('article');
  article.className = 'carte-media carte-media--existant';
  article.setAttribute('aria-label', `Média : ${media.nom_fichier}`);

  const estImage = media.type_mime?.startsWith('image/');

  article.innerHTML = `
    <div class="carte-media__apercu">
      ${estImage
        ? `<img src="${media.url}" alt="${media.alt_text || media.nom_fichier}" class="carte-media__img" loading="lazy" decoding="async">`
        : `<div class="carte-media__placeholder"><i data-lucide="file" aria-hidden="true"></i></div>`
      }
    </div>
    <div class="carte-media__infos">
      <p class="carte-media__nom" title="${media.nom_fichier}">${media.nom_fichier?.substring(0, 28) || 'Sans nom'}</p>
      <p class="carte-media__taille meta-editoriale">${media.taille_octets ? formaterTailleImage(media.taille_octets) : 'N/A'}</p>
      <button type="button" class="bouton-copie-url label-ui" data-url="${media.url}">Copier URL</button>
    </div>
  `;

  /* Copie URL */
  const bouton = article.querySelector('.bouton-copie-url');
  bouton?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(media.url);
      bouton.textContent = 'Copié !';
      setTimeout(() => { bouton.textContent = 'Copier URL'; }, 2000);
    } catch { /* silencieux */ }
  });

  return article;
}

initialiserPageMedias();
