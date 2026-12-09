import { fetch, cache } from 'sdk';
import { VEDIC_API_BASE } from './constants.js';

const CACHE_MAX_BYTES = 56000;

async function cacheGetSafe(key) {
  try {
    return await cache.get(key);
  } catch {
    return null;
  }
}

async function cacheSetSafe(key, value, ttl) {
  try {
    const serialized = JSON.stringify(value);
    if (serialized.length > CACHE_MAX_BYTES) return false;
    await cache.set(key, value, { ttl });
    return true;
  } catch {
    return false;
  }
}

export async function fetchVedicJson(path, { cacheKey = null, ttl = 43200 } = {}) {
  if (cacheKey) {
    const cached = await cacheGetSafe(cacheKey);
    if (cached !== null) return cached;
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const res = await fetch(`${VEDIC_API_BASE}${cleanPath}`);
  if (!res.ok) {
    const err = new Error(`Vedic API error ${res.status} for ${cleanPath}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  if (cacheKey) {
    await cacheSetSafe(cacheKey, data, ttl);
  }
  return data;
}

export async function getGitaChapters() {
  return fetchVedicJson('/bhagavad-gita/', { cacheKey: 'bg:chapters', ttl: 86400 });
}

export async function getGitaChapter(chapter) {
  return fetchVedicJson(`/bhagavad-gita/${chapter}/`, {
    cacheKey: `bg:ch:${chapter}`,
    ttl: 86400,
  });
}

export async function getGitaSlok(chapter, verse) {
  return fetchVedicJson(`/bhagavad-gita/${chapter}/${verse}/`, {
    cacheKey: `bg:v:${chapter}:${verse}`,
    ttl: 86400,
  });
}

export async function getUpanishadsList() {
  return fetchVedicJson('/upanishads/', { cacheKey: 'up:list', ttl: 86400 });
}

export async function getUpanishadMeta(slug) {
  return fetchVedicJson(`/upanishads/${slug}/`, {
    cacheKey: `up:meta:${slug}`,
    ttl: 86400,
  });
}

export async function getUpanishadMantra(slug, number) {
  return fetchVedicJson(`/upanishads/${slug}/${number}/`, {
    cacheKey: `up:m:${slug}:${number}`,
    ttl: 86400,
  });
}

export async function getRigvedaMandala(mandala) {
  return fetchVedicJson(`/rigveda/${mandala}/`, {
    cacheKey: `rv:m:${mandala}`,
    ttl: 86400,
  });
}

export async function getRigvedaSukta(mandala, sukta) {
  return fetchVedicJson(`/rigveda/${mandala}/${sukta}/`, {
    cacheKey: `rv:s:${mandala}:${sukta}`,
    ttl: 43200,
  });
}

export async function getRigvedaMantra(mandala, sukta, mantra) {
  return fetchVedicJson(`/rigveda/${mandala}/${sukta}/${mantra}/`, {
    cacheKey: `rv:v:${mandala}:${sukta}:${mantra}`,
    ttl: 86400,
  });
}

export async function getYajurvedaIndex() {
  return fetchVedicJson('/yajurveda/madhyandina/', { cacheKey: 'yv:idx', ttl: 86400 });
}

export async function getYajurvedaMantra(adhyaya, mantra) {
  return fetchVedicJson(`/yajurveda/madhyandina/${adhyaya}/${mantra}/`, {
    cacheKey: `yv:v:${adhyaya}:${mantra}`,
    ttl: 86400,
  });
}

export async function getSamavedaMantra(number) {
  const part = number <= 650 ? 'purvarchika' : 'uttararchika';
  return fetchVedicJson(`/samaveda/kauthuma/${part}/${number}/`, {
    cacheKey: `sv:v:${part}:${number}`,
    ttl: 86400,
  });
}

export async function getAtharvavedaKanda(kanda) {
  return fetchVedicJson(`/atharvaveda/shaunaka/${kanda}/`, {
    cacheKey: `av:k:${kanda}`,
    ttl: 43200,
  });
}

export async function getAtharvavedaSukta(kanda, sukta) {
  return fetchVedicJson(`/atharvaveda/shaunaka/${kanda}/${sukta}/`, {
    cacheKey: `av:s:${kanda}:${sukta}`,
    ttl: 43200,
  });
}

export async function getAtharvavedaMantra(kanda, sukta, mantra) {
  return fetchVedicJson(`/atharvaveda/shaunaka/${kanda}/${sukta}/${mantra}/`, {
    cacheKey: `av:v:${kanda}:${sukta}:${mantra}`,
    ttl: 86400,
  });
}

export async function fetchLibraryDataJson() {
  return fetchVedicJson('/data.json');
}
