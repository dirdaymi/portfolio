/**
 * @fileoverview Contrôleur du tableau de bord admin — stats + activité récente
 */
import { initialiserBarreAdmin, toast, formaterDate } from './utils-admin.js';
import { stockage } from '../storage/storage-manager.js';
import { initialiserIcones } from '../ui/lucide-init.js';

async function init() {
  const ok = await initialiserBarreAdmin();
  if (!ok) return;
  initialiserIcones();

  await Promise.all([_chargerStats(), _chargerActiviteRecente()]);
}

async function _chargerStats() {
  try {
    const [{ total: totalArticles }, { total: totalProjets }, { total: totalMedias }] = await Promise.all([
      stockage.obtenirArticlesAdmin({ page: 1, parPage: 1 }),
      stockage.obtenirProjets({ parPage: 1 }),
      stockage.obtenirMedias({ parPage: 1 })
    ]);

    const { donnees: articles } = await stockage.obtenirArticlesAdmin({ page: 1, parPage: 500 });
    const publies   = articles.filter((a) => a.statut === 'publie' || a.publie).length;
    const brouillons = articles.filter((a) => a.statut === 'brouillon').length;
    const vues      = articles.reduce((s, a) => s + (a.vues || 0), 0);

    _setStat('stat-articles', totalArticles);
    _setStat('stat-publies', publies);
    _setStat('stat-brouillons', brouillons);
    _setStat('stat-projets', totalProjets);
    _setStat('stat-medias', totalMedias);
    _setStat('stat-vues', vues);
  } catch (err) {
    console.warn('[Dashboard]', err.message);
  }
}

function _setStat(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

async function _chargerActiviteRecente() {
  const zone = document.getElementById('activite-recente');
  if (!zone) return;

  try {
    const { donnees } = await stockage.obtenirArticlesAdmin({ page: 1, parPage: 5 });
    if (!donnees.length) { zone.innerHTML = '<p class="meta-editoriale">Aucun article.</p>'; return; }

    const frag = document.createDocumentFragment();
    donnees.forEach((a) => {
      const div = document.createElement('div');
      div.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:var(--espace-4);padding:var(--espace-3) 0;border-bottom:var(--bord-fin);';
      div.innerHTML = `
        <div>
          <p style="font-size:var(--taille-sm);font-weight:600;margin-bottom:2px;">${a.titre || '(Sans titre)'}</p>
          <p class="meta-editoriale">${formaterDate(a.date_modification)}</p>
        </div>
        <div style="display:flex;align-items:center;gap:var(--espace-2);">
          <span class="badge badge--${a.statut || 'brouillon'}">${a.statut === 'publie' ? 'Publié' : 'Brouillon'}</span>
          <a href="/admin/articles/editeur.html?id=${a.id}" class="btn-admin btn-admin--outline btn-admin--petit">
            <i data-lucide="pencil" aria-hidden="true"></i>
          </a>
        </div>`;
      frag.appendChild(div);
    });

    zone.innerHTML = '';
    zone.appendChild(frag);
    initialiserIcones();
  } catch (err) {
    zone.innerHTML = `<p class="meta-editoriale" style="color:var(--couleur-erreur)">Erreur : ${err.message}</p>`;
  }
}

init();
