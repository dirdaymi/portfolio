/**
 * @fileoverview Éditeur d'article admin — rich text contenteditable + sauvegarde
 */
import { verifierAccesAdmin } from '../auth/garde.js';
import { stockage } from '../storage/storage-manager.js';
import { toast, genererSlug, debounce } from './utils-admin.js';
import { initialiserIcones } from '../ui/lucide-init.js';

/* ── État global ── */
let _id = null;
let _sauvegardePendante = false;

async function init() {
  const { autorise } = await verifierAccesAdmin();
  if (!autorise) return;

  initialiserIcones();

  /* ID depuis l'URL */
  const params = new URLSearchParams(window.location.search);
  _id = params.get('id') || null;

  await _chargerCategories();

  if (_id) {
    await _chargerArticle(_id);
    document.title = 'Modifier l\'article — Admin';
  } else {
    /* Pré-remplir la date */
    const dateInput = document.getElementById('date-publication');
    if (dateInput) dateInput.value = new Date().toISOString().slice(0, 16);
  }

  _attacherEvenements();
}

/* ── Chargement ── */

async function _chargerCategories() {
  const sel = document.getElementById('categorie-article');
  if (!sel) return;
  try {
    const cats = await stockage.obtenirCategories('blog');
    cats.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id; opt.textContent = c.nom;
      sel.appendChild(opt);
    });
  } catch { /* silencieux */ }
}

async function _chargerArticle(id) {
  try {
    const { donnees } = await stockage.obtenirArticlesAdmin({ page: 1, parPage: 100 });
    const a = donnees.find((x) => x.id === id);
    if (!a) { toast('Article introuvable.', 'erreur'); return; }

    _remplirChamp('titre-article', a.titre);
    _remplirChamp('sous-titre-article', a.sous_titre);
    _remplirChamp('extrait-article', a.extrait, true);
    _remplirChamp('slug-article', a.slug);
    _remplirChamp('seo-titre', a.seo_titre);
    _remplirChamp('seo-description', a.seo_description, true);
    _remplirChamp('url-couverture', a.image_couverture);
    _remplirChamp('alt-couverture', a.image_couverture_alt);
    _remplirChamp('tags-article', a.tags?.join(', '));

    const corps = document.getElementById('corps-editeur');
    if (corps) corps.innerHTML = a.contenu_html || '';

    const statut = document.getElementById('statut-article');
    if (statut) statut.value = a.statut || 'brouillon';

    const epingle = document.getElementById('epingle-article');
    if (epingle) epingle.checked = a.epingle || false;

    const noindex = document.getElementById('seo-noindex');
    if (noindex) noindex.checked = a.seo_noindex || false;

    const cat = document.getElementById('categorie-article');
    if (cat && a.categorie_id) cat.value = a.categorie_id;

    if (a.date_publication) {
      const dp = document.getElementById('date-publication');
      if (dp) dp.value = a.date_publication.slice(0, 16);
    }

    if (a.image_couverture) _mettreAJourApercu(a.image_couverture);

    const statusEl = document.getElementById('editeur-statut');
    if (statusEl) statusEl.textContent = a.statut === 'publie' ? 'Publié' : 'Brouillon';

  } catch (err) {
    toast(`Erreur chargement : ${err.message}`, 'erreur');
  }
}

function _remplirChamp(id, val, textarea = false) {
  if (!val) return;
  const el = document.getElementById(id);
  if (!el) return;
  if (textarea && el.tagName === 'TEXTAREA') el.value = val;
  else if (el.tagName === 'INPUT') el.value = val;
}

/* ── Collecte des données ── */

function _collecterDonnees() {
  const corps = document.getElementById('corps-editeur');
  return {
    titre:               document.getElementById('titre-article')?.value.trim()        || '',
    sous_titre:          document.getElementById('sous-titre-article')?.value.trim()   || '',
    slug:                document.getElementById('slug-article')?.value.trim()         || '',
    extrait:             document.getElementById('extrait-article')?.value.trim()      || '',
    contenu_html:        corps?.innerHTML                                               || '',
    image_couverture:    document.getElementById('url-couverture')?.value.trim()       || '',
    image_couverture_alt: document.getElementById('alt-couverture')?.value.trim()      || '',
    seo_titre:           document.getElementById('seo-titre')?.value.trim()            || '',
    seo_description:     document.getElementById('seo-description')?.value.trim()      || '',
    seo_noindex:         document.getElementById('seo-noindex')?.checked               || false,
    categorie_id:        document.getElementById('categorie-article')?.value           || null,
    tags:                (document.getElementById('tags-article')?.value || '').split(',').map((t) => t.trim()).filter(Boolean),
    statut:              document.getElementById('statut-article')?.value              || 'brouillon',
    publie:              document.getElementById('statut-article')?.value === 'publie',
    epingle:             document.getElementById('epingle-article')?.checked           || false,
    date_publication:    document.getElementById('date-publication')?.value            || new Date().toISOString()
  };
}

/* ── Sauvegarde ── */

