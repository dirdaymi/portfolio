# ARCHITECTURE MAÎTRE — PORTFOLIO CMS ÉDITORIAL
## Plateforme Serverless · Édition Vintage · Propulsé par l'IA

**Version** : 1.0.0  
**Statut** : Spécification de Production  
**Langue** : Français (UI, code, documentation)  
**Auteur** : Architecte Principal Systèmes

---

# TABLE DES MATIÈRES

1. Architecture Système
2. Structure des Fichiers
3. Système de Design
4. Directives UI
5. Architecture Supabase
6. Schéma de Base de Données
7. Couche d'Abstraction Stockage
8. Stratégie SEO
9. Stratégie Accessibilité
10. Stratégie Performance
11. Architecture du Panneau Admin
12. Architecture du Moteur Blog
13. Architecture du Système IA
14. Stratégie Sécurité
15. Système Responsive
16. Stratégie de Déploiement
17. Feuille de Route
18. Décomposition des Tâches

---

# 1. ARCHITECTURE SYSTÈME

## 1.1 Vue d'Ensemble

```
┌─────────────────────────────────────────────────────────────────┐
│                    CLIENT (Navigateur)                          │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────────────┐   │
│  │  Site Public │  │  Blog Public │  │   Admin Dashboard    │   │
│  │  /index.html │  │  /blog/      │  │   /admin/            │   │
│  └──────┬──────┘  └──────┬──────┘  └──────────┬───────────┘   │
│         │                │                      │               │
│         └────────────────┴──────────────────────┘               │
│                          │                                       │
│              ┌───────────▼────────────┐                         │
│              │  StorageManager (JS)   │                         │
│              │  Couche d'Abstraction  │                         │
│              └───────────┬────────────┘                         │
│                          │                                       │
│           ┌──────────────┼──────────────┐                       │
│           │              │              │                       │
│    SupabaseAdapter  LocalJsonAdapter   CacheLayer               │
│           │              │                                       │
└───────────┼──────────────┼─────────────────────────────────────┘
            │              │
    ┌───────▼──────┐  ┌────▼──────────┐
    │  Supabase    │  │  /data/*.json  │
    │  PostgreSQL  │  │  Fallback Mode │
    │  Storage     │  └───────────────┘
    │  Auth        │
    └──────────────┘
            │
    ┌───────▼──────────────────────────┐
    │         APIs Externes            │
    │  Gemini API / OpenAI API         │
    │  Claude API (optionnel)          │
    └──────────────────────────────────┘
```

## 1.2 Principes Architecturaux

| Principe | Décision |
|---|---|
| Zéro serveur backend | Toute logique côté client ou Supabase Edge Functions |
| Zéro framework JS | Vanilla JS modulaire (ES Modules natifs) |
| Séparation des préoccupations | Module par domaine fonctionnel |
| Résilience des données | Mode double : Supabase + JSON local |
| Performance first | Lazy loading, WebP, preconnect, code splitting |
| Sécurité par défaut | RLS Supabase, sanitisation HTML, CSP headers |
| SEO structurel | HTML sémantique, JSON-LD, sitemap.xml, robots.txt |

## 1.3 Modèle de Flux de Données

```
Requête Utilisateur
       │
       ▼
Router SPA (history API)
       │
       ▼
Page Controller
       │
       ▼
StorageManager.get()
       │
  ┌────┴────┐
  │         │
Supabase  JSON Local
  │         │
  └────┬────┘
       │
       ▼
Template Engine (Vanilla JS)
       │
       ▼
DOM Renderer + Hydration
       │
       ▼
SEO Injector (meta, JSON-LD)
       │
       ▼
Performance Monitor
```

---

# 2. STRUCTURE DES FICHIERS

```
/
├── index.html                          # Page d'accueil publique
├── robots.txt                          # Directives robots
├── sitemap.xml                         # Sitemap statique (généré)
├── manifest.webmanifest                # PWA manifest
├── sw.js                               # Service Worker (cache statique)
│
├── blog/
│   ├── index.html                      # Liste des articles
│   └── article.html                    # Template article individuel
│
├── portfolio/
│   └── index.html                      # Galerie portfolio
│
├── admin/
│   ├── index.html                      # Dashboard admin (auth requise)
│   ├── articles/
│   │   ├── index.html                  # Liste articles admin
│   │   ├── nouveau.html                # Créer article
│   │   └── modifier.html              # Modifier article
│   ├── portfolio/
│   │   ├── index.html                  # Gestion portfolio
│   │   └── nouveau.html               # Nouveau projet
│   ├── medias/
│   │   └── index.html                  # Gestionnaire médias
│   ├── seo/
│   │   └── index.html                  # Éditeur SEO
│   ├── ia/
│   │   └── index.html                  # Studio IA
│   └── parametres/
│       └── index.html                  # Paramètres globaux
│
├── styles/
│   ├── tokens.css                      # Variables CSS (design tokens)
│   ├── reset.css                       # Reset normalisé
│   ├── typographie.css                 # Système typographique
│   ├── grille.css                      # Système de grille éditorial
│   ├── composants.css                  # Composants UI réutilisables
│   ├── animations.css                  # Keyframes et transitions
│   ├── halftone.css                    # Effets halftone et textures
│   ├── admin.css                       # Styles interface admin
│   ├── blog.css                        # Styles pages blog
│   ├── portfolio.css                   # Styles galerie portfolio
│   └── print.css                       # Styles impression
│
├── scripts/
│   │
│   ├── core/
│   │   ├── app.js                      # Point d'entrée, init globale
│   │   ├── router.js                   # SPA Router (history API)
│   │   ├── evenements.js               # Bus d'événements global
│   │   ├── config.js                   # Configuration centralisée
│   │   └── utils.js                    # Utilitaires partagés
│   │
│   ├── storage/
│   │   ├── storage-manager.js          # Façade principale
│   │   ├── supabase.adapter.js         # Adaptateur Supabase
│   │   ├── local-json.adapter.js       # Adaptateur JSON local
│   │   ├── cache.adapter.js            # Cache mémoire + localStorage
│   │   └── interfaces.js              # Contrats d'interface JSDoc
│   │
│   ├── auth/
│   │   ├── auth.js                     # Gestionnaire authentification
│   │   ├── garde.js                    # Protection routes admin
│   │   └── session.js                  # Gestion session
│   │
│   ├── blog/
│   │   ├── moteur-blog.js             # Logique blog principale
│   │   ├── rendu-article.js           # Rendu article complet
│   │   ├── liste-articles.js          # Rendu liste + pagination
│   │   ├── categories.js              # Gestion catégories
│   │   └── recherche.js               # Recherche full-text
│   │
│   ├── portfolio/
│   │   ├── galerie.js                  # Rendu galerie
│   │   ├── filtres.js                  # Filtres par catégorie
│   │   └── lightbox.js                 # Visionneuse images
│   │
│   ├── admin/
│   │   ├── dashboard.js               # Tableau de bord
│   │   ├── editeur.js                  # Éditeur de contenu riche
│   │   ├── gestionnaire-medias.js     # Upload et gestion médias
│   │   ├── seo-editeur.js             # Éditeur champs SEO
│   │   └── stats.js                   # Statistiques basiques
│   │
│   ├── ia/
│   │   ├── ia-manager.js              # Orchestrateur IA
│   │   ├── gemini.adapter.js          # Adaptateur Gemini
│   │   ├── openai.adapter.js          # Adaptateur OpenAI
│   │   ├── claude.adapter.js          # Adaptateur Claude (optionnel)
│   │   └── prompts.js                 # Bibliothèque de prompts FR
│   │
│   ├── seo/
│   │   ├── seo-manager.js             # Gestionnaire SEO global
│   │   ├── meta-injector.js           # Injection balises meta
│   │   ├── json-ld.js                 # Générateur JSON-LD
│   │   ├── og-generator.js            # Open Graph
│   │   └── sitemap-generator.js       # Générateur sitemap
│   │
│   ├── images/
│   │   ├── compression.js             # Compression avant upload
│   │   ├── webp-converter.js          # Conversion WebP
│   │   ├── redimensionneur.js         # Redimensionnement intelligent
│   │   └── lazy-loader.js             # Chargement différé images
│   │
│   └── ui/
│       ├── composants.js              # Composants UI (modals, toasts)
│       ├── theme.js                    # Gestion thème auto
│       ├── accessibilite.js           # Helpers accessibilité
│       └── animations.js              # Contrôleur animations
│
├── data/                               # Mode JSON local (fallback)
│   ├── articles.json
│   ├── projets.json
│   ├── categories.json
│   ├── tags.json
│   ├── auteur.json
│   ├── parametres.json
│   └── medias.json
│
├── assets/
│   ├── fonts/                          # Polices auto-hébergées
│   ├── images/
│   │   ├── textures/                   # Textures papier, halftone
│   │   ├── placeholders/               # Images placeholder
│   │   └── ui/                         # Icônes SVG inline
│   └── icons/
│       └── sprite.svg                  # Sprite SVG global
│
└── docs/
    ├── ARCHITECTURE.md                 # Ce document
    ├── DEPLOIEMENT.md                  # Guide déploiement
    ├── CONTRIBUTION.md                 # Guide contribution
    └── API_SUPABASE.md                 # Référence API
```

---

# 3. SYSTÈME DE DESIGN

## 3.1 Design Tokens (tokens.css)

