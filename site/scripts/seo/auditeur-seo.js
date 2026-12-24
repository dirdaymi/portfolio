/**
 * @fileoverview Auditeur SEO embarqué — analyse la page courante en temps réel
 * Utilisé en développement et dans l'admin pour diagnostiquer les lacunes SEO.
 *
 * Usage :
 *   import { AuditeurSEO } from '/scripts/seo/auditeur-seo.js';
 *   const rapport = AuditeurSEO.analyser();
 *   console.table(rapport.checks);
 */

/* ═══════════════════════════════════════════════════════
   RÈGLES D'AUDIT
═══════════════════════════════════════════════════════ */

/** @typedef {'ok'|'avertissement'|'erreur'} StatutCheck */
/** @typedef {{ id: string, libelle: string, statut: StatutCheck, detail: string, correction?: string }} CheckSEO */

const REGLES = [
  /* ── Balises fondamentales ── */
  {
    id: 'title',
    libelle: 'Balise <title>',
    verifier() {
      const t = document.title.trim();
      if (!t)                 return _echec('Aucun titre défini.', 'Ajouter un <title> avec 50–60 caractères.');
      if (t.length < 10)      return _avertissement(`Titre trop court : ${t.length} car.`, 'Viser 50–60 caractères.');
      if (t.length > 70)      return _avertissement(`Titre trop long : ${t.length} car.`, 'Réduire à moins de 60 caractères.');
      return _ok(`${t.length} car. : "${t.substring(0, 50)}${t.length > 50 ? '...' : ''}"`);
    }
  },
  {
    id: 'meta-description',
    libelle: 'Méta description',
    verifier() {
      const d = document.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
      if (!d)           return _echec('Aucune méta description.', 'Ajouter <meta name="description">.');
      if (d.length < 50) return _avertissement(`Trop courte : ${d.length} car.`, 'Viser 120–160 caractères.');
      if (d.length > 165) return _avertissement(`Trop longue : ${d.length} car.`, 'Réduire à 160 caractères.');
      return _ok(`${d.length} car.`);
    }
  },
  {
    id: 'canonical',
    libelle: 'URL canonique',
    verifier() {
      const c = document.querySelector('link[rel="canonical"]')?.href;
      if (!c)           return _echec('Pas de balise canonique.', 'Ajouter <link rel="canonical" href="...">.');
      if (c.startsWith('http')) return _ok(c);
      return _avertissement('URL canonique relative.', 'Utiliser une URL absolue.');
    }
  },
  {
    id: 'h1',
    libelle: 'Balise H1 unique',
    verifier() {
      const h1s = document.querySelectorAll('h1');
      if (!h1s.length)   return _echec('Aucun H1 sur la page.', 'Ajouter un H1 descriptif.');
      if (h1s.length > 1) return _avertissement(`${h1s.length} H1 trouvés.`, 'Une seule balise H1 par page.');
      const texte = h1s[0].textContent.trim();
      if (!texte)        return _echec('H1 vide.', 'Remplir le H1 avec le titre principal.');
      return _ok(`"${texte.substring(0, 60)}"`);
    }
  },
  {
    id: 'lang',
    libelle: 'Attribut lang',
    verifier() {
      const lang = document.documentElement.getAttribute('lang');
      if (!lang)   return _echec('Attribut lang manquant sur <html>.', 'Ajouter lang="fr".');
      return _ok(`lang="${lang}"`);
    }
  },

  /* ── Open Graph ── */
  {
    id: 'og-title',
    libelle: 'OG:title',
    verifier() {
      const v = document.querySelector('meta[property="og:title"]')?.content;
      return v ? _ok(v.substring(0, 40)) : _avertissement('og:title manquant.');
    }
  },
  {
    id: 'og-description',
    libelle: 'OG:description',
    verifier() {
      const v = document.querySelector('meta[property="og:description"]')?.content;
      return v ? _ok(`${v.length} car.`) : _avertissement('og:description manquant.');
    }
  },
  {
    id: 'og-image',
    libelle: 'OG:image',
    verifier() {
      const v = document.querySelector('meta[property="og:image"]')?.content;
      if (!v) return _avertissement('og:image manquant.', 'Ajouter une image 1200×630.');
      if (!v.startsWith('http')) return _avertissement('og:image doit être une URL absolue.');
      return _ok(v.split('/').pop());
    }
  },
  {
    id: 'og-image-alt',
    libelle: 'OG:image:alt',
    verifier() {
      const v = document.querySelector('meta[property="og:image:alt"]')?.content;
      return v ? _ok(v.substring(0, 40)) : _avertissement('og:image:alt manquant (accessibilité partage social).');
    }
  },
  {
    id: 'twitter-card',
    libelle: 'Twitter Card',
    verifier() {
      const v = document.querySelector('meta[name="twitter:card"]')?.content;
      return v ? _ok(v) : _avertissement('twitter:card manquant.');
    }
  },

  /* ── Images ── */
  {
    id: 'images-alt',
    libelle: 'Alt des images',
    verifier() {
      const imgs    = document.querySelectorAll('img');
      const sansDec = document.querySelectorAll('img[role="presentation"], img[aria-hidden="true"]');
      const sansAlt = [...imgs].filter((img) =>
        !img.hasAttribute('alt') && !img.hasAttribute('aria-hidden') && img.getAttribute('role') !== 'presentation'
      );
      if (!imgs.length)      return _ok('Aucune image sur la page.');
      if (sansAlt.length)    return _echec(`${sansAlt.length} image(s) sans alt.`, 'Ajouter un attribut alt descriptif.');
      return _ok(`${imgs.length} image(s), toutes avec alt.`);
    }
  },
  {
    id: 'images-lazy',
    libelle: 'Lazy loading images',
    verifier() {
      const imgs      = document.querySelectorAll('img');
      const sansLazy  = [...imgs].filter((img) => !img.loading && !img.getAttribute('loading') && !img.getAttribute('fetchpriority'));
      if (!imgs.length)   return _ok('Aucune image.');
      if (sansLazy.length) return _avertissement(`${sansLazy.length} image(s) sans loading="lazy".`);
      return _ok('Toutes les images ont loading="lazy" ou fetchpriority.');
    }
  },

  /* ── Structure sémantique ── */
  {
    id: 'structure-semantique',
    libelle: 'Éléments sémantiques',
    verifier() {
      const requis = ['header', 'main', 'footer', 'nav'];
      const absents = requis.filter((tag) => !document.querySelector(tag));
      if (absents.length) return _avertissement(`Éléments absents : ${absents.join(', ')}.`);
      return _ok('header, main, footer, nav — tous présents.');
    }
  },
  {
    id: 'hierarchie-titres',
    libelle: 'Hiérarchie des titres',
    verifier() {
      const h1 = document.querySelectorAll('h1').length;
      const h2 = document.querySelectorAll('h2').length;
      if (h1 !== 1) return _avertissement(`${h1} H1 (attendu : exactement 1).`);
      if (!h2)      return _avertissement('Aucun H2 — structure de contenu plate.');
      return _ok(`1 H1, ${h2} H2.`);
    }
  },

  /* ── JSON-LD ── */
  {
    id: 'json-ld',
    libelle: 'Données structurées JSON-LD',
    verifier() {
      const scripts = document.querySelectorAll('script[type="application/ld+json"]');
      if (!scripts.length) return _avertissement('Aucun JSON-LD trouvé.', 'Ajouter au moins WebSite + BreadcrumbList.');

      const types = [];
      scripts.forEach((s) => {
        try {
          const obj = JSON.parse(s.textContent);
          types.push(obj['@type'] || '?');
        } catch { types.push('JSON invalide'); }
      });
      return _ok(`${scripts.length} schéma(s) : ${types.join(', ')}.`);
    }
  },

  /* ── Performance critique SEO ── */
  {
    id: 'viewport',
    libelle: 'Viewport meta',
    verifier() {
      const v = document.querySelector('meta[name="viewport"]')?.content;
      if (!v)   return _echec('Viewport meta manquant.', 'Ajouter <meta name="viewport" content="width=device-width, initial-scale=1.0">.');
      return _ok(v);
    }
  },
  {
    id: 'charset',
    libelle: 'Charset UTF-8',
    verifier() {
      const c = document.querySelector('meta[charset]')?.getAttribute('charset') ||
                document.characterSet;
      return c?.toUpperCase() === 'UTF-8' ? _ok('UTF-8') : _echec(`Charset : ${c}.`);
    }
  },
  {
    id: 'favicon',
    libelle: 'Favicon',
    verifier() {
      const f = document.querySelector('link[rel="icon"], link[rel="shortcut icon"]');
      return f ? _ok(f.href?.split('/').pop() || 'défini') : _avertissement('Favicon manquant.');
    }
  },
  {
    id: 'liens-internes',
    libelle: 'Liens sans texte descriptif',
    verifier() {
      const liens    = document.querySelectorAll('a[href]');
      const sansText = [...liens].filter((a) => {
        const t = (a.textContent + (a.getAttribute('aria-label') || '')).trim();
        return !t;
      });
      if (sansText.length) return _avertissement(`${sansText.length} lien(s) sans texte descriptif.`);
      return _ok(`${liens.length} lien(s) tous avec texte ou aria-label.`);
    }
  }
];

