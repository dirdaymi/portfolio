import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';

const racine = process.cwd();
const port = Number(process.env.PORT || 3000);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf'
};

async function resoudreFichier(pathname) {
  const demande = decodeURIComponent(pathname);
  let chemin = path.resolve(racine, `.${demande}`);
  if (chemin !== racine && !chemin.startsWith(`${racine}${path.sep}`)) return null;

  const candidats = demande.endsWith('/')
    ? [path.join(chemin, 'index.html')]
    : [chemin, `${chemin}.html`, path.join(chemin, 'index.html')];

  for (const candidat of candidats) {
    try {
      const infos = await stat(candidat);
      if (infos.isFile()) return candidat;
    } catch { /* Essayer le candidat suivant. */ }
  }
  return null;
}

const serveur = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let fichier = await resoudreFichier(url.pathname);
    if (!fichier) {
      fichier = path.join(racine, '404.html');
      res.statusCode = 404;
    }

    res.setHeader('Content-Type', types[path.extname(fichier).toLowerCase()] || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-cache');
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(fichier).on('error', () => res.destroy()).pipe(res);
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Requête invalide');
  }
});

serveur.listen(port, () => {
  console.log(`Portfolio disponible sur http://localhost:${port}`);
});