```css
/* ============================================
   TOKENS DE DESIGN — SYSTÈME ÉDITORIAL VINTAGE
   Palette : Noir & Jaune Vintage
   ============================================ */

:root {
  /* — COULEURS PRIMAIRES — */
  --couleur-encre:          #0A0A0A;      /* Noir encre profonde */
  --couleur-papier:         #F5F0E8;      /* Papier jauni vintage */
  --couleur-accent:         #C8A84B;      /* Jaune or vintage */
  --couleur-accent-chaud:   #D4891A;      /* Ambre typographique */
  --couleur-rouge-edition:  #8B1A1A;      /* Rouge éditorial discret */

  /* — COULEURS NEUTRES — */
  --gris-1:  #1A1A1A;
  --gris-2:  #2D2D2D;
  --gris-3:  #4A4A4A;
  --gris-4:  #6B6B6B;
  --gris-5:  #9A9A9A;
  --gris-6:  #C4BDB2;
  --gris-7:  #DDD8D0;
  --gris-8:  #EDEAE4;

  /* — COULEURS FONCTIONNELLES — */
  --couleur-succes:    #2D5A27;
  --couleur-erreur:    #7A1A1A;
  --couleur-avertissement: #7A5C00;
  --couleur-info:      #1A3A5C;

  /* — TYPOGRAPHIE — */
  --police-titre:      'Playfair Display', 'Times New Roman', serif;
  --police-corps:      'Libre Baskerville', Georgia, serif;
  --police-mono:       'Courier Prime', 'Courier New', monospace;
  --police-sans:       'Archivo', 'Helvetica Neue', sans-serif;
  --police-condensee:  'Barlow Condensed', 'Arial Narrow', sans-serif;

  /* — ÉCHELLE TYPOGRAPHIQUE (Modular Scale 1.333) — */
  --taille-xs:   0.563rem;   /*  9px */
  --taille-sm:   0.750rem;   /* 12px */
  --taille-base: 1.000rem;   /* 16px */
  --taille-md:   1.333rem;   /* 21px */
  --taille-lg:   1.777rem;   /* 28px */
  --taille-xl:   2.369rem;   /* 38px */
  --taille-2xl:  3.157rem;   /* 51px */
  --taille-3xl:  4.209rem;   /* 67px */
  --taille-4xl:  5.610rem;   /* 90px */
  --taille-display: 7.478rem; /* 120px */

  /* — ESPACEMENT — */
  --espace-1:   0.25rem;
  --espace-2:   0.5rem;
  --espace-3:   0.75rem;
  --espace-4:   1rem;
  --espace-5:   1.5rem;
  --espace-6:   2rem;
  --espace-7:   3rem;
  --espace-8:   4rem;
  --espace-9:   6rem;
  --espace-10:  8rem;
  --espace-11:  12rem;

  /* — GRILLE — */
  --colonnes:         12;
  --gouttiere:        1.5rem;
  --largeur-max:      1440px;
  --largeur-texte:    72ch;
  --largeur-etroite:  48ch;

  /* — BORDURES — */
  --bord-fin:     1px solid var(--couleur-encre);
  --bord-moyen:   2px solid var(--couleur-encre);
  --bord-epais:   4px solid var(--couleur-encre);
  --bord-accent:  3px solid var(--couleur-accent);
  --rayon-0:      0;         /* Tout carré — style éditorial */
  --rayon-sm:     2px;       /* Arrondi minimal uniquement si nécessaire */

  /* — OMBRES — */
  --ombre-encre:     4px 4px 0px var(--couleur-encre);
  --ombre-accent:    4px 4px 0px var(--couleur-accent);
  --ombre-douce:     2px 2px 8px rgba(10,10,10,0.15);
  --ombre-profonde:  6px 6px 20px rgba(10,10,10,0.25);
  --ombre-dure:      8px 8px 0px var(--gris-2);

  /* — TRANSITIONS — */
  --duree-rapide:  150ms;
  --duree-normale: 300ms;
  --duree-lente:   500ms;
  --courbe-edito:  cubic-bezier(0.25, 0.1, 0.25, 1);
  --courbe-ressort: cubic-bezier(0.34, 1.56, 0.64, 1);

  /* — Z-INDEX — */
  --z-dessous:    -1;
  --z-base:        0;
  --z-elevation:  10;
  --z-flottant:   50;
  --z-modal:     100;
  --z-toast:     200;
  --z-max:       999;

  /* — EFFETS IMPRIMERIE — */
  --grain-texture: url('/assets/images/textures/grain.png');
  --papier-texture: url('/assets/images/textures/papier-jauni.png');
  --halftone-point: radial-gradient(circle, var(--couleur-encre) 1px, transparent 1px);
  --halftone-taille: 4px 4px;
}

/* — THÈME SOMBRE (automatique via prefers-color-scheme) — */
@media (prefers-color-scheme: dark) {
  :root {
    --couleur-encre:        #F0EBE0;
    --couleur-papier:       #0F0E0C;
    --couleur-accent:       #C8A84B;
    --couleur-accent-chaud: #E0A020;
    --gris-1:  #EDEAE4;
    --gris-2:  #C4BDB2;
    --gris-3:  #9A9A9A;
    --gris-4:  #6B6B6B;
    --gris-5:  #4A4A4A;
    --gris-6:  #2D2D2D;
    --gris-7:  #1E1D1A;
    --gris-8:  #151411;
    --ombre-encre:  4px 4px 0px var(--couleur-accent);
    --ombre-dure:   8px 8px 0px var(--gris-6);
  }
}
```

## 3.2 Hiérarchie des Composants de Design

```
Tokens (variables CSS)
    │
    ▼
Primitives (reset, typographie, grille)
    │
    ▼
Composants de base (boutons, champs, badges)
    │
    ▼
Composants composites (cartes, modals, formulaires)
    │
    ▼
Layouts (sections, conteneurs, pages)
    │
    ▼
Pages (blog, portfolio, admin)
```

---

# 4. DIRECTIVES UI

## 4.1 Philosophie Visuelle

Le système visuel est fondé sur l'**imprimerie analogique des années 1920–1960** :
- Composition de journaux suisses
- Déconstruction brutaliste de la grille
- Effets halftone sur portraits et illustrations
- Papier carnet déchiré sur éléments callout
- Imperfections d'encrage volontaires
- Typographie expressive et contrastée

## 4.2 Règles Typographiques

| Rôle | Police | Graisse | Style |
|---|---|---|---|
| Titres H1–H2 | Playfair Display | 700–900 | Serif majuscules |
| Titres H3–H4 | Archivo | 700 | Sans condensé |
| Corps de texte | Libre Baskerville | 400 | Serif lisible |
| Citations | Playfair Display | 400 | Italic |
| Labels UI | Barlow Condensed | 600 | Uppercase tracking |
| Code | Courier Prime | 400 | Monospace |
| Numéros | Playfair Display | 400 | Tabular nums |

**Règle cardinal** : Aucune interpolation de corps entre 14px et 16px. Le corps de texte vit à exactement 1rem (16px). Les titres vivent dans l'extrême haute du spectre.

## 4.3 Effets Visuels Clés

### Effet Halftone
```css
.halftone-overlay {
  position: relative;
}
.halftone-overlay::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: var(--halftone-point);
  background-size: var(--halftone-taille);
  opacity: 0.08;
  pointer-events: none;
  mix-blend-mode: multiply;
}
```

### Effet Papier Déchiré
```css
.papier-dechire {
  position: relative;
  background: var(--couleur-papier);
  padding: var(--espace-6);
}
.papier-dechire::before {
  content: '';
  position: absolute;
  top: -12px;
  left: 0;
  right: 0;
  height: 14px;
  background: url('/assets/images/textures/bord-dechire.svg') repeat-x;
}
```

### Tampon Éditorial
```css
.tampon {
  display: inline-block;
  border: var(--bord-epais);
  padding: var(--espace-1) var(--espace-3);
  font-family: var(--police-condensee);
  font-size: var(--taille-sm);
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: var(--couleur-rouge-edition);
  border-color: var(--couleur-rouge-edition);
  transform: rotate(-2deg);
  opacity: 0.85;
}
```

## 4.4 Grille Éditoriale

La grille est asymétrique par nature. Les 12 colonnes se répartissent selon les zones éditoriales suivantes :

```
[ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][ 10][ 11][ 12]
 ───────────────────────────────────────────────────────────
 [     Titre majeur : col 1–10                    ][ méta  ]
 ───────────────────────────────────────────────────────────
 [  Corps principal : col 1–8   ][ Sidebar : 9–12 ]
 ───────────────────────────────────────────────────────────
 [ Image pleine largeur 1–12                                ]
 ───────────────────────────────────────────────────────────
 [ Pull-quote : col 3–10                          ]
 ───────────────────────────────────────────────────────────
```

## 4.5 Langage des Interactions

- **Hover** : déplacement de l'ombre (translate 2px, 2px), pas d'effets de couleur agressifs
- **Focus** : outline 3px accent, offset 2px — jamais supprimé
- **Active** : compression subtile (scale 0.98)
- **Disabled** : opacité 0.4, cursor not-allowed
- **Loading** : animation scanline horizontale (style impression en cours)
- **Erreur** : bordure rouge éditorial + icône SVG, jamais de rouge Flash

---

# 5. ARCHITECTURE SUPABASE

## 5.1 Configuration du Projet

