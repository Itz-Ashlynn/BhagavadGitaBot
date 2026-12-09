import { EndpointError } from 'sdk';
import {
  getGitaChapter,
  getGitaSlok,
  getUpanishadMeta,
  getUpanishadMantra,
  getRigvedaMandala,
  getRigvedaSukta,
  getRigvedaMantra,
  getYajurvedaMantra,
  getSamavedaMantra,
  getAtharvavedaKanda,
  getAtharvavedaSukta,
  getAtharvavedaMantra,
} from '../lib/vedic.js';
import { isBookmarked, recordHistory } from '../lib/store.js';

export default async function (input = {}, ctx = {}) {
  const collection = String(input.collection || '').trim();
  const ref = String(input.ref || '').trim();
  if (!collection) throw new EndpointError('Missing collection', { code: 'INVALID_INPUT' });

  const parts = ref.split('/').filter(Boolean);
  const userId = ctx?.initData?.user?.id;
  let data = null;
  let title = '';
  let normalizedRef = ref;

  if (collection === 'bhagavad-gita') {
    if (parts.length >= 2) {
      const ch = Number(parts[0]);
      const v = Number(parts[1]);
      const [chMeta, slok] = await Promise.all([getGitaChapter(ch), getGitaSlok(ch, v)]);
      data = { chapterMeta: chMeta, slok };
      title = `Gita ${ch}.${v}`;
      normalizedRef = `${ch}/${v}`;
    } else if (parts.length === 1) {
      const ch = Number(parts[0]);
      data = await getGitaChapter(ch);
      title = `Gita Chapter ${ch}`;
      normalizedRef = `${ch}`;
    }
  } else if (collection === 'upanishads') {
    const slug = parts[0];
    if (!slug) throw new EndpointError('Missing Upanishad work slug', { code: 'INVALID_INPUT' });
    const meta = await getUpanishadMeta(slug);
    const num = parts[1] ? Math.max(1, Math.min(meta.mantra_count, Number(parts[1]) || 1)) : 1;
    const record = await getUpanishadMantra(slug, num);
    data = { meta, record };
    title = `${meta.title} #${num}`;
    normalizedRef = `${slug}/${num}`;
  } else if (collection === 'rigveda') {
    if (parts.length === 1) {
      data = await getRigvedaMandala(Number(parts[0]));
    } else if (parts.length === 2) {
      data = await getRigvedaSukta(Number(parts[0]), Number(parts[1]));
    } else if (parts.length >= 3) {
      const [m, s, n] = parts.map(Number);
      const [mandalaMeta, suktaMeta, mantra] = await Promise.all([
        getRigvedaMandala(m),
        getRigvedaSukta(m, s).catch(() => null),
        getRigvedaMantra(m, s, n),
      ]);
      data = { mandalaMeta, maxMantra: suktaMeta?.mantra_count || 20, mantra };
      title = `Rigveda ${m}.${s}.${n}`;
      normalizedRef = `${m}/${s}/${n}`;
    }
  } else if (collection === 'yajurveda') {
    const a = Number(parts[0] || 1);
    const n = Number(parts[1] || 1);
    const mantra = await getYajurvedaMantra(a, n);
    data = { mantra };
    title = `Yajurveda ${a}.${n}`;
    normalizedRef = `${a}/${n}`;
  } else if (collection === 'samaveda') {
    const n = Number(parts[parts.length - 1] || 1);
    const mantra = await getSamavedaMantra(n);
    data = { mantra };
    title = `Samaveda #${n}`;
    normalizedRef = `${n}`;
  } else if (collection === 'atharvaveda') {
    if (parts.length === 1) {
      data = await getAtharvavedaKanda(Number(parts[0]));
    } else if (parts.length === 2) {
      data = await getAtharvavedaSukta(Number(parts[0]), Number(parts[1]));
    } else {
      const k = Number(parts[0] || 1);
      const s = Number(parts[1] || 1);
      const n = Number(parts[2] || 1);
      const [suktaMeta, mantra] = await Promise.all([
        getAtharvavedaSukta(k, s).catch(() => null),
        getAtharvavedaMantra(k, s, n),
      ]);
      data = { maxMantra: suktaMeta?.mantra_count || 20, mantra };
      title = `Atharvaveda ${k}.${s}.${n}`;
      normalizedRef = `${k}/${s}/${n}`;
    }
  } else {
    throw new EndpointError('Unknown scripture collection', { code: 'UNKNOWN_COLLECTION' });
  }

  if (userId && title) {
    await recordHistory(userId, { collection, refKey: normalizedRef, title });
  }
  const bookmarked = userId && title ? await isBookmarked(userId, collection, normalizedRef) : false;

  return { collection, ref: normalizedRef, bookmarked, data };
}
