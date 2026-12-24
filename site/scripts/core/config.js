/**
 * @fileoverview Configuration centralisée du site
 * Les credentials Supabase sont injectés via des variables d'environnement
 * ou via window.__SUPABASE_* (script de build ou meta-tag serveur).
 * NE JAMAIS committer des clés réelles dans ce fichier.
 */

export const CONFIG = {

  /* —— SUPABASE —— */
  supabase: {
    url: (typeof window !== 'undefined' && window.__SUPABASE_URL__)
      || '',
    anonKey: (typeof window !== 'undefined' && window.__SUPABASE_ANON_KEY__)
      || '',
    buckets: {
      images:    'images-publiques',
      documents: 'documents',
      avatars:   'avatars',
      exports:   'exports-prives'
    }
  },

  /* —— MODE STOCKAGE —— */
  /* 'supabase' | 'local' — basculer en 'local' pour développement sans Supabase */
  mode: 'local',

  /* —— CACHE —— */
  cache: {
    ttl: 5 * 60 * 1000,   /* 5 minutes */
    maxEntrees: 200
  },

  /* —— IA (optionnel) —— */
  ia: {
    geminiApiKey: '',
    openaiApiKey: '',
    claudeApiKey: '',
    fournisseurDefaut: 'gemini'
  },

  /* —— SITE —— */
  site: {
    nomSite:  'AM Louki — Portfolio Éditorial',
    urlBase:  'https://amlouki.fr',
    locale:   'fr_FR',
    auteur:   'Abdel-Hamid Mahamat Louki',
    slogan:   'Ingénieur Sécurité & Réseaux',
    email:    'am.louki@outlook.fr',
    linkedin: 'https://linkedin.com/in/amlouki'
  },

  /* —— ADMIN —— */
  admin: {
    /* Chemin de redirection si non authentifié */
    cheminConnexion: '/admin/connexion.html',
    /* Chemin après connexion réussie */
    cheminDashboard: '/admin/',
    /* Durée de session maximale en ms (24h) */
    dureeSession: 24 * 60 * 60 * 1000
  }
};
