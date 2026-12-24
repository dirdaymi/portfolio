/**
 * @fileoverview Contrôleur page SEO admin — analyse et score
 */
import { initialiserBarreAdmin, toast } from './utils-admin.js';
import { stockage } from '../storage/storage-manager.js';
import { initialiserIcones } from '../ui/lucide-init.js';

async function init() {
  const ok = await initialiserBarreAdmin();
  if (!ok) return;
  initialiserIcones();
  await _analyser();
  _attacherEvenements();
}

async function _analyser() {
  try {
    const { donnees: articles } = await stockage.obtenirArticlesAdmin({ page: 1, parPage: 100 });
    const publies = articles.filter((a) => a.statut === 'publie' || a.publie);

    /* Calcul du score */
    const checks = _evaluer(publies, articles);
    const score  = Math.round(checks.filter((c) => c.statut === 'ok').length / checks.length * 100);

    /* Score UI */
    const cercle = document.getElementById('cercle-score');
    const valeur = document.getElementById('score-valeur');
    const titreEl = document.getElementById('score-titre');
    const detailEl = document.getElementById('score-detail');

    if (valeur)  valeur.textContent = score;
    if (cercle)  cercle.style.borderColor = score >= 80 ? 'var(--couleur-succes)' : score >= 50 ? 'var(--couleur-accent)' : 'var(--couleur-erreur)';
    if (titreEl) titreEl.textContent = score >= 80 ? 'Bon référencement' : score >= 50 ? 'À améliorer' : 'Attention requise';
    if (detailEl) detailEl.textContent = `${checks.filter((c) => c.statut === 'ok').length} / ${checks.length} points validés`;

    /* Checklist */
    const checklist = document.getElementById('seo-checklist');
    if (checklist) {
      checklist.innerHTML = '';
      checks.forEach((c) => {
        const div = document.createElement('div');
        div.className = `seo-item seo-item--${c.statut}`;
        div.innerHTML = `
          <div class="seo-item__icone">
            <i data-lucide="${c.statut === 'ok' ? 'check-circle' : c.statut === 'avertissement' ? 'alert-triangle' : 'x-circle'}" aria-hidden="true"></i>
          </div>
          <div class="seo-item__texte">
            <strong>${c.titre}</strong>
            <p class="meta-editoriale" style="margin-top:var(--espace-1);">${c.detail}</p>
          </div>`;
        checklist.appendChild(div);
      });
      initialiserIcones();
    }

    /* Articles à optimiser */
    const liste = document.getElementById('liste-articles-seo');
    if (liste) {
      const aOptimiser = articles.filter((a) => !a.seo_titre || !a.seo_description || !a.image_couverture);
      if (!aOptimiser.length) {
        liste.innerHTML = '<p class="meta-editoriale" style="color:var(--couleur-succes);">Tous les articles sont optimisés.</p>';
      } else {
        liste.innerHTML = aOptimiser.map((a) => {
          const manque = [
            !a.seo_titre       && 'titre SEO',
            !a.seo_description && 'méta description',
            !a.image_couverture && 'image de couverture'
          ].filter(Boolean).join(', ');

          return `
            <div class="seo-item seo-item--avertissement">
              <div class="seo-item__icone"><i data-lucide="alert-triangle" aria-hidden="true"></i></div>
              <div class="seo-item__texte" style="flex:1;">
                <strong>${a.titre || '(Sans titre)'}</strong>
                <p class="meta-editoriale" style="margin-top:var(--espace-1);">Manquant : ${manque}</p>
              </div>
              <a href="/admin/articles/editeur.html?id=${a.id}" class="btn-admin btn-admin--outline btn-admin--petit">
                Corriger
              </a>
            </div>`;
        }).join('');
        initialiserIcones();
      }
    }
  } catch (err) {
    toast(`Erreur analyse : ${err.message}`, 'erreur');
  }
}

function _evaluer(publies, tous) {
  return [
    {
      statut: publies.length > 0 ? 'ok' : 'erreur',
      titre: 'Articles publiés',
      detail: `${publies.length} article${publies.length > 1 ? 's' : ''} publié${publies.length > 1 ? 's' : ''}`
    },
    {
      statut: tous.filter((a) => a.seo_titre).length === tous.length ? 'ok' : 'avertissement',
      titre: 'Titres SEO',
      detail: `${tous.filter((a) => a.seo_titre).length} / ${tous.length} articles avec titre SEO`
    },
    {
      statut: tous.filter((a) => a.seo_description).length === tous.length ? 'ok' : 'avertissement',
      titre: 'Méta descriptions',
      detail: `${tous.filter((a) => a.seo_description).length} / ${tous.length} articles avec méta description`
    },
    {
      statut: tous.filter((a) => a.image_couverture).length === tous.length ? 'ok' : 'avertissement',
      titre: 'Images de couverture',
      detail: `${tous.filter((a) => a.image_couverture).length} / ${tous.length} articles avec image`
    },
    {
      statut: tous.filter((a) => a.categorie_id).length > 0 ? 'ok' : 'avertissement',
      titre: 'Catégories',
      detail: `${tous.filter((a) => a.categorie_id).length} articles catégorisés`
    }
  ];
}

function _attacherEvenements() {
  document.getElementById('btn-generer-sitemap')?.addEventListener('click', async () => {
    try {
      const { donnees: articles } = await stockage.obtenirArticles({ parPage: 500 });
      const urlBase = 'https://amlouki.fr';
      const aujourdhui = new Date().toISOString().split('T')[0];

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${urlBase}/</loc><lastmod>${aujourdhui}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>
  <url><loc>${urlBase}/blog/</loc><lastmod>${aujourdhui}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>
  <url><loc>${urlBase}/portfolio/</loc><lastmod>${aujourdhui}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>
${articles.map((a) => `  <url><loc>${urlBase}/blog/article.html?slug=${a.slug}</loc><lastmod>${(a.date_modification || a.date_publication || aujourdhui).split('T')[0]}</lastmod><priority>0.7</priority></url>`).join('\n')}
</urlset>`;

      /* Téléchargement */
      const blob = new Blob([sitemap], { type: 'application/xml' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url; a.download = 'sitemap.xml'; a.click();
      URL.revokeObjectURL(url);

      toast('Sitemap généré et téléchargé.', 'succes');
    } catch (err) {
      toast(`Erreur : ${err.message}`, 'erreur');
    }
  });
}

init();
