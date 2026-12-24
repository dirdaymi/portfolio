/**
 * @fileoverview Rendu d'un article individuel
 */

export async function rendreArticle({ article, auteur, similaires }) {
  _rendreBreadcrumb(article);
  _rendreEntete(article);
  _rendreImage(article);
  _rendreContenu(article);
  _rendreToc();
  _rendreAuteur(auteur);
  _rendreSimilaires(similaires);
  _initialiserPartage(article);
  _initialiserLectureProgres();
}

/* ──────────────────────────────────────
   BREADCRUMB
────────────────────────────────────── */

function _rendreBreadcrumb(article) {
  const zone = document.getElementById('breadcrumb');
  if (!zone) return;

  const miettes = [
    { nom: 'Accueil', url: '/' },
    { nom: 'Blog',    url: '/blog/' },
    { nom: article.categories?.nom || 'Article',
      url: article.categories?.slug ? `/blog/?categorie=${article.categories.slug}` : '/blog/' },
    { nom: article.titre, url: null }   /* courant */
  ];

  zone.setAttribute('aria-label', "Fil d'Ariane");

  const ol = document.createElement('ol');
  ol.className = 'breadcrumb__liste';
  ol.setAttribute('role', 'list');

  miettes.forEach((m, i) => {
    const li  = document.createElement('li');
    li.className = 'breadcrumb__item';

    if (!m.url) {
      const span = document.createElement('span');
      span.setAttribute('aria-current', 'page');
      span.className = 'breadcrumb__courant';
      span.textContent = m.nom;
      li.appendChild(span);
    } else {
      const a = document.createElement('a');
      a.href = m.url;
      a.className = 'breadcrumb__lien';
      a.textContent = m.nom;
      li.appendChild(a);
      if (i < miettes.length - 1) {
        const sep = document.createElement('span');
        sep.className = 'breadcrumb__sep';
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '/';
        li.appendChild(sep);
      }
    }
    ol.appendChild(li);
  });

  zone.innerHTML = '';
  zone.appendChild(ol);
}

/* ──────────────────────────────────────
   EN-TÊTE
────────────────────────────────────── */

