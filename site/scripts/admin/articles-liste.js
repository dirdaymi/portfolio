/**
 * @fileoverview Contrôleur liste articles admin — CRUD complet
 */
import { initialiserBarreAdmin, toast, formaterDate, debounce } from './utils-admin.js';
import { stockage } from '../storage/storage-manager.js';
import { initialiserIcones } from '../ui/lucide-init.js';

let _page = 1;
const _parPage = 20;
let _filtres = { statut: '', categorie: '', recherche: '' };
let _idASupprimer = null;

async function init() {
  const ok = await initialiserBarreAdmin();
  if (!ok) return;

  await _chargerCategories();
  await _chargerArticles();
  _attacherEvenements();
}

async function _chargerCategories() {
  const sel = document.getElementById('filtre-categorie');
  if (!sel) return;
  try {
    const cats = await stockage.obtenirCategories('blog');
    cats.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.nom;
      sel.appendChild(opt);
    });
  } catch { /* silencieux */ }
}

async function _chargerArticles() {
  const corps = document.getElementById('corps-tableau-articles');
  if (!corps) return;
  corps.innerHTML = `<tr><td colspan="6" class="tableau-admin__vide" aria-live="polite">Chargement...</td></tr>`;

  try {
    const res = await stockage.obtenirArticlesAdmin({
      page: _page, parPage: _parPage, filtres: {
        ...((_filtres.statut)    && { statut:    _filtres.statut }),
        ...((_filtres.categorie) && { categorie: _filtres.categorie })
      }
    });

    let articles = res.donnees;

    /* Recherche locale */
    if (_filtres.recherche) {
      const t = _filtres.recherche.toLowerCase();
      articles = articles.filter((a) => a.titre?.toLowerCase().includes(t) || a.slug?.includes(t));
    }

    document.getElementById('compteur-table').textContent = `${res.total} article${res.total > 1 ? 's' : ''}`;

    if (!articles.length) {
      corps.innerHTML = `<tr><td colspan="6" class="tableau-admin__vide">Aucun article trouvé.</td></tr>`;
      document.getElementById('pagination-table').hidden = true;
      initialiserIcones(); return;
    }

    const frag = document.createDocumentFragment();
    articles.forEach((a) => frag.appendChild(_creerLigne(a)));
    corps.innerHTML = '';
    corps.appendChild(frag);

    _mettreAJourPagination(res.total);
    initialiserIcones();
  } catch (err) {
    corps.innerHTML = `<tr><td colspan="6" class="tableau-admin__vide" style="color:var(--couleur-erreur)">Erreur : ${err.message}</td></tr>`;
  }
}

function _creerLigne(a) {
  const tr = document.createElement('tr');
  const badgeClass = a.statut === 'publie' ? 'badge--publie' : a.statut === 'archive' ? 'badge--archive' : 'badge--brouillon';
  const badgeLabel = a.statut === 'publie' ? 'Publié' : a.statut === 'archive' ? 'Archivé' : 'Brouillon';

  tr.innerHTML = `
    <td class="tableau-admin__titre">
      <a href="/admin/articles/editeur.html?id=${a.id}">${a.titre || '(Sans titre)'}</a>
    </td>
    <td><span class="meta-editoriale">${a.categories?.nom || '—'}</span></td>
    <td><span class="badge ${badgeClass}">${badgeLabel}</span></td>
    <td class="meta-editoriale">${formaterDate(a.date_modification)}</td>
    <td class="meta-editoriale">${a.vues ?? '—'}</td>
    <td>
      <div class="tableau-admin__actions">
        <a href="/admin/articles/editeur.html?id=${a.id}" class="btn-admin btn-admin--outline btn-admin--petit" aria-label="Modifier ${a.titre}">
          <i data-lucide="pencil" aria-hidden="true"></i>
        </a>
        <a href="/blog/article.html?slug=${a.slug}" target="_blank" rel="noopener" class="btn-admin btn-admin--outline btn-admin--petit" aria-label="Voir ${a.titre}">
          <i data-lucide="eye" aria-hidden="true"></i>
        </a>
        <button type="button" class="btn-admin btn-admin--danger btn-admin--petit" data-id="${a.id}" aria-label="Supprimer ${a.titre}">
          <i data-lucide="trash-2" aria-hidden="true"></i>
        </button>
      </div>
    </td>`;

  tr.querySelector('[data-id]')?.addEventListener('click', (e) => {
    _idASupprimer = e.currentTarget.dataset.id;
    document.getElementById('modal-suppression')?.showModal();
  });

  return tr;
}

function _mettreAJourPagination(total) {
  const zone = document.getElementById('pagination-table');
  const info = document.getElementById('info-pagination');
  const btnP = document.getElementById('btn-precedent');
  const btnS = document.getElementById('btn-suivant');
  const totalPages = Math.ceil(total / _parPage);

  zone.hidden = totalPages <= 1;
  if (info) info.textContent = `Page ${_page} / ${totalPages}`;
  if (btnP) btnP.disabled = _page <= 1;
  if (btnS) btnS.disabled = _page >= totalPages;
}

function _attacherEvenements() {
  const rechercheDebounce = debounce(async (val) => {
    _filtres.recherche = val; _page = 1; await _chargerArticles();
  }, 350);

  document.getElementById('recherche-articles')?.addEventListener('input', (e) => rechercheDebounce(e.target.value));
  document.getElementById('filtre-statut')?.addEventListener('change', async (e) => { _filtres.statut = e.target.value; _page = 1; await _chargerArticles(); });
  document.getElementById('filtre-categorie')?.addEventListener('change', async (e) => { _filtres.categorie = e.target.value; _page = 1; await _chargerArticles(); });
  document.getElementById('btn-precedent')?.addEventListener('click', async () => { if (_page > 1) { _page--; await _chargerArticles(); } });
  document.getElementById('btn-suivant')?.addEventListener('click', async () => { _page++; await _chargerArticles(); });

  /* Modal */
  document.getElementById('modal-annuler')?.addEventListener('click', () => {
    document.getElementById('modal-suppression')?.close();
    _idASupprimer = null;
  });

  document.getElementById('modal-confirmer')?.addEventListener('click', async () => {
    if (!_idASupprimer) return;
    try {
      await stockage.supprimerArticle(_idASupprimer);
      toast('Article supprimé.', 'succes');
      document.getElementById('modal-suppression')?.close();
      _idASupprimer = null;
      await _chargerArticles();
    } catch (err) {
      toast(`Erreur : ${err.message}`, 'erreur');
    }
  });
}

init();
