import { db, tasks } from 'sdk';
import { like, and, eq, sql } from 'sdk/db';
import { gitaVerses, libraryIndex } from '../schema.js';
import { GITA_CHAPTERS, PRINCIPAL_UPANISHADS } from './constants.js';
import { fetchLibraryDataJson, getGitaChapters, getUpanishadsList } from './vedic.js';

/**
 * Search across Bhagavad Gita verses (SQLite), Upanishads catalog, and Library Index.
 */
export async function searchScriptures(rawQuery, { scope = 'all', limit = 30 } = {}) {
  const query = String(rawQuery || '').trim();
  if (!query) return [];

  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 5);
  const needle = terms.length ? terms : [query.toLowerCase()];

  const results = [];
  const seen = new Set();

  const pushUnique = (item) => {
    const id = `${item.collection}:${item.refKey}`;
    if (seen.has(id)) return;
    seen.add(id);
    results.push(item);
  };

  // 1. Search indexed Bhagavad Gita verses in SQLite
  if (scope === 'all' || scope === 'bhagavad-gita') {
    const gitaCount = await db.$count(gitaVerses).catch(() => 0);
    if (gitaCount > 0) {
      const conditions = needle.map((t) => like(gitaVerses.searchBlob, `%${t}%`));
      const rows = await db
        .select()
        .from(gitaVerses)
        .where(conditions.length === 1 ? conditions[0] : and(...conditions))
        .limit(limit)
        .all();

      for (const r of rows) {
        const chMeta = GITA_CHAPTERS[r.chapter - 1];
        pushUnique({
          collection: 'bhagavad-gita',
          refKey: `${r.chapter}/${r.verse}`,
          title: `Bhagavad Gita ${r.chapter}.${r.verse}${chMeta ? ` · ${chMeta.en}` : ''}`,
          snippet: r.enText || r.hiText || r.iast || r.slok,
          score: 100,
        });
      }
    } else {
      // Trigger background index sync silently if deployed
      await tasks.enqueue('syncIndex', { stage: 'library' }).catch(() => {});
      // Instant fallback on chapter metadata
      const chapters = await getGitaChapters().catch(() => []);
      for (const ch of chapters) {
        const hay = `${ch.name} ${ch.translation} ${ch.meaning?.en || ''} ${ch.summary?.en || ''} ${ch.summary?.hi || ''}`.toLowerCase();
        if (needle.every((t) => hay.includes(t))) {
          pushUnique({
            collection: 'bhagavad-gita',
            refKey: `${ch.chapter_number}`,
            title: `Bhagavad Gita Chapter ${ch.chapter_number} · ${ch.translation}`,
            snippet: ch.meaning?.en || ch.summary?.en || '',
            score: 85,
          });
        }
      }
    }
  }

  // 2. Match Upanishad works directly by name/Sanskrit/Veda
  if (scope === 'all' || scope === 'upanishads') {
    const upList = await getUpanishadsList().catch(() => PRINCIPAL_UPANISHADS);
    for (const w of upList) {
      const hay = `${w.id} ${w.title} ${w.name || ''}`.toLowerCase();
      if (needle.every((t) => hay.includes(t))) {
        pushUnique({
          collection: 'upanishads',
          refKey: `${w.id}`,
          title: `${w.title} (${w.name || ''})`,
          snippet: `${w.mantra_count ?? w.count} records · Upanishads collection`,
          score: 95,
        });
      }
    }
  }

  // 3. Search SQLite library_index (or live /data.json fallback)
  const libCount = await db.$count(libraryIndex).catch(() => 0);
  if (libCount > 0) {
    const termConds = needle.map((t) => like(libraryIndex.searchBlob, `%${t}%`));
    const whereClause =
      scope !== 'all'
        ? and(eq(libraryIndex.collection, scope), ...termConds)
        : termConds.length === 1
          ? termConds[0]
          : and(...termConds);

    const rows = await db
      .select()
      .from(libraryIndex)
      .where(whereClause)
      .limit(limit)
      .all();

    for (const r of rows) {
      pushUnique({
        collection: r.collection,
        refKey: r.refKey,
        title: r.title,
        snippet: r.excerpt,
        score: r.title.toLowerCase().includes(needle[0]) ? 80 : 50,
      });
    }
  } else {
    // Live fallback against /data.json
    const dataPages = await fetchLibraryDataJson().catch(() => []);
    for (const page of dataPages) {
      const parsed = parseLibraryPageUrl(page.url);
      if (!parsed) continue;
      if (scope !== 'all' && parsed.collection !== scope) continue;
      const hay = `${page.title} ${page.content}`.toLowerCase();
      if (needle.every((t) => hay.includes(t))) {
        pushUnique({
          collection: parsed.collection,
          refKey: parsed.refKey,
          title: page.title,
          snippet: extractExcerpt(page.content, needle[0]),
          score: page.title.toLowerCase().includes(needle[0]) ? 80 : 50,
        });
        if (results.length >= limit) break;
      }
    }
  }

  results.sort((a, b) => (b.score || 0) - (a.score || 0));
  return results.slice(0, limit);
}

export function parseLibraryPageUrl(url) {
  const clean = String(url || '').replace(/^\/docs\//, '').replace(/\/$/, '');
  const parts = clean.split('/').filter(Boolean);
  if (!parts.length) return null;
  const col = parts[0];
  if (!['bhagavad-gita', 'upanishads', 'rigveda', 'yajurveda', 'samaveda', 'atharvaveda'].includes(col)) {
    return null;
  }
  const rest = parts.slice(1);
  if (!rest.length) return { collection: col, refKey: 'index' };
  if (col === 'yajurveda' && rest[0] === 'madhyandina') return { collection: col, refKey: rest.slice(1).join('/') || 'index' };
  if (col === 'samaveda' && rest[0] === 'kauthuma') return { collection: col, refKey: rest.slice(1).join('/') || 'index' };
  if (col === 'atharvaveda' && rest[0] === 'shaunaka') return { collection: col, refKey: rest.slice(1).join('/') || 'index' };
  return { collection: col, refKey: rest.join('/') };
}

function extractExcerpt(content, term) {
  const s = String(content || '');
  const idx = s.toLowerCase().indexOf(term);
  const start = Math.max(0, idx - 40);
  const raw = s.slice(start, start + 180).trim();
  return (start > 0 ? '…' : '') + raw + (start + 180 < s.length ? '…' : '');
}
