/**
 * @fileoverview Système de recherche full-text côté client
 * Recherche dans titre, extrait et contenu avec debounce et suggestions.
 */

import { stockage } from '../storage/storage-manager.js';

/** Délai debounce en ms */
const DELAI_DEBOUNCE = 300;

/** @type {number|null} */
let _timerDebounce = null;

/** @type {AbortController|null} */
let _controleur = null;

/**
 * Initialise le champ de recherche et ses interactions
 */
export function initialiserRecherche() {
  const formulaire = document.getElementById('formulaire-recherche');
  const champ      = document.getElementById('champ-recherche');
  const suggestions = document.getElementById('suggestions-recherche');

  if (!formulaire || !champ) return;

  /* Pré-remplir le champ depuis l'URL */
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q') || '';
  if (q) champ.value = q;

  /* Suggestions en temps réel */
  if (suggestions) {
    champ.addEventListener('input', () => {
      clearTimeout(_timerDebounce);
      const terme = champ.value.trim();

      if (terme.length < 2) {
        _masquerSuggestions(suggestions);
        return;
      }

      _timerDebounce = setTimeout(() => {
        _afficherSuggestions(terme, suggestions);
      }, DELAI_DEBOUNCE);
    });

    /* Fermer suggestions en cliquant ailleurs */
    document.addEventListener('click', (e) => {
      if (!formulaire.contains(e.target)) _masquerSuggestions(suggestions);
    });

    /* Navigation clavier dans les suggestions */
    champ.addEventListener('keydown', (e) => {
      _gererNavigationClavier(e, suggestions, champ);
    });
  }

  /* Soumission du formulaire */
  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    const terme = champ.value.trim();
    if (terme) {
      window.location.href = `/blog/?q=${encodeURIComponent(terme)}`;
    }
  });
}

/* ──────────────────────────────────────
   SUGGESTIONS
────────────────────────────────────── */

async function _afficherSuggestions(terme, zone) {
  /* Annuler la requête précédente */
  _controleur?.abort();
  _controleur = new AbortController();

  try {
    const { donnees } = await stockage.obtenirArticles({
      parPage: 5,
      recherche: terme
    });

    if (!donnees.length) {
      zone.innerHTML = `
        <div class="suggestion-item suggestion-item--vide">
          <p class="meta-editoriale">Aucun résultat pour <strong>"${_echapper(terme)}"</strong></p>
        </div>`;
      zone.hidden = false;
      zone.setAttribute('aria-expanded', 'true');
      return;
    }

    const fragment = document.createDocumentFragment();

    donnees.forEach((article, i) => {
      const li = document.createElement('div');
      li.className = 'suggestion-item';
      li.setAttribute('role', 'option');
      li.id = `suggestion-${i}`;

      const termeRe = new RegExp(`(${_echapperRegex(terme)})`, 'gi');
      const titreHL = article.titre.replace(termeRe, '<mark>$1</mark>');

      li.innerHTML = `
        <a href="/blog/article.html?slug=${article.slug}" class="suggestion-item__lien">
          <span class="suggestion-item__titre">${titreHL}</span>
          ${article.categories ? `<span class="suggestion-item__cat label-ui">${article.categories.nom}</span>` : ''}
        </a>
      `;
      fragment.appendChild(li);
    });

    /* Lien "Voir tous les résultats" */
    const voirTout = document.createElement('div');
    voirTout.className = 'suggestion-item suggestion-item--voir-tout';
    voirTout.innerHTML = `
      <a href="/blog/?q=${encodeURIComponent(terme)}" class="suggestion-item__lien">
        Voir tous les résultats pour "<strong>${_echapper(terme)}</strong>"
      </a>`;
    fragment.appendChild(voirTout);

    zone.innerHTML = '';
    zone.appendChild(fragment);
    zone.hidden = false;
    zone.setAttribute('aria-expanded', 'true');

  } catch (erreur) {
    if (erreur.name !== 'AbortError') {
      console.warn('[Recherche] Erreur suggestions :', erreur.message);
    }
  }
}

function _masquerSuggestions(zone) {
  zone.hidden = true;
  zone.setAttribute('aria-expanded', 'false');
  zone.innerHTML = '';
}

function _gererNavigationClavier(e, suggestions, champ) {
  if (suggestions.hidden) return;

  const items = suggestions.querySelectorAll('.suggestion-item:not(.suggestion-item--vide) a');
  if (!items.length) return;

  const actif = suggestions.querySelector('.suggestion-item--focus');
  let index = -1;

  items.forEach((item, i) => {
    if (item.parentElement === actif) index = i;
  });

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    const suivant = index < items.length - 1 ? index + 1 : 0;
    _focusSuggestion(suggestions, items, suivant);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    const precedent = index > 0 ? index - 1 : items.length - 1;
    _focusSuggestion(suggestions, items, precedent);
  } else if (e.key === 'Escape') {
    _masquerSuggestions(suggestions);
    champ.focus();
  }
}

function _focusSuggestion(zone, items, index) {
  zone.querySelectorAll('.suggestion-item--focus').forEach((el) => {
    el.classList.remove('suggestion-item--focus');
  });
  const item = items[index]?.parentElement;
  if (item) {
    item.classList.add('suggestion-item--focus');
    items[index].focus();
  }
}

/* ──────────────────────────────────────
   UTILITAIRES
────────────────────────────────────── */

function _echapper(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function _echapperRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