```javascript
// scripts/core/config.js
export const CONFIG = {
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL || window.__SUPABASE_URL__,
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || window.__SUPABASE_ANON_KEY__,
    storageUrl: '', // dérivé de url
    buckets: {
      images:    'images-publiques',
      documents: 'documents',
      avatars:   'avatars',
      exports:   'exports-prives'
    }
  },
  mode: 'supabase', // 'supabase' | 'local'
  cache: {
    ttl: 5 * 60 * 1000, // 5 minutes
    maxEntrees: 200
  },
  ia: {
    geminiApiKey: '',
    openaiApiKey: '',
    claudeApiKey: '',
    fournisseurDefaut: 'gemini'
  },
  site: {
    nomSite: 'Portfolio Éditorial',
    urlBase: 'https://monsite.fr',
    locale: 'fr_FR',
    auteur: ''
  }
};
```

## 5.2 Row Level Security (RLS) — Politique de Sécurité

| Table | SELECT public | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| articles | publié=true | auth admin | auth admin | auth admin |
| projets_portfolio | publié=true | auth admin | auth admin | auth admin |
| categories | tous | auth admin | auth admin | auth admin |
| tags | tous | auth admin | auth admin | auth admin |
| medias | tous | auth admin | auth admin | auth admin |
| parametres_site | tous | auth admin | auth admin | auth admin |
| seo_pages | tous | auth admin | auth admin | auth admin |
| profil_auteur | tous | auth admin | auth admin | auth admin |

---

# 6. SCHÉMA DE BASE DE DONNÉES

## 6.1 Tables Principales

### Table : `articles`

```sql
CREATE TABLE articles (
  id                  UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug                TEXT UNIQUE NOT NULL,
  titre               TEXT NOT NULL,
  sous_titre          TEXT,
  contenu_html        TEXT NOT NULL,
  contenu_markdown    TEXT,
  extrait             TEXT,                    -- 160 chars max pour SEO
  image_couverture    TEXT,                    -- URL WebP Supabase Storage
  image_couverture_alt TEXT,                   -- Alt text obligatoire
  image_og            TEXT,                    -- Image Open Graph 1200x630
  categorie_id        UUID REFERENCES categories(id),
  auteur_id           UUID REFERENCES profil_auteur(id),
  statut              TEXT DEFAULT 'brouillon' CHECK (statut IN ('brouillon','publie','archive')),
  publie              BOOLEAN DEFAULT FALSE,
  epingle             BOOLEAN DEFAULT FALSE,
  date_creation       TIMESTAMPTZ DEFAULT NOW(),
  date_modification   TIMESTAMPTZ DEFAULT NOW(),
  date_publication    TIMESTAMPTZ,
  temps_lecture       INTEGER,                 -- Minutes estimées
  vues                INTEGER DEFAULT 0,
  -- SEO
  seo_titre           TEXT,
  seo_description     TEXT,                    -- 150–160 chars
  seo_mots_cles       TEXT[],
  seo_canonique       TEXT,
  seo_noindex         BOOLEAN DEFAULT FALSE,
  -- JSON-LD
  schema_type         TEXT DEFAULT 'BlogPosting',
  schema_extra        JSONB,
  -- Métadonnées IA
  ia_utilise          BOOLEAN DEFAULT FALSE,
  ia_fournisseur      TEXT,
  ia_resume           TEXT,
  -- Interne
  notes_internes      TEXT,
  CONSTRAINT slug_format CHECK (slug ~ '^[a-z0-9-]+$')
);

-- Index performance
CREATE INDEX idx_articles_slug ON articles(slug);
CREATE INDEX idx_articles_publie ON articles(publie, date_publication DESC);
CREATE INDEX idx_articles_categorie ON articles(categorie_id);
CREATE INDEX idx_articles_statut ON articles(statut);

-- Full-text search français
CREATE INDEX idx_articles_fts ON articles
  USING gin(to_tsvector('french', titre || ' ' || COALESCE(extrait,'') || ' ' || COALESCE(contenu_html,'')));

-- Trigger mise à jour automatique
CREATE OR REPLACE FUNCTION maj_date_modification()
RETURNS TRIGGER AS $$
BEGIN
  NEW.date_modification = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trig_articles_maj
  BEFORE UPDATE ON articles
  FOR EACH ROW EXECUTE FUNCTION maj_date_modification();
```

### Table : `projets_portfolio`

```sql
CREATE TABLE projets_portfolio (
  id                  UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug                TEXT UNIQUE NOT NULL,
  titre               TEXT NOT NULL,
  sous_titre          TEXT,
  description         TEXT,
  description_courte  TEXT,                    -- Pour cartes galerie
  contenu_html        TEXT,
  client              TEXT,
  annee               INTEGER,
  categorie_id        UUID REFERENCES categories(id),
  images              JSONB DEFAULT '[]',      -- [{url, alt, legende, ordre}]
  image_principale    TEXT,
  image_principale_alt TEXT,
  technologies        TEXT[],
  liens               JSONB DEFAULT '{}',      -- {demo, github, behance, ...}
  couleur_projet      TEXT,                    -- Couleur accent projet
  statut              TEXT DEFAULT 'brouillon' CHECK (statut IN ('brouillon','publie','archive')),
  publie              BOOLEAN DEFAULT FALSE,
  epingle             BOOLEAN DEFAULT FALSE,
  ordre_affichage     INTEGER DEFAULT 0,
  date_creation       TIMESTAMPTZ DEFAULT NOW(),
  date_modification   TIMESTAMPTZ DEFAULT NOW(),
  -- SEO
  seo_titre           TEXT,
  seo_description     TEXT,
  seo_mots_cles       TEXT[],
  CONSTRAINT slug_format CHECK (slug ~ '^[a-z0-9-]+$')
);
```

### Table : `categories`

```sql
CREATE TABLE categories (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug          TEXT UNIQUE NOT NULL,
  nom           TEXT NOT NULL,
  description   TEXT,
  couleur       TEXT,
  icone_svg     TEXT,
  type          TEXT DEFAULT 'blog' CHECK (type IN ('blog','portfolio','mixte')),
  ordre         INTEGER DEFAULT 0,
  date_creation TIMESTAMPTZ DEFAULT NOW()
);
```

### Table : `tags`

```sql
CREATE TABLE tags (
  id    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug  TEXT UNIQUE NOT NULL,
  nom   TEXT NOT NULL,
  type  TEXT DEFAULT 'blog' CHECK (type IN ('blog','portfolio','mixte'))
);

CREATE TABLE articles_tags (
  article_id UUID REFERENCES articles(id) ON DELETE CASCADE,
  tag_id     UUID REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, tag_id)
);

CREATE TABLE projets_tags (
  projet_id UUID REFERENCES projets_portfolio(id) ON DELETE CASCADE,
  tag_id    UUID REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (projet_id, tag_id)
);
```

### Table : `profil_auteur`

```sql
CREATE TABLE profil_auteur (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nom           TEXT NOT NULL,
  nom_affichage TEXT,
  bio           TEXT,
  bio_courte    TEXT,
  avatar        TEXT,
  avatar_alt    TEXT,
  email         TEXT,
  site_web      TEXT,
  reseaux       JSONB DEFAULT '{}',   -- {twitter, linkedin, github, ...}
  competences   TEXT[],
  disponible    BOOLEAN DEFAULT TRUE,
  date_modification TIMESTAMPTZ DEFAULT NOW()
);
```

### Table : `medias`

```sql
CREATE TABLE medias (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nom_fichier     TEXT NOT NULL,
  nom_original    TEXT,
  url             TEXT NOT NULL,
  url_miniature   TEXT,
  type_mime       TEXT,
  taille_octets   INTEGER,
  largeur         INTEGER,
  hauteur         INTEGER,
  alt_text        TEXT,
  legende         TEXT,
  dossier         TEXT DEFAULT '/',
  bucket          TEXT DEFAULT 'images-publiques',
  hash_fichier    TEXT,                          -- SHA256 pour déduplication
  utilise_dans    JSONB DEFAULT '[]',            -- Références
  date_upload     TIMESTAMPTZ DEFAULT NOW(),
  uploader_id     UUID
);

CREATE INDEX idx_medias_dossier ON medias(dossier);
CREATE INDEX idx_medias_type ON medias(type_mime);
```

### Table : `parametres_site`

```sql
CREATE TABLE parametres_site (
  cle             TEXT PRIMARY KEY,
  valeur          TEXT,
  valeur_json     JSONB,
  type            TEXT DEFAULT 'texte' CHECK (type IN ('texte','json','booleen','nombre')),
  description     TEXT,
  groupe          TEXT DEFAULT 'general',
  date_modification TIMESTAMPTZ DEFAULT NOW()
);

-- Entrées par défaut
INSERT INTO parametres_site (cle, valeur, type, groupe, description) VALUES
  ('nom_site',            'Portfolio Éditorial',   'texte',  'general',    'Nom affiché du site'),
  ('slogan_site',         '',                       'texte',  'general',    'Tagline'),
  ('articles_par_page',   '9',                      'nombre', 'blog',       'Pagination blog'),
  ('projets_par_page',    '12',                     'nombre', 'portfolio',  'Pagination portfolio'),
  ('google_analytics',    '',                       'texte',  'analytics',  'ID Google Analytics'),
  ('couleur_accent',      '#C8A84B',                'texte',  'design',     'Couleur accent principal');
```

### Table : `seo_pages`

```sql
CREATE TABLE seo_pages (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chemin_url      TEXT UNIQUE NOT NULL,   -- ex: /blog/, /portfolio/
  titre_meta      TEXT,
  description_meta TEXT,
  og_titre        TEXT,
  og_description  TEXT,
  og_image        TEXT,
  schema_json     JSONB,
  noindex         BOOLEAN DEFAULT FALSE,
  date_modification TIMESTAMPTZ DEFAULT NOW()
);
```