async function _sauvegarder(publier = false) {
  if (_sauvegardePendante) return;
  _sauvegardePendante = true;

  const btn = document.getElementById(publier ? 'btn-publier' : 'btn-enregistrer');
  if (btn) { btn.disabled = true; btn.innerHTML = `<i data-lucide="loader" aria-hidden="true"></i> Enregistrement...`; }

  const donnees = _collecterDonnees();

  if (!donnees.titre) { toast('Le titre est requis.', 'erreur'); _sauvegardePendante = false; if (btn) { btn.disabled = false; initialiserIcones(); } return; }
  if (!donnees.slug) donnees.slug = genererSlug(donnees.titre);
  if (publier) { donnees.statut = 'publie'; donnees.publie = true; }

  try {
    let article;
    if (_id) {
      article = await stockage.mettreAJourArticle(_id, donnees);
    } else {
      article = await stockage.creerArticle(donnees);
      _id = article.id;
      /* Mise à jour URL sans rechargement */
      window.history.replaceState({}, '', `/admin/articles/editeur.html?id=${_id}`);
    }

    const statutEl = document.getElementById('editeur-statut');
    if (statutEl) statutEl.textContent = article.statut === 'publie' ? 'Publié' : 'Brouillon';

    toast(publier ? 'Article publié !' : 'Enregistré.', 'succes');
  } catch (err) {
    toast(`Erreur : ${err.message}`, 'erreur');
  } finally {
    _sauvegardePendante = false;
    if (btn) { btn.disabled = false; initialiserIcones(); }
  }
}

/* ── Toolbar rich text ── */

function _executerCommande(cmd) {
  const editeur = document.getElementById('corps-editeur');
  if (!editeur) return;
  editeur.focus();

  const commandesNatives = ['bold','italic','underline','insertUnorderedList','insertOrderedList','removeFormat','createLink'];

  if (commandesNatives.includes(cmd)) {
    if (cmd === 'createLink') {
      const url = prompt('URL du lien :');
      if (url) document.execCommand(cmd, false, url);
    } else {
      document.execCommand(cmd, false, null);
    }
    return;
  }

  const sel = window.getSelection();
  if (!sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const texte = range.toString() || 'Titre';

  if (cmd === 'h2' || cmd === 'h3') {
    const el = document.createElement(cmd);
    el.textContent = texte;
    range.deleteContents();
    range.insertNode(el);
    return;
  }

  if (cmd === 'blockquote') {
    const bq = document.createElement('blockquote');
    bq.textContent = texte || 'Citation';
    range.deleteContents();
    range.insertNode(bq);
    return;
  }

  if (cmd === 'code') {
    const code = document.createElement('code');
    code.textContent = texte || 'code';
    range.deleteContents();
    range.insertNode(code);
    return;
  }

  if (cmd === 'pre') {
    const pre = document.createElement('pre');
    pre.textContent = texte || '// code ici';
    range.deleteContents();
    range.insertNode(pre);
    return;
  }

  if (cmd === 'insererImage') {
    const url = prompt('URL de l\'image :');
    const alt = prompt('Texte alternatif :') || '';
    if (url) {
      const img = document.createElement('img');
      img.src = url; img.alt = alt;
      range.insertNode(img);
    }
  }
}

/* ── Aperçu couverture ── */

function _mettreAJourApercu(url) {
  const zone = document.getElementById('apercu-couverture');
  if (!zone || !url) return;

  let img = zone.querySelector('img');
  if (!img) {
    zone.innerHTML = '';
    img = document.createElement('img');
    img.alt = 'Aperçu couverture';
    zone.appendChild(img);
  }
  img.src = url;
}

/* ── Événements ── */

function _attacherEvenements() {
  /* Toolbar */
  document.querySelectorAll('.btn-toolbar').forEach((btn) => {
    btn.addEventListener('click', () => _executerCommande(btn.dataset.cmd));
  });

  /* Sauvegarde */
  document.getElementById('btn-enregistrer')?.addEventListener('click', () => _sauvegarder(false));
  document.getElementById('btn-publier')?.addEventListener('click', () => _sauvegarder(true));

  /* Aperçu */
  document.getElementById('btn-apercu')?.addEventListener('click', () => {
    const slug = document.getElementById('slug-article')?.value;
    if (slug) window.open(`/blog/article.html?slug=${slug}`, '_blank');
    else toast('Enregistrez d\'abord l\'article.', 'info');
  });

  /* Slug auto depuis titre */
  const titreInput = document.getElementById('titre-article');
  const slugInput  = document.getElementById('slug-article');
  const apercuUrl  = document.getElementById('apercu-url');

  const mettreAJourSlug = debounce(() => {
    if (!slugInput?.value) {
      const slug = genererSlug(titreInput?.value || '');
      if (slugInput) slugInput.value = slug;
      if (apercuUrl) apercuUrl.textContent = `/blog/article.html?slug=${slug}`;
    }
  }, 500);

  titreInput?.addEventListener('input', mettreAJourSlug);
  slugInput?.addEventListener('input', () => {
    if (apercuUrl) apercuUrl.textContent = `/blog/article.html?slug=${slugInput.value}`;
  });

  /* Compteurs caractères */
  _attacherCompteur('extrait-article', 'compteur-extrait', 250);
  _attacherCompteur('seo-titre', 'compteur-seo-titre', 60);
  _attacherCompteur('seo-description', 'compteur-seo-desc', 160);

  /* Aperçu couverture à la saisie URL */
  document.getElementById('url-couverture')?.addEventListener('change', (e) => _mettreAJourApercu(e.target.value));

  /* Raccourcis clavier */
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); _sauvegarder(false); }
  });

  /* Avertissement départ non sauvegardé */
  document.getElementById('corps-editeur')?.addEventListener('input', () => {
    window.onbeforeunload = () => 'Des modifications non sauvegardées seront perdues.';
  });
}

function _attacherCompteur(champId, compteurId, max) {
  const champ    = document.getElementById(champId);
  const compteur = document.getElementById(compteurId);
  if (!champ || !compteur) return;

  const maj = () => {
    const len = champ.value.length;
    compteur.textContent = `${len}/${max}`;
    compteur.classList.toggle('depasse', len > max);
  };
  champ.addEventListener('input', maj);
  maj();
}

init();
