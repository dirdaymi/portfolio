import { projets } from '../content/projets.js';
import { asciiPortrait } from '../content/ascii-portrait.js';

const navToggle = document.querySelector('[data-nav-toggle]');
const navigation = document.querySelector('[data-navigation]');

if (navToggle && navigation) {
  const fermerNavigation = () => {
    navigation.dataset.open = 'false';
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Ouvrir le menu');
  };

  navToggle.addEventListener('click', () => {
    const ouvert = navigation.dataset.open !== 'true';
    navigation.dataset.open = String(ouvert);
    navToggle.setAttribute('aria-expanded', String(ouvert));
    navToggle.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
  });

  navigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) fermerNavigation();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      fermerNavigation();
      navToggle.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (navigation.dataset.open === 'true' && !event.target.closest('.nav-wrap')) {
      fermerNavigation();
    }
  });
}

const chemin = window.location.pathname;
document.querySelectorAll('[data-navigation] a').forEach((lien) => {
  const url = new URL(lien.href, window.location.origin);
  const accueil = url.pathname === '/';
  const actif = accueil
    ? chemin === '/' || chemin.endsWith('/index.html')
    : chemin === url.pathname || (url.pathname === '/projets.html' && chemin.includes('/projets/'));

  if (actif) lien.setAttribute('aria-current', 'page');
  else lien.removeAttribute('aria-current');
});

document.querySelectorAll('[data-current-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

document.querySelectorAll('[data-print]').forEach((button) => {
  button.addEventListener('click', () => window.print());
});

function carteProjet(projet) {
  return `
    <article class="project-card">
      <a class="project-card-image" href="${projet.url}" aria-label="Lire l’étude de cas : ${projet.titre}">
        <img src="${projet.image}" alt="${projet.imageAlt}" width="1200" height="675" loading="lazy" decoding="async">
      </a>
      <div class="project-card-body">
        <div class="project-card-meta">
          <span class="project-number">CASE / ${projet.numero}</span>
          <span class="project-category">${projet.categorie}</span>
        </div>
        <h3><a href="${projet.url}">${projet.titre}</a></h3>
        <p>${projet.resume}</p>
        <dl class="project-card-details">
          <div><dt>Rôle</dt><dd>${projet.role}</dd></div>
          <div><dt>Livrables</dt><dd>${projet.livrables}</dd></div>
        </dl>
        <p class="project-source">Source technique : <a href="${projet.sourceUrl}" target="_blank" rel="noopener noreferrer">${projet.sourceLabel}</a></p>
        <ul class="project-tags" aria-label="Technologies principales">
          ${projet.technologies.map((technologie) => `<li class="tag">${technologie}</li>`).join('')}
        </ul>
        <div class="project-card-actions">
          <a class="text-link internal" href="${projet.url}">Étude de cas</a>
          ${projet.portal ? `<a class="text-link" href="${projet.portal}" target="_blank" rel="noopener noreferrer">Portail de pilotage</a>` : ''}
          <a class="text-link" href="${projet.github}" target="_blank" rel="noopener noreferrer" aria-label="Consulter le dépôt de ${projet.titre} sur GitHub">Dépôt GitHub</a>
        </div>
      </div>
    </article>`;
}

document.querySelectorAll('[data-project-list]').forEach((conteneur) => {
  conteneur.innerHTML = projets.map(carteProjet).join('');
});

document.querySelectorAll('[data-ascii-bg]').forEach((conteneur) => {
  const art = document.createElement('pre');
  art.textContent = asciiPortrait;
  conteneur.appendChild(art);
});