---

# 7. COUCHE D'ABSTRACTION STOCKAGE

## 7.1 Interface Contractuelle (interfaces.js)

```javascript
/**
 * @fileoverview Contrats d'interface pour la couche stockage
 * Tout adaptateur DOIT implémenter ces méthodes.
 */

/**
 * @typedef {Object} ResultatPagine
 * @property {Array} donnees - Entrées de la page
 * @property {number} total - Nombre total d'entrées
 * @property {number} page - Page courante
 * @property {number} parPage - Entrées par page
 * @property {boolean} aPageSuivante
 * @property {boolean} aPagePrecedente
 */

/**
 * @typedef {Object} OptionsRequete
 * @property {number} [page=1]
 * @property {number} [parPage=10]
 * @property {string} [ordrePar='date_creation']
 * @property {string} [sens='desc'] - 'asc' | 'desc'
 * @property {Object} [filtres]
 * @property {string} [recherche]
 */

/**
 * @interface IAdaptateurStockage
 * Interface que tout adaptateur doit implémenter.
 */

/**
 * Méthodes requises par tout adaptateur :
 *
 * async initialiser(): Promise<void>
 * async obtenirArticles(options: OptionsRequete): Promise<ResultatPagine>
 * async obtenirArticle(slug: string): Promise<Object|null>
 * async creerArticle(donnees: Object): Promise<Object>
 * async mettreAJourArticle(id: string, donnees: Object): Promise<Object>
 * async supprimerArticle(id: string): Promise<void>
 *
 * async obtenirProjets(options: OptionsRequete): Promise<ResultatPagine>
 * async obtenirProjet(slug: string): Promise<Object|null>
 * async creerProjet(donnees: Object): Promise<Object>
 * async mettreAJourProjet(id: string, donnees: Object): Promise<Object>
 * async supprimerProjet(id: string): Promise<void>
 *
 * async obtenirCategories(): Promise<Array>
 * async obtenirTags(): Promise<Array>
 * async obtenirParametres(): Promise<Object>
 * async mettreAJourParametre(cle: string, valeur: any): Promise<void>
 *
 * async obtenirMedias(options: OptionsRequete): Promise<ResultatPagine>
 * async uploadMedia(fichier: File, options: Object): Promise<Object>
 * async supprimerMedia(id: string): Promise<void>
 */
```

## 7.2 StorageManager (storage-manager.js)

```javascript
/**
 * @fileoverview Façade centrale de stockage
 * Orchestre les adaptateurs et le cache.
 */
import { SupabaseAdapter } from './supabase.adapter.js';
import { LocalJsonAdapter } from './local-json.adapter.js';
import { CacheAdapter } from './cache.adapter.js';
import { CONFIG } from '../core/config.js';

class StorageManager {
  #adaptateur = null;
  #cache = null;
  #mode = 'supabase';

  async initialiser() {
    this.#cache = new CacheAdapter();
    this.#mode = CONFIG.mode;

    if (this.#mode === 'supabase') {
      this.#adaptateur = new SupabaseAdapter(CONFIG.supabase);
    } else {
      this.#adaptateur = new LocalJsonAdapter('/data/');
    }

    await this.#adaptateur.initialiser();
    console.info(`[StorageManager] Mode : ${this.#mode}`);
  }

  /**
   * Requête avec cache automatique
   * @param {string} cle - Clé de cache unique
   * @param {Function} fn - Fonction async source de données
   * @param {number} [ttl] - TTL en ms (défaut : CONFIG.cache.ttl)
   */
  async #requeteCachee(cle, fn, ttl) {
    const cache = this.#cache.obtenir(cle);
    if (cache) return cache;
    const resultat = await fn();
    this.#cache.definir(cle, resultat, ttl);
    return resultat;
  }

  // — ARTICLES —
  async obtenirArticles(options = {}) {
    const cle = `articles:${JSON.stringify(options)}`;
    return this.#requeteCachee(cle, () => this.#adaptateur.obtenirArticles(options));
  }

  async obtenirArticle(slug) {
    const cle = `article:${slug}`;
    return this.#requeteCachee(cle, () => this.#adaptateur.obtenirArticle(slug));
  }

  async creerArticle(donnees) {
    const resultat = await this.#adaptateur.creerArticle(donnees);
    this.#cache.invaliderPrefixe('articles:');
    return resultat;
  }

  async mettreAJourArticle(id, donnees) {
    const resultat = await this.#adaptateur.mettreAJourArticle(id, donnees);
    this.#cache.invaliderPrefixe('articles:');
    this.#cache.invalider(`article:${donnees.slug}`);
    return resultat;
  }

  async supprimerArticle(id) {
    await this.#adaptateur.supprimerArticle(id);
    this.#cache.invaliderPrefixe('articles:');
  }

  // — PROJETS (pattern identique) —
  // ...

  // — UTILITAIRES —
  basculerMode(mode) {
    // Permet de basculer à chaud pour tests/dev
    this.#mode = mode;
  }

  obtenirMode() {
    return this.#mode;
  }
}

export const stockage = new StorageManager();
```

## 7.3 SupabaseAdapter (supabase.adapter.js)

```javascript
/**
 * @fileoverview Adaptateur Supabase
 */
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

export class SupabaseAdapter {
  #client = null;
  #config = null;

  constructor(config) {
    this.#config = config;
  }

  async initialiser() {
    this.#client = createClient(this.#config.url, this.#config.anonKey);
  }

  async obtenirArticles({ page = 1, parPage = 9, filtres = {}, ordrePar = 'date_publication', sens = 'desc' } = {}) {
    const debut = (page - 1) * parPage;
    const fin = debut + parPage - 1;

    let requete = this.#client
      .from('articles')
      .select('*, categories(nom, slug)', { count: 'exact' })
      .eq('publie', true)
      .order(ordrePar, { ascending: sens === 'asc' })
      .range(debut, fin);

    if (filtres.categorie) requete = requete.eq('categorie_id', filtres.categorie);
    if (filtres.recherche) {
      requete = requete.textSearch('titre', filtres.recherche, { config: 'french' });
    }

    const { data, error, count } = await requete;
    if (error) throw new Error(`[Supabase] Erreur articles : ${error.message}`);

    return {
      donnees: data,
      total: count,
      page,
      parPage,
      aPageSuivante: fin < count - 1,
      aPagePrecedente: page > 1
    };
  }

  async obtenirArticle(slug) {
    const { data, error } = await this.#client
      .from('articles')
      .select('*, categories(nom, slug), profil_auteur(nom, avatar, bio_courte)')
      .eq('slug', slug)
      .eq('publie', true)
      .single();

    if (error) return null;
    return data;
  }

  // Méthodes d'écriture (authentification requise) ...
}
```

## 7.4 LocalJsonAdapter (local-json.adapter.js)

```javascript
/**
 * @fileoverview Adaptateur JSON local (mode fallback/développement)
 */
export class LocalJsonAdapter {
  #basePath = '';
  #donnees = {};

  constructor(basePath = '/data/') {
    this.#basePath = basePath;
  }

  async initialiser() {
    const fichiers = ['articles', 'projets', 'categories', 'tags', 'parametres', 'auteur', 'medias'];
    await Promise.all(
      fichiers.map(async (f) => {
        try {
          const res = await fetch(`${this.#basePath}${f}.json`);
          this.#donnees[f] = await res.json();
        } catch {
          this.#donnees[f] = f === 'parametres' ? {} : [];
        }
      })
    );
  }

  async obtenirArticles({ page = 1, parPage = 9, filtres = {} } = {}) {
    let articles = this.#donnees.articles.filter(a => a.publie);

    if (filtres.categorie) articles = articles.filter(a => a.categorie_id === filtres.categorie);
    if (filtres.recherche) {
      const terme = filtres.recherche.toLowerCase();
      articles = articles.filter(a =>
        a.titre.toLowerCase().includes(terme) ||
        (a.extrait || '').toLowerCase().includes(terme)
      );
    }

    articles.sort((a, b) => new Date(b.date_publication) - new Date(a.date_publication));
    const total = articles.length;
    const debut = (page - 1) * parPage;
    const donnees = articles.slice(debut, debut + parPage);

    return { donnees, total, page, parPage, aPageSuivante: debut + parPage < total, aPagePrecedente: page > 1 };
  }

  async obtenirArticle(slug) {
    return this.#donnees.articles.find(a => a.slug === slug && a.publie) || null;
  }

  // En mode local, les écriture ne sont pas persistées (dev uniquement)
  async creerArticle(donnees) { console.warn('[LocalJson] Écriture simulée'); return { id: crypto.randomUUID(), ...donnees }; }
  async mettreAJourArticle(id, donnees) { return { id, ...donnees }; }
  async supprimerArticle() { console.warn('[LocalJson] Suppression simulée'); }
}
```

---

# 8. STRATÉGIE SEO

## 8.1 Architecture SEO Globale

```
Lighthouse SEO 100 — Cibles :
  ✓ Balises titre uniques et optimisées (50–60 chars)
  ✓ Meta descriptions optimisées (150–160 chars)
  ✓ HTML sémantique strict
  ✓ Données structurées JSON-LD
  ✓ Open Graph + Twitter Cards
  ✓ Sitemap XML dynamique
  ✓ robots.txt configuré
  ✓ URLs canoniques
  ✓ Attributs alt systématiques
  ✓ Performance Core Web Vitals
  ✓ Hreflang si multilingue
  ✓ Pagination rel=prev/next
  ✓ Breadcrumbs structurés
