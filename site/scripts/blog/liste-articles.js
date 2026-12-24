/**
 * @fileoverview Rendu de la liste d'articles avec filtres, pagination et catégories
 */

export async function rendreListe({
  articles, total, page, parPage,
  categories, categorieActive, tagActif, recherche
}) {
  _rendreCategories(categories, categorieActive);
  _rendreGrille(articles, recherche);
  _rendrePagination(total, page, parPage, categorieActive, tagActif, recherche);
  _mettreAJourCompteur(total, recherche);
}

/* ──────────────────────────────────────
   CATÉGORIES
────────────────────────────────────── */

function _rendreCategories(categories, active) {
  const zone = document.getElementById('filtres-categories');
  if (!zone) return;

  const frag = document.createDocumentFragment();

  /* Bouton "Tous" */
  frag.appendChild(_creerBoutonCategorie('Tous les articles', '/blog/', !active, 'filtre-tous'));

  (categories || []).forEach((cat) => {
    const estActif = active === cat.id || active === cat.slug;
    frag.appendChild(_creerBoutonCategorie(cat.nom, `/blog/?categorie=${cat.slug}`, estActif, `filtre-${cat.slug}`));
  });

  zone.innerHTML = '';
  zone.appendChild(frag);
}

function _creerBoutonCategorie(nom, href, estActif, id) {
  const a = document.createElement('a');
  a.id = id;
  a.href = href;
  a.className = `filtre-categorie${estActif ? ' filtre-categorie--actif' : ''}`;
  if (estActif) a.setAttribute('aria-current', 'true');
  a.textContent = nom;
  return a;
}

/* ──────────────────────────────────────
   GRILLE D'ARTICLES
────────────────────────────────────── */