function _rendreEntete(article) {
  const h1 = document.getElementById('titre-article');
  if (h1) h1.textContent = article.titre;

  const sousTitre = document.getElementById('sous-titre-article');
  if (sousTitre) {
    sousTitre.textContent = article.sous_titre || '';
    sousTitre.hidden = !article.sous_titre;
  }

  const cat = document.getElementById('categorie-article');
  if (cat && article.categories) {
    cat.textContent = article.categories.nom;
    cat.href = `/blog/?categorie=${article.categories.slug || ''}`;
    cat.hidden = false;
  }

  const dateEl = document.getElementById('date-article');
  if (dateEl && article.date_publication) {
    dateEl.textContent = new Date(article.date_publication).toLocaleDateString('fr-FR', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
    dateEl.setAttribute('datetime', article.date_publication);
  }

  const temps = document.getElementById('temps-lecture');
  if (temps && article.temps_lecture) temps.textContent = `${article.temps_lecture} min de lecture`;

  const vues = document.getElementById('vues-article');
  if (vues && article.vues) vues.textContent = `${article.vues} vue${article.vues > 1 ? 's' : ''}`;

  const tags = document.getElementById('tags-article');
  if (tags && article.tags?.length) {
    tags.innerHTML = article.tags
      .map((t) => `<a href="/blog/?tag=${t}" class="tag-article">#${t}</a>`)
      .join('');
  }
}

/* ──────────────────────────────────────
   IMAGE DE COUVERTURE
────────────────────────────────────── */

function _rendreImage(article) {
  const zone = document.getElementById('image-couverture-article');
  if (!zone) return;

  if (!article.image_couverture) {
    zone.setAttribute('hidden', '');
    return;
  }

  zone.innerHTML = `
    <figure class="article-image-couverture">
      <img
        src="${article.image_couverture}"
        alt="${article.image_couverture_alt || article.titre}"
        width="1200" height="630"
        loading="eager"
        fetchpriority="high"
        decoding="async"
        class="article-image-couverture__img"
      >
      ${article.image_couverture_alt
        ? `<figcaption class="article-image-couverture__legende meta-editoriale">${article.image_couverture_alt}</figcaption>`
        : ''}
    </figure>`;
}

/* ──────────────────────────────────────
   CONTENU
────────────────────────────────────── */

function _rendreContenu(article) {
  const zone = document.getElementById('corps-article');
  if (!zone) return;

  /* Sanitisation basique */
  const contenu = (article.contenu_html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*["'][^"']*["']/gi, '');

  zone.innerHTML = contenu || `<p class="meta-editoriale">Contenu à venir.</p>`;

  /* Amélioration des liens externes */
  zone.querySelectorAll('a[href^="http"]').forEach((lien) => {
    if (!lien.getAttribute('target')) {
      lien.setAttribute('target', '_blank');
      lien.setAttribute('rel', 'noopener noreferrer');
    }
  });

  /* Lazy loading images du contenu */
  zone.querySelectorAll('img:not([loading])').forEach((img) => {
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
  });
}

/* ──────────────────────────────────────
   TABLE DES MATIÈRES
────────────────────────────────────── */

function _rendreToc() {
  const zoneToc = document.getElementById('toc-article');
  const corps   = document.getElementById('corps-article');
  if (!zoneToc || !corps) return;

  const titres = corps.querySelectorAll('h2, h3');
  if (titres.length < 3) { zoneToc.hidden = true; return; }

  const nav   = document.createElement('nav');
  nav.setAttribute('aria-label', 'Table des matières');
  nav.className = 'toc';

  const label = document.createElement('p');
  label.className = 'toc__titre label-ui';
  label.textContent = 'Sommaire';
  nav.appendChild(label);

  const ol = document.createElement('ol');
  ol.className = 'toc__liste';
  ol.setAttribute('role', 'list');

  titres.forEach((el) => {
    if (!el.id) {
      el.id = el.textContent.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').substring(0, 60);
    }
    const li = document.createElement('li');
    li.className = `toc__item toc__item--${el.tagName.toLowerCase()}`;
    const a = document.createElement('a');
    a.href = `#${el.id}`;
    a.className = 'toc__lien';
    a.textContent = el.textContent;
    li.appendChild(a);
    ol.appendChild(li);
  });

  nav.appendChild(ol);
  zoneToc.innerHTML = '';
  zoneToc.appendChild(nav);
  zoneToc.hidden = false;
}

/* ──────────────────────────────────────
   AUTEUR
────────────────────────────────────── */

function _rendreAuteur(auteur) {
  const zone = document.getElementById('auteur-article');
  if (!zone || !auteur) return;

  zone.innerHTML = `
    <div class="auteur-bloc">
      ${auteur.avatar
        ? `<img src="${auteur.avatar}" alt="Portrait de ${auteur.nom}" class="auteur-bloc__avatar" width="72" height="72" loading="lazy" decoding="async">`
        : ''}
      <div class="auteur-bloc__infos">
        <p class="auteur-bloc__label label-ui">Auteur</p>
        <p class="auteur-bloc__nom">${auteur.nom}</p>
        <p class="auteur-bloc__bio meta-editoriale">${auteur.bio_courte || ''}</p>
      </div>
    </div>`;
}

/* ──────────────────────────────────────
   ARTICLES SIMILAIRES
────────────────────────────────────── */

function _rendreSimilaires(similaires) {
  const zone = document.getElementById('articles-similaires');
  if (!zone || !similaires?.length) { zone?.setAttribute('hidden', ''); return; }

  const grille = document.getElementById('grille-similaires');
  if (!grille) return;

  grille.innerHTML = similaires.map((a) => {
    const date = a.date_publication
      ? new Date(a.date_publication).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
      : '';
    return `
      <article class="carte-article carte-article--compacte">
        <a href="/blog/article.html?slug=${a.slug}" class="carte-article__lien">
          <div class="carte-article__corps">
            ${a.categories?.nom ? `<span class="carte-article__categorie label-ui">${a.categories.nom}</span>` : ''}
            <h3 class="carte-article__titre">${a.titre}</h3>
            <footer class="carte-article__meta">
              ${date ? `<time datetime="${a.date_publication}" class="meta-editoriale">${date}</time>` : ''}
              ${a.temps_lecture ? `<span class="meta-editoriale">${a.temps_lecture} min</span>` : ''}
            </footer>
          </div>
        </a>
      </article>`;
  }).join('');
}

/* ──────────────────────────────────────
   PARTAGE
────────────────────────────────────── */

function _initialiserPartage(article) {
  const url = window.location.href;

  const btnLinkedin = document.getElementById('partage-linkedin');
  if (btnLinkedin) {
    btnLinkedin.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  }

  const btnCopier = document.getElementById('partage-copier');
  if (btnCopier) {
    btnCopier.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        const label = btnCopier.getAttribute('aria-label');
        btnCopier.setAttribute('aria-label', 'Lien copié !');
        setTimeout(() => btnCopier.setAttribute('aria-label', label), 2000);
      } catch { /* silencieux */ }
    });
  }
}

/* ──────────────────────────────────────
   BARRE DE PROGRESSION DE LECTURE
────────────────────────────────────── */

function _initialiserLectureProgres() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const barre = document.getElementById('barre-lecture');
  const corps = document.getElementById('corps-article');
  if (!barre || !corps) return;

  const maj = () => {
    const rect    = corps.getBoundingClientRect();
    const hauteur = corps.scrollHeight;
    const scrollY = Math.max(0, -rect.top);
    const pct     = Math.min(100, Math.round((scrollY / Math.max(1, hauteur - window.innerHeight)) * 100));
    barre.style.width = `${pct}%`;
    barre.setAttribute('aria-valuenow', String(pct));
  };

  window.addEventListener('scroll', maj, { passive: true });
}