```

## 8.2 Générateur JSON-LD (json-ld.js)

```javascript
/**
 * Génère les données structurées JSON-LD par type de page
 */
export const jsonLd = {
  /**
   * Page d'accueil / Personne / Organisation
   */
  personne(auteur, siteConfig) {
    return {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: auteur.nom,
      url: siteConfig.urlBase,
      description: auteur.bio_courte,
      image: auteur.avatar,
      sameAs: Object.values(auteur.reseaux || {}).filter(Boolean),
      jobTitle: auteur.titre_metier
    };
  },

  /**
   * Article de blog — BlogPosting
   */
  article(article, siteConfig) {
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${siteConfig.urlBase}/blog/${article.slug}/`
      },
      headline: article.titre,
      description: article.seo_description || article.extrait,
      image: article.image_og || article.image_couverture,
      author: {
        '@type': 'Person',
        name: article.auteur?.nom || siteConfig.auteur
      },
      publisher: {
        '@type': 'Organization',
        name: siteConfig.nomSite,
        logo: { '@type': 'ImageObject', url: `${siteConfig.urlBase}/assets/images/logo.webp` }
      },
      datePublished: article.date_publication,
      dateModified: article.date_modification,
      inLanguage: 'fr-FR',
      wordCount: article.contenu_html?.replace(/<[^>]*>/g,'').split(/\s+/).length
    };
  },

  /**
   * Breadcrumb
   */
  filAriane(elements) {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: elements.map((el, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: el.nom,
        item: el.url
      }))
    };
  },

  /**
   * Projet portfolio — CreativeWork
   */
  projet(projet, siteConfig) {
    return {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: projet.titre,
      description: projet.description_courte,
      url: `${siteConfig.urlBase}/portfolio/${projet.slug}/`,
      image: projet.image_principale,
      author: { '@type': 'Person', name: siteConfig.auteur },
      dateCreated: projet.annee ? `${projet.annee}` : undefined,
      keywords: projet.technologies?.join(', ')
    };
  },

  /**
   * Injecter le JSON-LD dans le <head>
   */
  injecter(schemaObj) {
    const existant = document.querySelector('script[type="application/ld+json"]');
    if (existant) existant.remove();

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schemaObj, null, 0);
    document.head.appendChild(script);
  }
};
```

## 8.3 MetaInjector (meta-injector.js)

```javascript
/**
 * Injection dynamique des balises meta, OG, Twitter
 */
export const metaInjector = {
  definir(config) {
    const {
      titre, description, urlCanonique, imageOg,
      auteur, datePublication, noindex = false
    } = config;

    this.#definirBalise('title', titre);
    this.#definirMeta('description', description);
    this.#definirMeta('author', auteur);
    if (noindex) this.#definirMeta('robots', 'noindex,nofollow');

    // Open Graph
    this.#definirOg('og:title', titre);
    this.#definirOg('og:description', description);
    this.#definirOg('og:url', urlCanonique);
    this.#definirOg('og:image', imageOg);
    this.#definirOg('og:locale', 'fr_FR');
    this.#definirOg('og:type', datePublication ? 'article' : 'website');
    if (datePublication) this.#definirOg('article:published_time', datePublication);

    // Twitter Card
    this.#definirTwitter('twitter:card', 'summary_large_image');
    this.#definirTwitter('twitter:title', titre);
    this.#definirTwitter('twitter:description', description);
    this.#definirTwitter('twitter:image', imageOg);

    // Canonique
    this.#definirCanonique(urlCanonique);
  },

  #definirBalise(tag, contenu) {
    document.title = contenu;
  },

  #definirMeta(name, contenu) {
    if (!contenu) return;
    let el = document.querySelector(`meta[name="${name}"]`);
    if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el); }
    el.content = contenu;
  },

  #definirOg(property, contenu) {
    if (!contenu) return;
    let el = document.querySelector(`meta[property="${property}"]`);
    if (!el) { el = document.createElement('meta'); el.setAttribute('property', property); document.head.appendChild(el); }
    el.content = contenu;
  },

  #definirTwitter(name, contenu) {
    if (!contenu) return;
    let el = document.querySelector(`meta[name="${name}"]`);
    if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el); }
    el.content = contenu;
  },

  #definirCanonique(url) {
    if (!url) return;
    let el = document.querySelector('link[rel="canonical"]');
    if (!el) { el = document.createElement('link'); el.rel = 'canonical'; document.head.appendChild(el); }
    el.href = url;
  }
};
```

## 8.4 Structure robots.txt

```
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /data/
Disallow: /scripts/

Sitemap: https://monsite.fr/sitemap.xml
```

## 8.5 Structure sitemap.xml (Template)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://monsite.fr/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://monsite.fr/blog/</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <!-- Articles générés dynamiquement -->
</urlset>
```

---

# 9. STRATÉGIE ACCESSIBILITÉ

## 9.1 Cibles WCAG 2.2 Niveau AA

| Critère | Implémentation |
|---|---|
| Contraste texte | Ratio minimum 4.5:1 (corps), 3:1 (grands titres) |
| Focus visible | Outline 3px accent, jamais supprimé |
| Navigation clavier | Tab order logique, skip links |
| Landmarks ARIA | header, nav, main, aside, footer |
| Textes alternatifs | Alt systématique sur toutes images |
| Formulaires | Labels explicites, messages d'erreur ARIA |
| Animations | prefers-reduced-motion respecté |
| Langue | lang="fr" sur html, lang sur citations étrangères |
| Titres | Hiérarchie H1–H6 stricte, un seul H1 par page |
| Liens | Textes descriptifs, jamais "cliquer ici" |

## 9.2 Patterns d'Accessibilité

```html
<!-- Skip to content -->
<a href="#contenu-principal" class="saut-contenu">
  Aller au contenu principal
</a>

<!-- Navigation avec landmarks -->
<nav aria-label="Navigation principale" role="navigation">
  <ul role="list">
    <li><a href="/blog/" aria-current="page">Blog</a></li>
  </ul>
</nav>

<!-- Article avec métadonnées accessibles -->
<article aria-labelledby="titre-article-001">
  <h1 id="titre-article-001">Titre de l'Article</h1>
  <time datetime="2024-01-15T10:00:00Z" aria-label="Publié le 15 janvier 2024">
    15 janvier 2024
  </time>
  <!-- Temps de lecture -->
  <p aria-label="Temps de lecture estimé : 5 minutes">
    <span aria-hidden="true">5 min</span>
  </p>
</article>

<!-- Bouton de chargement -->
<button type="button" aria-busy="true" aria-label="Chargement en cours">
  <span class="spinner" aria-hidden="true"></span>
  Chargement...
</button>

<!-- Image responsive accessible -->
<figure>
  <img
    src="/images/photo.webp"
    srcset="/images/photo-400.webp 400w, /images/photo-800.webp 800w"
    sizes="(max-width: 768px) 100vw, 800px"
    alt="Description précise et contextuelle"
    loading="lazy"
    decoding="async"
    width="800"
    height="600"
  />
  <figcaption>Légende optionnelle visible</figcaption>
</figure>
```

## 9.3 Réduction de Mouvement

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

# 10. STRATÉGIE PERFORMANCE

## 10.1 Objectifs Core Web Vitals

| Métrique | Cible | Méthode |
|---|---|---|
| LCP | < 2.5s | Images WebP, preload image de couverture |
| INP | < 200ms | Pas de JS bloquant, event delegation |
| CLS | < 0.1 | Dimensions images définies, fonts avec `font-display: swap` |
| FCP | < 1.8s | CSS critique inline, JS différé |
| TTFB | < 600ms | CDN, cache headers |
| Lighthouse Perf | 95+ | Audit continu |

## 10.2 Stratégie de Chargement

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <!-- Préconnexion ressources externes critiques -->
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preconnect" href="YOUR_SUPABASE_URL" crossorigin>

  <!-- DNS prefetch APIs -->
  <link rel="dns-prefetch" href="https://generativelanguage.googleapis.com">

  <!-- CSS critique inline (above-the-fold) -->
  <style>/* Styles critiques inlinés par le build process */</style>

  <!-- CSS non-bloquant -->
  <link rel="preload" href="/styles/tokens.css" as="style" onload="this.onload=null;this.rel='stylesheet'">
  <noscript><link rel="stylesheet" href="/styles/tokens.css"></noscript>

  <!-- Polices : variable fonts préférées -->
  <link rel="preload" href="/assets/fonts/playfair-display.woff2" as="font" type="font/woff2" crossorigin>
</head>
<body>
  <!-- Contenu HTML -->

  <!-- JS en module, non-bloquant -->
  <script type="module" src="/scripts/core/app.js"></script>
</body>
</html>
```

## 10.3 Compression Images (compression.js)

```javascript
/**
 * Pipeline de compression avant upload
 * Étapes : Redimensionnement → Conversion WebP → Compression
 */
export class CompresseurImage {
  static PRESETS = {
    couverture:    { largeurMax: 1920, hauteurMax: 1080, qualite: 0.85 },
    vignette:      { largeurMax: 800,  hauteurMax: 600,  qualite: 0.80 },
    miniature:     { largeurMax: 400,  hauteurMax: 300,  qualite: 0.75 },
    og:            { largeurMax: 1200, hauteurMax: 630,  qualite: 0.90 },
    avatar:        { largeurMax: 200,  hauteurMax: 200,  qualite: 0.85 }
  };

  /**
   * @param {File} fichier - Fichier image source
   * @param {string} preset - Nom du preset ou options personnalisées
   * @returns {Promise<{blob: Blob, largeur: number, hauteur: number, taille: number}>}
   */
  static async compresser(fichier, preset = 'couverture') {
    const options = typeof preset === 'string' ? this.PRESETS[preset] : preset;
    const { largeurMax, hauteurMax, qualite } = options;

    const imageBitmap = await createImageBitmap(fichier);
    const { largeur, hauteur } = this.#calculerDimensions(
      imageBitmap.width, imageBitmap.height, largeurMax, hauteurMax
    );

    const canvas = new OffscreenCanvas(largeur, hauteur);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imageBitmap, 0, 0, largeur, hauteur);

    const blob = await canvas.convertToBlob({ type: 'image/webp', quality: qualite });
    imageBitmap.close();

    return { blob, largeur, hauteur, taille: blob.size };
  }

  static #calculerDimensions(srcL, srcH, maxL, maxH) {
    const ratioL = maxL / srcL;
    const ratioH = maxH / srcH;
    const ratio = Math.min(ratioL, ratioH, 1);
    return { largeur: Math.round(srcL * ratio), hauteur: Math.round(srcH * ratio) };
  }
}
```

## 10.4 Service Worker (sw.js)

```javascript
/**
 * Service Worker — Cache statique pour performances offline et vitesse
 */
const VERSION_CACHE = 'v1.0.0';
const RESSOURCES_STATIQUES = [
  '/',
  '/blog/',
  '/portfolio/',
  '/styles/tokens.css',
  '/styles/reset.css',
  '/styles/typographie.css',
  '/assets/fonts/playfair-display.woff2',
  '/assets/icons/sprite.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION_CACHE)
      .then(cache => cache.addAll(RESSOURCES_STATIQUES))
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Cache-first pour assets statiques
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/styles/')) {
    event.respondWith(
      caches.match(event.request)
        .then(cached => cached || fetch(event.request))
    );
    return;
  }

  // Network-first pour données dynamiques
  event.respondWith(
    fetch(event.request)
      .catch(() => caches.match(event.request))
  );
});
```

---

# 11. ARCHITECTURE PANNEAU ADMIN

## 11.1 Flux d'Authentification

```
Accès /admin/
      │
      ▼
garde.js vérifie session Supabase
      │
  ┌───┴────┐
  │        │
Auth     Pas auth
valide      │
  │         ▼
  │    Redirection /admin/connexion.html
  │         │
  ▼         ▼
Dashboard  Formulaire connexion
           (email + mot de passe)
                │
                ▼
           supabase.auth.signInWithPassword()
                │
           Stockage session
           (localStorage géré par Supabase)
```

## 11.2 Structure Dashboard Admin

```
/admin/index.html
│
├── EN-TÊTE ADMIN
│   ├── Logo + Nom du site
│   ├── Navigation principale admin (liens)
│   └── Profil utilisateur + Déconnexion
│
├── NAVIGATION LATÉRALE (sidebar)
│   ├── Tableau de bord
│   ├── Articles
│   │   ├── Tous les articles
│   │   ├── Nouvel article
│   │   └── Catégories & Tags
│   ├── Portfolio
│   │   ├── Tous les projets
│   │   └── Nouveau projet
│   ├── Médias (gestionnaire)
│   ├── SEO (éditeur pages)
│   ├── Studio IA
│   └── Paramètres
│
└── ZONE PRINCIPALE
    └── Contenu de la section active
```

## 11.3 Éditeur de Contenu Riche

L'éditeur est un composant **Vanilla JS** sans dépendances externes. Il implémente :

```
Barre d'outils éditeur :
┌──────────────────────────────────────────────────────────────┐
│ H1 │ H2 │ H3 │ — │ Gras │ Ital │ Souligné │ — │ Liste │ Cit │
│ — │ Lien │ Image │ Code │ Sépar │ — │ Aperçu │ HTML brut │ IA │
└──────────────────────────────────────────────────────────────┘

Fonctionnalités :
- contenteditable enrichi
- Raccourcis clavier (Ctrl+B, Ctrl+I, etc.)
- Glisser-déposer d'images (compression auto)
- Collage propre (sanitisation HTML)
- Mode aperçu avec rendu final
- Mode HTML brut éditable
- Bouton "Améliorer avec l'IA" (appel ia-manager.js)
- Compteur de mots / temps de lecture estimé
- Sauvegarde automatique (localStorage brouillon)
```

## 11.4 Gestionnaire de Médias

```
Interface :
┌─────────────────────────────────────────────────┐
│ [Zone de dépôt] Glisser ou cliquer pour uploader │
├─────────────────────────────────────────────────┤
│ Filtres : [Tous][Images][Documents] [Recherche_] │
├─────────────────────────────────────────────────┤
│ Grille de médias avec :                          │
│ - Vignette WebP                                  │
│ - Nom de fichier                                 │
│ - Dimensions + Poids                             │
│ - Boutons : Copier URL | Modifier Alt | Suppr    │
└─────────────────────────────────────────────────┘

Pipeline upload :
Sélection fichier
    │
    ▼
Validation (type, taille < 10Mo)
    │
    ▼
CompresseurImage.compresser(fichier, preset)
    │
    ▼
Conversion WebP automatique
    │
    ▼
Upload vers Supabase Storage
    │
    ▼
Insertion enregistrement dans table medias
    │
    ▼
Retour URL publique
```

---

# 12. ARCHITECTURE DU MOTEUR BLOG

## 12.1 Flux de Rendu d'un Article

```
URL : /blog/mon-article/
          │
          ▼
router.js détecte pattern /blog/:slug
          │
          ▼
moteur-blog.js.charger(slug)
          │
          ▼
stockage.obtenirArticle(slug)
          │
          ▼
rendu-article.js.rendre(article)
    │
    ├── Injection HTML dans conteneur
    ├── Mise en forme contenu (typographie)
    ├── Lazy loading images contenu
    ├── Mise en évidence code (si présent)
    ├── Génération table des matières
    └── Articles recommandés
          │
          ▼
seo-manager.js.configurerPage(article)
    │
    ├── meta-injector.definir({...})
    └── json-ld.injecter(json-ld.article(article))
          │
          ▼
Page rendue + accessible + optimisée
```

## 12.2 Système de Pagination

```javascript
/**
 * Rendu de la pagination — accessible et SEO-friendly
 * @param {ResultatPagine} resultat
 * @param {string} baseUrl - ex: /blog/ ou /blog/categorie/design/
 */
function rendrePagination(resultat, baseUrl) {
  const { page, parPage, total, aPageSuivante, aPagePrecedente } = resultat;
  const totalPages = Math.ceil(total / parPage);

  // rel="prev" et rel="next" pour SEO
  if (aPagePrecedente) {
    const lien = document.createElement('link');
    lien.rel = 'prev';
    lien.href = page === 2 ? baseUrl : `${baseUrl}page/${page - 1}/`;
    document.head.appendChild(lien);
  }
  if (aPageSuivante) {
    const lien = document.createElement('link');
    lien.rel = 'next';
    lien.href = `${baseUrl}page/${page + 1}/`;
    document.head.appendChild(lien);
  }

  // Rendu HTML accessibilité
  return `
    <nav aria-label="Pagination des articles" role="navigation">
      <ol class="pagination" role="list">
        ${aPagePrecedente ? `<li><a href="${page === 2 ? baseUrl : `${baseUrl}page/${page-1}/`}" rel="prev" aria-label="Page précédente">Précédent</a></li>` : ''}
        <!-- Pages numérotées -->
        ${aPageSuivante ? `<li><a href="${baseUrl}page/${page+1}/" rel="next" aria-label="Page suivante">Suivant</a></li>` : ''}
      </ol>
    </nav>
  `;
}
```

---

# 13. ARCHITECTURE DU SYSTÈME IA

## 13.1 IAManager (ia-manager.js)

```javascript
/**
 * Orchestrateur IA — façade pour tous les fournisseurs
 */
import { GeminiAdapter } from './gemini.adapter.js';
import { OpenAIAdapter } from './openai.adapter.js';
import { ClaudeAdapter } from './claude.adapter.js';
import { prompts } from './prompts.js';
import { CONFIG } from '../core/config.js';

class IAManager {
  #adaptateurs = {};
  #fournisseurActif = '';

  initialiser() {
    if (CONFIG.ia.geminiApiKey) {
      this.#adaptateurs.gemini = new GeminiAdapter(CONFIG.ia.geminiApiKey);
    }
    if (CONFIG.ia.openaiApiKey) {
      this.#adaptateurs.openai = new OpenAIAdapter(CONFIG.ia.openaiApiKey);
    }
    if (CONFIG.ia.claudeApiKey) {
      this.#adaptateurs.claude = new ClaudeAdapter(CONFIG.ia.claudeApiKey);
    }
    this.#fournisseurActif = CONFIG.ia.fournisseurDefaut;
  }

  #obtenirAdaptateur() {
    const adaptateur = this.#adaptateurs[this.#fournisseurActif];
    if (!adaptateur) throw new Error(`[IA] Fournisseur non configuré : ${this.#fournisseurActif}`);
    return adaptateur;
  }

  async resumerArticle(contenuHtml) {
    const texte = contenuHtml.replace(/<[^>]*>/g, '');
    return this.#obtenirAdaptateur().generer(prompts.resume(texte));
  }

  async ameliorerSeo(titre, contenu) {
    return this.#obtenirAdaptateur().generer(prompts.seo(titre, contenu));
  }

  async reecritureTon(texte, ton) {
    return this.#obtenirAdaptateur().generer(prompts.reecriture(texte, ton));
  }

  async genererMetadonnees(titre, contenu) {
    return this.#obtenirAdaptateur().generer(prompts.metadonnees(titre, contenu));
  }

  async humaniserContenu(texte) {
    return this.#obtenirAdaptateur().generer(prompts.humaniser(texte));
  }

  basculerFournisseur(nom) {
    if (!this.#adaptateurs[nom]) throw new Error(`[IA] Fournisseur inconnu : ${nom}`);
    this.#fournisseurActif = nom;
  }
}

export const ia = new IAManager();
```

## 13.2 Bibliothèque de Prompts Français (prompts.js)

```javascript
/**
 * Bibliothèque de prompts optimisés — tous en français
 */
export const prompts = {
  resume(texte) {
    return `Tu es un rédacteur éditorial expert. Résume le texte suivant en 2–3 phrases concises et percutantes, en français, en préservant l'essentiel du message. Texte : ${texte.substring(0, 3000)}`;
  },

  seo(titre, contenu) {
    return `Tu es un expert SEO français. Pour l'article intitulé "${titre}", génère :
1. Un titre SEO optimisé (50–60 caractères)
2. Une meta description (150–160 caractères)
3. 5 mots-clés pertinents
Réponds uniquement en JSON valide : {"titre":"...","description":"...","mots_cles":["..."]}`;
  },

  reecriture(texte, ton = 'éditorial') {
    return `Réécris le texte suivant dans un registre ${ton}, en français, en gardant les faits intacts mais en améliorant le style et le rythme : ${texte}`;
  },

  metadonnees(titre, contenu) {
    return `Génère des métadonnées complètes pour cet article en JSON :
{"seo_titre":"...","seo_description":"...","mots_cles":["..."],"categories_suggerees":["..."],"temps_lecture_minutes":0}
Titre : ${titre}
Contenu (extrait) : ${contenu.substring(0, 1500)}`;
  },

  humaniser(texte) {
    return `Réécris ce texte pour qu'il semble naturellement écrit par un humain, en français. Varie la structure des phrases, ajoute des nuances et de l'authenticité : ${texte}`;
  }
};
```

## 13.3 Interface Studio IA (admin/ia/index.html)

```
STUDIO IA — Interface :
┌──────────────────────────────────────────────────────┐
│ FOURNISSEUR : [Gemini ▼]    Modèle : [gemini-pro ▼]  │
├──────────────────────────────────────────────────────┤
│ ACTION :                                              │
│ ○ Résumer l'article                                   │
│ ○ Améliorer pour le SEO                               │
│ ○ Réécrire le ton                                     │
│ ○ Générer les métadonnées                             │
│ ○ Humaniser le contenu                                │
├──────────────────────────────────────────────────────┤
│ TEXTE SOURCE :                                        │
│ [Zone de texte grande taille ou sélection article]   │
├──────────────────────────────────────────────────────┤
│ [Générer]                                             │
├──────────────────────────────────────────────────────┤
│ RÉSULTAT :                                            │
│ [Sortie IA avec boutons Copier / Appliquer]          │
└──────────────────────────────────────────────────────┘
```

---

# 14. STRATÉGIE SÉCURITÉ

## 14.1 Matrice des Menaces et Mitigations

| Menace | Mitigation |
|---|---|
| Injection XSS | Sanitisation HTML stricte côté client (DOMPurify ou implémentation custom), jamais d'`innerHTML` non sanitisé |
| Accès admin non autorisé | RLS Supabase + vérification session côté client + redirection |
| Exposition clés API | Variables d'environnement, jamais dans le code source versionné |
| CSRF | Pas applicable (pas de cookies session custom, Supabase JWT) |
| Énumération utilisateurs | Messages d'erreur génériques à la connexion |
| Exposition données privées | RLS Supabase par rôle + colonnes notes_internes |
| Upload de fichiers malveillants | Validation type MIME strict + taille max + scan extension |
| Injection SQL | ORM Supabase (requêtes paramétrées automatiques) |
| Scraping API IA | Clés stockées côté client uniquement (limitation : admin only) |

## 14.2 Content Security Policy (CSP)

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'nonce-{NONCE}' https://cdn.jsdelivr.net;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  img-src 'self' data: blob: https://*.supabase.co;
  connect-src 'self' https://*.supabase.co https://generativelanguage.googleapis.com https://api.openai.com;
  frame-ancestors 'none';
  base-uri 'self';
  form-action 'self';
```

## 14.3 Sanitiseur HTML

```javascript
/**
 * Sanitisation HTML — supprime scripts, gestionnaires d'événements
 * @param {string} htmlBrut
 * @returns {string} HTML sanitisé
 */
export function sanitiserHtml(htmlBrut) {
  const BALISES_AUTORISEES = new Set([
    'p','br','strong','em','u','s','h2','h3','h4','h5','h6',
    'ul','ol','li','blockquote','code','pre','a','img',
    'figure','figcaption','table','thead','tbody','tr','th','td',
    'hr','sup','sub','mark'
  ]);

  const ATTRIBUTS_AUTORISES = {
    a:   ['href','title','target','rel'],
    img: ['src','alt','width','height','loading','decoding'],
    td:  ['colspan','rowspan'],
    th:  ['colspan','rowspan','scope']
  };

  const template = document.createElement('template');
  template.innerHTML = htmlBrut;

  function nettoyer(noeud) {
    if (noeud.nodeType === Node.ELEMENT_NODE) {
      if (!BALISES_AUTORISEES.has(noeud.tagName.toLowerCase())) {
        noeud.replaceWith(...noeud.childNodes);
        return;
      }
      // Supprimer attributs non autorisés
      const attrsPermis = ATTRIBUTS_AUTORISES[noeud.tagName.toLowerCase()] || [];
      Array.from(noeud.attributes).forEach(attr => {
        if (!attrsPermis.includes(attr.name)) noeud.removeAttribute(attr.name);
        // Bloquer javascript: dans href/src
        if (['href','src'].includes(attr.name) && attr.value.trim().toLowerCase().startsWith('javascript:')) {
          noeud.removeAttribute(attr.name);
        }
      });
      // Forcer rel="noopener noreferrer" sur liens externes
      if (noeud.tagName === 'A' && noeud.getAttribute('target') === '_blank') {
        noeud.setAttribute('rel', 'noopener noreferrer');
      }
    }
    Array.from(noeud.childNodes).forEach(nettoyer);
  }

  nettoyer(template.content);
  return template.innerHTML;
}
```

---

# 15. SYSTÈME RESPONSIVE

## 15.1 Points de Rupture

```css
/* — POINTS DE RUPTURE — */
/* Mobile first — ajout de complexité vers le haut */

/* xs : 0–479px      → Téléphone portrait */
/* sm : 480–767px    → Téléphone paysage */
/* md : 768–1023px   → Tablette */
/* lg : 1024–1279px  → Laptop */
/* xl : 1280–1439px  → Desktop */
/* 2xl: 1440px+      → Large desktop */

:root {
  --bp-sm:  480px;
  --bp-md:  768px;
  --bp-lg:  1024px;
  --bp-xl:  1280px;
  --bp-2xl: 1440px;
}

/* Utilisation dans le CSS */
@media (min-width: 768px) { /* ... */ }
@media (min-width: 1024px) { /* ... */ }
```

## 15.2 Stratégie Grille Responsive

```css
.grille-editoriale {
  display: grid;
  grid-template-columns: 1fr;           /* Mobile : colonne unique */
  gap: var(--espace-5);
  padding-inline: var(--espace-5);
}

@media (min-width: 768px) {
  .grille-editoriale {
    grid-template-columns: repeat(2, 1fr);
    padding-inline: var(--espace-6);
  }
}

@media (min-width: 1024px) {
  .grille-editoriale {
    grid-template-columns: repeat(12, 1fr);
    gap: var(--gouttiere);
    padding-inline: var(--espace-8);
    max-width: var(--largeur-max);
    margin-inline: auto;
  }
}

/* Exemple layout article responsive */
@media (min-width: 1024px) {
  .mise-en-page-article {
    .corps-article   { grid-column: 1 / 9; }
    .sidebar-article { grid-column: 9 / 13; }
  }
}
```

## 15.3 Images Responsive

Toutes les images sont générées en **3 tailles** lors de l'upload :
- `image-400.webp` — Mobile (400px)
- `image-800.webp` — Tablette (800px)
- `image-1920.webp` — Desktop (1920px)

```html
<img
  srcset="
    /images/couverture-400.webp  400w,
    /images/couverture-800.webp  800w,
    /images/couverture-1920.webp 1920w
  "
  sizes="
    (max-width: 480px) 100vw,
    (max-width: 1024px) 100vw,
    1920px
  "
  src="/images/couverture-800.webp"
  alt="Description"
  width="1920"
  height="1080"
  loading="lazy"
  decoding="async"
/>
```

---

# 16. STRATÉGIE DE DÉPLOIEMENT

## 16.1 Options de Déploiement

| Plateforme | Avantages | Configuration |
|---|---|---|
| **GitHub Pages** | Gratuit, intégration GitHub native | `gh-pages` branch, CNAME |
| **Netlify** | CDN mondial, headers custom, redirects | `netlify.toml` |
| **Vercel** | Performances, Edge Network | `vercel.json` |
| **Cloudflare Pages** | CDN extrême, Workers disponibles | Dashboard CF |

**Recommandation** : Netlify ou Cloudflare Pages pour contrôle complet des headers HTTP (CSP, Cache-Control).

## 16.2 netlify.toml

```toml
[build]
  publish = "."

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=()"

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "*.html"
  [headers.values]
    Cache-Control = "public, max-age=0, must-revalidate"

[[redirects]]
  from = "/admin/*"
  to = "/admin/index.html"
  status = 200
  conditions = {Role = ["admin"]}

[[redirects]]
  from = "/blog/:slug"
  to = "/blog/article.html"
  status = 200
```

## 16.3 Variables d'Environnement

```bash
# .env (ne jamais versionner)
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJxxxxxxx

# Injection dans window via script de build ou meta tag (solution serverless)
# Ou via Netlify environment variables → injection dans index.html
```

## 16.4 Stratégie de Branches Git

```
main          → Production (déploiement automatique)
develop       → Développement intégré
feature/*     → Nouvelles fonctionnalités
fix/*         → Corrections de bugs
content/*     → Mises à jour contenu uniquement
```

---

# 17. FEUILLE DE ROUTE DE DÉVELOPPEMENT

## Phase 0 — Fondations (Semaine 1)
- Configuration Supabase (projet, tables, RLS, buckets)
- Structure fichiers complète
- Design tokens CSS complets
- Reset et typographie

## Phase 1 — Couche Stockage (Semaine 2)
- interfaces.js
- local-json.adapter.js (mode dev)
- supabase.adapter.js
- storage-manager.js
- cache.adapter.js
- Données JSON de test

## Phase 2 — Authentification Admin (Semaine 2)
- auth.js
- garde.js
- session.js
- Page connexion admin
- Tests protection routes

## Phase 3 — Site Public — Blog (Semaines 3–4)
- router.js
- Liste articles (pagination, filtres, recherche)
- Page article individuel (rendu, SEO, JSON-LD)
- Système catégories et tags
- Optimisation images lazy loading

## Phase 4 — Site Public — Portfolio (Semaine 4)
- Galerie portfolio (filtres, animations)
- Page projet individuel
- Lightbox

## Phase 5 — Admin — CMS (Semaines 5–6)
- Dashboard
- Éditeur articles (riche)
- Gestion portfolio
- Gestionnaire médias (upload + compression WebP)
- Éditeur SEO pages

## Phase 6 — Système IA (Semaine 7)
- ia-manager.js
- Adaptateurs Gemini / OpenAI / Claude
- Bibliothèque prompts FR
- Studio IA admin
- Intégration éditeur (bouton améliorer)

## Phase 7 — SEO & Performance (Semaine 7–8)
- seo-manager.js complet
- meta-injector.js
- json-ld.js tous types
- Générateur sitemap
- Service Worker
- Audit Lighthouse (cible 95+/100)
- Compression images pipeline complet

## Phase 8 — Accessibilité & Polish (Semaine 8)
- Audit WCAG 2.2 AA complet
- Skip links, landmarks, focus management
- Tests lecteurs d'écran
- Animations réduites

## Phase 9 — Tests & Déploiement (Semaine 9)
- Tests manuels complets (mobile, tablette, desktop)
- Tests multi-navigateurs (Chrome, Firefox, Safari, Edge)
- Audit sécurité (CSP, sanitisation)
- Configuration Netlify/Cloudflare
- Variables d'environnement production
- Documentation déploiement

---

# 18. DÉCOMPOSITION DES TÂCHES

## Format de Ticket Cursor AI

Chaque tâche d'implémentation dans Cursor doit respecter ce format :

```
TÂCHE-[NUMÉRO] : [Nom de la tâche]
PRIORITÉ : [Critique | Haute | Normale | Basse]
PHASE : [0–9]
FICHIER(S) CIBLE(S) : [Chemins exacts]
DÉPENDANCES : [TÂCHE-XXX, ...]
CONTRAINTES :
  - Vanilla JS uniquement
  - Commentaires en français
  - [Contraintes spécifiques]
CRITÈRES D'ACCEPTATION :
  - [Tests mesurables]
```

## Tableau des Tâches Principales

| ID | Tâche | Phase | Priorité | Dépendances |
|---|---|---|---|---|
| T-001 | Schéma SQL Supabase complet | 0 | Critique | — |
| T-002 | Politiques RLS Supabase | 0 | Critique | T-001 |
| T-003 | Buckets Storage Supabase | 0 | Critique | T-001 |
| T-004 | Design tokens CSS | 0 | Critique | — |
| T-005 | Reset + Typographie CSS | 0 | Haute | T-004 |
| T-006 | Grille éditoriale CSS | 0 | Haute | T-004 |
| T-007 | interfaces.js | 1 | Critique | — |
| T-008 | local-json.adapter.js | 1 | Critique | T-007 |
| T-009 | supabase.adapter.js | 1 | Critique | T-007 |
| T-010 | storage-manager.js | 1 | Critique | T-008, T-009 |
| T-011 | cache.adapter.js | 1 | Haute | — |
| T-012 | config.js + utils.js | 1 | Critique | — |
| T-013 | auth.js + garde.js | 2 | Critique | T-009 |
| T-014 | router.js | 3 | Critique | T-012 |
| T-015 | Page accueil publique | 3 | Critique | T-014 |
| T-016 | Liste articles blog | 3 | Critique | T-010, T-014 |
| T-017 | Page article individuel | 3 | Critique | T-016 |
| T-018 | meta-injector.js | 3 | Critique | — |
| T-019 | json-ld.js | 3 | Critique | — |
| T-020 | seo-manager.js | 3 | Critique | T-018, T-019 |
| T-021 | Galerie portfolio | 4 | Haute | T-010, T-014 |
| T-022 | Page projet portfolio | 4 | Haute | T-021 |
| T-023 | Dashboard admin | 5 | Critique | T-013 |
| T-024 | Éditeur articles admin | 5 | Critique | T-023 |
| T-025 | Gestion portfolio admin | 5 | Haute | T-023 |
| T-026 | compression.js + webp | 5 | Critique | — |
| T-027 | gestionnaire-medias.js | 5 | Critique | T-026, T-009 |
| T-028 | seo-editeur.js admin | 5 | Haute | T-020 |
| T-029 | prompts.js (bibliothèque FR) | 6 | Haute | — |
| T-030 | gemini.adapter.js | 6 | Haute | T-029 |
| T-031 | openai.adapter.js | 6 | Normale | T-029 |
| T-032 | claude.adapter.js | 6 | Basse | T-029 |
| T-033 | ia-manager.js | 6 | Haute | T-030, T-031 |
| T-034 | Studio IA admin | 6 | Haute | T-033 |
| T-035 | sitemap-generator.js | 7 | Haute | T-010 |
| T-036 | Service Worker (sw.js) | 7 | Haute | — |
| T-037 | lazy-loader.js | 7 | Haute | — |
| T-038 | Audit Lighthouse + corrections | 7 | Critique | T-015–T-022 |
| T-039 | accessibilite.js + skip links | 8 | Critique | T-015–T-022 |
| T-040 | Configuration déploiement | 9 | Critique | Toutes |

---

# ANNEXES

## A. Polices Recommandées (Auto-hébergées)

| Police | Usage | Source |
|---|---|---|
| Playfair Display (Variable) | Titres | Google Fonts |
| Libre Baskerville | Corps | Google Fonts |
| Barlow Condensed | Labels, UI | Google Fonts |
| Courier Prime | Code, accent | Google Fonts |
| Archivo | Sous-titres | Google Fonts |

Toutes les polices sont téléchargées en `.woff2` et auto-hébergées dans `/assets/fonts/` pour :
- Éliminer les dépendances externes
- Supprimer les requêtes DNS Google Fonts
- Maximiser le score de performance Lighthouse

## B. Textures Nécessaires

| Fichier | Usage |
|---|---|
| `/assets/images/textures/grain.png` | Grain papier photo (overlay 5% opacité) |
| `/assets/images/textures/papier-jauni.png` | Fond papier vintage (section callouts) |
| `/assets/images/textures/bord-dechire.svg` | Bord déchiré pour callouts carnets |
| `/assets/images/textures/halftone-fond.svg` | Pattern halftone sections hero |
| `/assets/images/textures/encre-tache.svg` | Taches d'encre décoratives |

## C. Conventions de Nommage

| Élément | Convention | Exemple |
|---|---|---|
| Fichiers JS | kebab-case | `storage-manager.js` |
| Fichiers CSS | kebab-case | `typographie.css` |
| Variables CSS | kebab-case FR | `--couleur-accent` |
| Classes CSS | kebab-case FR | `.carte-article` |
| Variables JS | camelCase FR | `nomArticle` |
| Constantes JS | SCREAMING_SNAKE | `CONFIG_DEFAUT` |
| Fonctions JS | camelCase FR | `obtenirArticle()` |
| IDs HTML | kebab-case FR | `formulaire-connexion` |
| Slugs URL | kebab-case | `mon-article-de-blog` |

---

*Document généré par : Architecte Principal Systèmes*  
*Version 1.0.0 — Prêt pour implémentation dans Cursor AI*  
*Langue : Français — Stack : HTML5/CSS3/Vanilla JS/Supabase*
