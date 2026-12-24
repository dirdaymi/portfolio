/**
 * @fileoverview Cache mémoire + localStorage
 * Couche de cache transparente utilisée par le StorageManager.
 * Supporte TTL par entrée et invalidation par préfixe.
 */

import { CONFIG } from '../core/config.js';

/** @type {Map<string, {valeur: any, expireA: number}>} */
const _memoire = new Map();

export class CacheAdapter {

  /** @type {number} TTL par défaut en ms */
  #ttl;

  /** @type {number} Nombre maximum d'entrées en mémoire */
  #maxEntrees;

  constructor() {
    this.#ttl = CONFIG.cache?.ttl ?? 5 * 60 * 1000;
    this.#maxEntrees = CONFIG.cache?.maxEntrees ?? 200;
  }

  /**
   * Récupère une valeur du cache (mémoire d'abord, puis localStorage)
   * @param {string} cle
   * @returns {any|null}
   */
  obtenir(cle) {
    /* Cache mémoire (plus rapide) */
    const entreeMemoire = _memoire.get(cle);
    if (entreeMemoire) {
      if (Date.now() < entreeMemoire.expireA) {
        return entreeMemoire.valeur;
      }
      _memoire.delete(cle);
    }

    /* Cache localStorage (persistant entre navigations) */
    try {
      const brut = localStorage.getItem(`cache:${cle}`);
      if (!brut) return null;

      const entree = JSON.parse(brut);
      if (Date.now() >= entree.expireA) {
        localStorage.removeItem(`cache:${cle}`);
        return null;
      }

      /* Réhydrater en mémoire */
      _memoire.set(cle, entree);
      return entree.valeur;
    } catch {
      return null;
    }
  }

  /**
   * Enregistre une valeur dans le cache
   * @param {string} cle
   * @param {any}    valeur
   * @param {number} [ttl] - TTL en ms (défaut: CONFIG.cache.ttl)
   */
  definir(cle, valeur, ttl) {
    const duree = ttl ?? this.#ttl;
    const expireA = Date.now() + duree;
    const entree = { valeur, expireA };

    /* Éviction LRU simple si cache plein */
    if (_memoire.size >= this.#maxEntrees) {
      const premiereEntree = _memoire.keys().next().value;
      _memoire.delete(premiereEntree);
    }

    _memoire.set(cle, entree);

    /* Persister dans localStorage uniquement pour données importantes */
    try {
      localStorage.setItem(`cache:${cle}`, JSON.stringify(entree));
    } catch {
      /* Silencieux si localStorage plein (mode privé, quotas) */
    }
  }

  /**
   * Invalide une entrée spécifique
   * @param {string} cle
   */
  invalider(cle) {
    _memoire.delete(cle);
    try { localStorage.removeItem(`cache:${cle}`); } catch { /* silencieux */ }
  }

  /**
   * Invalide toutes les entrées commençant par un préfixe
   * @param {string} prefixe
   */
  invaliderPrefixe(prefixe) {
    /* Mémoire */
    for (const cle of _memoire.keys()) {
      if (cle.startsWith(prefixe)) _memoire.delete(cle);
    }

    /* localStorage */
    try {
      const aSupprimer = [];
      for (let i = 0; i < localStorage.length; i++) {
        const cle = localStorage.key(i);
        if (cle?.startsWith(`cache:${prefixe}`)) aSupprimer.push(cle);
      }
      aSupprimer.forEach((cle) => localStorage.removeItem(cle));
    } catch { /* silencieux */ }
  }

  /**
   * Vide entièrement le cache
   */
  vider() {
    _memoire.clear();
    try {
      const aSupprimer = [];
      for (let i = 0; i < localStorage.length; i++) {
        const cle = localStorage.key(i);
        if (cle?.startsWith('cache:')) aSupprimer.push(cle);
      }
      aSupprimer.forEach((cle) => localStorage.removeItem(cle));
    } catch { /* silencieux */ }
  }
}