/* ═══════════════════════════════════════════════════════
   AUDITEUR
═══════════════════════════════════════════════════════ */

export const AuditeurSEO = {

  /**
   * Lance l'audit complet de la page courante
   * @returns {{ score: number, checks: CheckSEO[], erreurs: number, avertissements: number }}
   */
  analyser() {
    const checks = REGLES.map((regle) => {
      try {
        const resultat = regle.verifier();
        return { id: regle.id, libelle: regle.libelle, ...resultat };
      } catch (err) {
        return { id: regle.id, libelle: regle.libelle, statut: 'erreur', detail: `Exception : ${err.message}` };
      }
    });

    const erreurs       = checks.filter((c) => c.statut === 'erreur').length;
    const avertissements = checks.filter((c) => c.statut === 'avertissement').length;
    const ok            = checks.filter((c) => c.statut === 'ok').length;
    const score         = Math.round((ok / checks.length) * 100);

    return { score, checks, erreurs, avertissements, ok, total: checks.length };
  },

  /**
   * Affiche l'audit dans la console (mode développement)
   */
  afficherDansConsole() {
    if (location.hostname !== 'localhost' && !location.hostname.includes('127.0.0.1')) return;

    const { score, checks, erreurs, avertissements } = this.analyser();
    const couleur = score >= 90 ? 'color:green' : score >= 60 ? 'color:orange' : 'color:red';

    console.groupCollapsed(`%c[SEO Audit] Score : ${score}/100 — ${erreurs} erreur(s) · ${avertissements} avertissement(s)`, couleur);
    checks.forEach((c) => {
      const ic = c.statut === 'ok' ? '✅' : c.statut === 'avertissement' ? '⚠️' : '❌';
      console.log(`${ic} ${c.libelle} : ${c.detail}${c.correction ? ' → ' + c.correction : ''}`);
    });
    console.groupEnd();
  }
};

/* ─── Constructeurs internes ─── */

function _ok(detail = '')          { return { statut: 'ok',           detail }; }
function _avertissement(detail, correction) { return { statut: 'avertissement', detail, correction }; }
function _echec(detail, correction)       { return { statut: 'erreur',        detail, correction }; }
