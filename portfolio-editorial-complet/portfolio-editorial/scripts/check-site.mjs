import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { projets } from '../content/projets.js';

const racine = process.cwd();
const erreurs = [];
const extensions = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt']);
const ancienBackend = new RegExp(['supa', 'base'].join(''), 'i');

async function existe(chemin) {
  try { await access(chemin); return true; } catch { return false; }
}

async function fichiersDossier(dossier) {
  const entrees = await readdir(path.join(racine, dossier), { withFileTypes: true });
  return entrees.filter((entree) => entree.isFile()).map((entree) => `${dossier ? `${dossier}/` : ''}${entree.name}`);
}

const fichiersRacine = await fichiersDossier('');
const fichiersProjets = await fichiersDossier('projets');
const fichiersScripts = await fichiersDossier('scripts');
const fichiersContenu = await fichiersDossier('content');
const fichiersStyles = await fichiersDossier('styles');
const fichiers = [...fichiersRacine, ...fichiersProjets, ...fichiersScripts, ...fichiersContenu, ...fichiersStyles]
  .filter((fichier) => extensions.has(path.extname(fichier)));
const pages = fichiers.filter((fichier) => fichier.endsWith('.html'));

function cheminLocal(lien) {
  const propre = lien.split('#')[0].split('?')[0];
  if (!propre) return null;
  if (propre === '/') return path.join(racine, 'index.html');
  return path.join(racine, propre.replace(/^\//, ''));
}

for (const fichier of fichiers) {
  const contenu = await readFile(path.join(racine, fichier), 'utf8');
  if (ancienBackend.test(contenu)) erreurs.push(`${fichier} : référence à l’ancien backend restante`);
  if (/\/(?:blog|admin)\//i.test(contenu)) erreurs.push(`${fichier} : ancien lien blog/admin restant`);
  if (/data-contenu\s*=/.test(contenu)) erreurs.push(`${fichier} : ancien contenu dynamique restant`);

  if (!fichier.endsWith('.html')) continue;
  const nombreH1 = (contenu.match(/<h1\b/g) || []).length;
  if (nombreH1 !== 1) erreurs.push(`${fichier} : ${nombreH1} titres h1 (1 attendu)`);

  for (const correspondance of contenu.matchAll(/<img\b[^>]*>/gi)) {
    const balise = correspondance[0];
    if (!/\bsrc\s*=\s*["'][^"']+["']/i.test(balise)) erreurs.push(`${fichier} : image sans attribut src`);
    if (!/\balt\s*=\s*["'][^"']*["']/i.test(balise)) erreurs.push(`${fichier} : image sans attribut alt`);
  }

  for (const correspondance of contenu.matchAll(/(?:href|src)=["']([^"']*)["']/gi)) {
    const lien = correspondance[1].trim();
    if (!lien || lien === '#') {
      erreurs.push(`${fichier} : lien ou source vide`);
      continue;
    }
    if (!lien.startsWith('/') || lien.startsWith('//')) continue;
    const cible = cheminLocal(lien);
    if (cible && !(await existe(cible))) erreurs.push(`${fichier} : cible locale introuvable (${lien})`);
  }
}

for (const projet of projets) {
  for (const champ of ['github', 'sourceUrl', 'role', 'livrables']) {
    if (!projet[champ]) erreurs.push(`content/projets.js : champ ${champ} manquant pour ${projet.slug}`);
  }
  for (const ressource of [projet.url, projet.image]) {
    const cible = cheminLocal(ressource);
    if (cible && !(await existe(cible))) erreurs.push(`content/projets.js : ressource introuvable (${ressource})`);
  }
}

const sitemap = await readFile(path.join(racine, 'sitemap.xml'), 'utf8');
for (const correspondance of sitemap.matchAll(/<loc>https:\/\/amlouki\.me(\/[^<]*)<\/loc>/g)) {
  const cible = cheminLocal(correspondance[1]);
  if (cible && !(await existe(cible))) erreurs.push(`sitemap.xml : page introuvable (${correspondance[1]})`);
}

if (erreurs.length) {
  console.error(`Échec des vérifications (${erreurs.length}) :`);
  erreurs.forEach((erreur) => console.error(`- ${erreur}`));
  process.exitCode = 1;
} else {
  console.log(`Vérifications réussies : ${pages.length} pages, ${projets.length} projets, liens locaux et ressources valides.`);
}
