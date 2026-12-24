/**
 * @fileoverview Contrôleur page paramètres admin
 */
import { initialiserBarreAdmin, toast } from './utils-admin.js';
import { stockage } from '../storage/storage-manager.js';
import { CONFIG } from '../core/config.js';
import { initialiserIcones } from '../ui/lucide-init.js';

async function init() {
  const ok = await initialiserBarreAdmin();
  if (!ok) return;
  initialiserIcones();
  await _charger();
  _attacherEvenements();
}

async function _charger() {
  try {
    const [params, auteur] = await Promise.all([stockage.obtenirParametres(), stockage.obtenirAuteur()]);

    _val('nom-site',          params.nom_site);
    _val('slogan-site',       params.slogan_site);
    _val('url-site',          params.url_base || CONFIG.site?.urlBase);
    _val('articles-par-page', params.articles_par_page || 9);
    _val('ga-id',             params.google_analytics);

    if (auteur) {
      _val('auteur-nom',      auteur.nom);
      _val('auteur-titre',    auteur.titre_metier || auteur.titre);
      _val('auteur-bio',      auteur.bio_courte || auteur.bio);
      _val('auteur-email',    auteur.email);
      _val('auteur-linkedin', auteur.reseaux?.linkedin);
    }

    const mode = CONFIG.mode || 'local';
    const radioMode = document.getElementById(`mode-${mode}`);
    if (radioMode) radioMode.checked = true;

  } catch (err) {
    toast(`Erreur chargement : ${err.message}`, 'erreur');
  }
}

function _val(id, val) {
  const el = document.getElementById(id);
  if (el && val !== undefined && val !== null) el.value = val;
}

function _attacherEvenements() {
  document.getElementById('formulaire-parametres')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    btn.disabled = true;

    try {
      const params = {
        nom_site:           document.getElementById('nom-site')?.value.trim(),
        slogan_site:        document.getElementById('slogan-site')?.value.trim(),
        url_base:           document.getElementById('url-site')?.value.trim(),
        articles_par_page:  parseInt(document.getElementById('articles-par-page')?.value || '9', 10),
        google_analytics:   document.getElementById('ga-id')?.value.trim()
      };

      await Promise.all(
        Object.entries(params).map(([cle, val]) => stockage.mettreAJourParametre(cle, val))
      );

      const auteurData = {
        nom:          document.getElementById('auteur-nom')?.value.trim(),
        titre_metier: document.getElementById('auteur-titre')?.value.trim(),
        bio_courte:   document.getElementById('auteur-bio')?.value.trim(),
        email:        document.getElementById('auteur-email')?.value.trim(),
        reseaux:      { linkedin: document.getElementById('auteur-linkedin')?.value.trim() }
      };

      await stockage.mettreAJourAuteur(auteurData);
      toast('Paramètres enregistrés.', 'succes');
    } catch (err) {
      toast(`Erreur : ${err.message}`, 'erreur');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('btn-annuler')?.addEventListener('click', _charger);
}

init();