function _rendreGrille(articles, recherche) {
  const zone = document.getElementById('liste-articles');
  if (!zone) return;

  if (!articles || !articles.length) {
    zone.innerHTML = `
      <div class="blog-vide" role="status">
        <p class="blog-vide__message">
          ${recherche
            ? `Aucun résultat pour <strong>"${_echapper(recherche)}"</strong>.`
            : 'Aucun article disponible pour le moment.'}
        </p>
        <a href="/blog/" class="bouton bouton--outline">Voir tous les articles</a>
      </div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  articles.forEach((article, i) => frag.appendChild(_creerCarteArticle(article, i)));
  zone.innerHTML = '';
  zone.appendChild(frag);

  // --- LE CORRECTIF EST ICI ---
  // Un délai de 50ms laisse le temps au navigateur de dessiner le HTML
  setTimeout(() => {
    const cartes = zone.querySelectorAll('.reveler');
    cartes.forEach(carte => carte.classList.add('est-visible'));
  }, 50);
}

function _creerCarteArticle(article, index) {
  const el = document.createElement('article');
  el.className = 'carte-article reveler';
  el.style.setProperty('--delai-anim', `${index * 0.08}s`);

  const urlArticle = `/blog/article.html?slug=${article.slug}`;
  const dateFormatee = article.date_publication
    ? new Date(article.date_publication).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';
  const dateIso = article.date_publication || '';
  const catNom  = article.categories?.nom || '';

  el.innerHTML = `
    <a href="${urlArticle}" class="carte-article__lien" aria-label="Lire l'article : ${_echapper(article.titre)}">
      ${article.image_couverture
        ? `<figure class="carte-article__image">
             <img
               data-src="${_echapper(article.image_couverture)}"
               src="/assets/images/placeholders/article-0${(index % 3) + 1}.svg"
               alt="${_echapper(article.image_couverture_alt || article.titre)}"
               width="800" height="450"
               loading="${index < 3 ? 'eager' : 'lazy'}"
               decoding="async"
               class="carte-article__img lazy--en-attente"
             >
           </figure>`
        : `<div class="carte-article__image carte-article__image--placeholder" aria-hidden="true">
             <span class="carte-article__numero label-ui">${String(index + 1).padStart(2, '0')}</span>
           </div>`
      }
      <div class="carte-article__corps">
        ${catNom ? `<span class="carte-article__categorie label-ui">${_echapper(catNom)}</span>` : ''}
        <h2 class="carte-article__titre">${_echapper(article.titre)}</h2>
        ${article.extrait ? `<p class="carte-article__extrait">${_echapper(article.extrait)}</p>` : ''}
        <footer class="carte-article__meta">
          ${dateFormatee ? `<time datetime="${dateIso}" class="meta-editoriale">${dateFormatee}</time>` : ''}
          ${article.temps_lecture ? `<span class="meta-editoriale">${article.temps_lecture} min</span>` : ''}
          ${article.vues ? `<span class="meta-editoriale">${article.vues} vues</span>` : ''}
        </footer>
      </div>
    </a>`;

  return el;
}

/* ──────────────────────────────────────
   PAGINATION
────────────────────────────────────── */

function _rendrePagination(total, page, parPage, categorie, tag, recherche) {
  const zone = document.getElementById('pagination-blog');
  if (!zone) return;

  const totalPages = Math.ceil(total / parPage);
  if (totalPages <= 1) { zone.hidden = true; return; }

  zone.hidden = false;
  zone.setAttribute('aria-label', `Navigation — page ${page} sur ${totalPages}`);

  const frag = document.createDocumentFragment();

  if (page > 1) {
    const lien = _lienPage(page - 1, categorie, tag, recherche);
    lien.className = 'pagination__lien pagination__lien--prev';
    lien.setAttribute('aria-label', 'Page précédente');
    lien.rel = 'prev';
    frag.appendChild(lien);
  }

  const debut = Math.max(1, page - 2);
  const fin   = Math.min(totalPages, page + 2);

  if (debut > 1) {
    frag.appendChild(_lienPage(1, categorie, tag, recherche));
    if (debut > 2) frag.appendChild(_ellipsis());
  }

  for (let p = debut; p <= fin; p++) {
    if (p === page) {
      const span = document.createElement('span');
      span.className = 'pagination__lien pagination__lien--actif';
      span.setAttribute('aria-current', 'page');
      span.textContent = String(p);
      frag.appendChild(span);
    } else {
      frag.appendChild(_lienPage(p, categorie, tag, recherche));
    }
  }

  if (fin < totalPages) {
    if (fin < totalPages - 1) frag.appendChild(_ellipsis());
    frag.appendChild(_lienPage(totalPages, categorie, tag, recherche));
  }

  if (page < totalPages) {
    const lien = _lienPage(page + 1, categorie, tag, recherche);
    lien.className = 'pagination__lien pagination__lien--next';
    lien.setAttribute('aria-label', 'Page suivante');
    lien.rel = 'next';
    frag.appendChild(lien);
  }

  zone.innerHTML = '';
  zone.appendChild(frag);
}

function _lienPage(p, categorie, tag, recherche) {
  const params = new URLSearchParams();
  if (p > 1)     params.set('page', String(p));
  if (categorie) params.set('categorie', categorie);
  if (tag)       params.set('tag', tag);
  if (recherche) params.set('q', recherche);
  const str  = params.toString();
  const a    = document.createElement('a');
  a.href     = `/blog/${str ? '?' + str : ''}`;
  a.className = 'pagination__lien';
  a.textContent = String(p);
  return a;
}

function _ellipsis() {
  const s = document.createElement('span');
  s.className = 'pagination__ellipsis';
  s.textContent = '...';
  s.setAttribute('aria-hidden', 'true');
  return s;
}

/* ──────────────────────────────────────
   COMPTEUR
────────────────────────────────────── */

function _mettreAJourCompteur(total, recherche) {
  const el = document.getElementById('compteur-articles');
  if (!el) return;
  if (recherche) {
    el.textContent = total === 0 ? 'Aucun résultat' : `${total} résultat${total > 1 ? 's' : ''}`;
  } else {
    el.textContent = `${total} article${total > 1 ? 's' : ''}`;
  }
}

function _echapper(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}