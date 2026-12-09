import { db, kv, tasks } from 'sdk';
import { sql } from 'sdk/db';
import { gitaVerses, libraryIndex } from '../schema.js';
import { GITA_VERSE_COUNTS } from '../lib/constants.js';
import { fetchLibraryDataJson, getGitaSlok } from '../lib/vedic.js';
import { parseLibraryPageUrl } from '../lib/search.js';
import { isRealComment } from '../lib/format.js';

export default async function (input = {}, ctx = {}) {
  const stage = input.stage || 'library';
  const taskName = ctx?.task?.name || 'syncIndex';

  if (stage === 'library') {
    const offset = Number(input.offset || 0);
    const sliceLimit = 250;
    const pages = await fetchLibraryDataJson();

    const mapped = [];
    for (const p of pages.slice(offset, offset + sliceLimit)) {
      const parsed = parseLibraryPageUrl(p.url);
      if (!parsed) continue;
      const title = String(p.title || '').slice(0, 220);
      const excerpt = String(p.content || '').slice(0, 240);
      const blob = `${title} ${String(p.content || '').slice(0, 1200)}`.toLowerCase();
      mapped.push({
        url: String(p.url),
        collection: parsed.collection,
        refKey: parsed.refKey,
        title,
        excerpt,
        searchBlob: blob,
      });
    }

    for (let i = 0; i < mapped.length; i += 25) {
      const chunk = mapped.slice(i, i + 25);
      if (!chunk.length) continue;
      await db
        .insert(libraryIndex)
        .values(chunk)
        .onConflictDoUpdate({
          target: libraryIndex.url,
          set: {
            collection: sql`excluded.collection`,
            refKey: sql`excluded.ref_key`,
            title: sql`excluded.title`,
            excerpt: sql`excluded.excerpt`,
            searchBlob: sql`excluded.search_blob`,
          },
        })
        .run();
    }

    const nextOffset = offset + sliceLimit;
    await kv.set('sync:library_offset', nextOffset).catch(() => {});

    if (nextOffset < pages.length) {
      if (!input.singleStep) {
        await tasks.enqueue(taskName, { stage: 'library', offset: nextOffset }).catch(() => {});
      }
      return { stage: 'library', indexed: nextOffset, total: pages.length };
    }

    await kv.set('sync:library_done', true).catch(() => {});
    if (!input.singleStep) {
      await tasks.enqueue(taskName, { stage: 'gita', chapter: 1 }).catch(() => {});
    }
    return { stage: 'library', done: true, total: pages.length };
  }

  if (stage === 'gita') {
    const chapter = Math.max(1, Math.min(18, Number(input.chapter || 1)));
    const count = GITA_VERSE_COUNTS[chapter - 1];
    const verseNums = Array.from({ length: count }, (_, i) => i + 1);

    const rows = [];
    for (let i = 0; i < verseNums.length; i += 10) {
      const batch = verseNums.slice(i, i + 10);
      const sloks = await Promise.all(batch.map((v) => getGitaSlok(chapter, v)));
      for (const s of sloks) {
        const en = isRealComment(s.siva?.et)
          ? s.siva.et.trim()
          : isRealComment(s.gambir?.et)
            ? s.gambir.et.trim()
            : isRealComment(s.prabhu?.et)
              ? s.prabhu.et.trim()
              : '';
        const hi = isRealComment(s.tej?.ht)
          ? s.tej.ht.trim()
          : isRealComment(s.rams?.ht)
            ? s.rams.ht.trim()
            : '';
        const extra = [s.purohit?.et, s.siva?.ec].filter(isRealComment).join(' ').slice(0, 600);
        const searchBlob = [
          `${s.chapter}.${s.verse}`,
          `${s.chapter}:${s.verse}`,
          s.speaker || '',
          s.slok || '',
          s.iast || s.transliteration || '',
          en,
          hi,
          extra,
        ]
          .join(' ')
          .toLowerCase();

        rows.push({
          verseKey: `${s.chapter}:${s.verse}`,
          chapter: s.chapter,
          verse: s.verse,
          speaker: String(s.speaker || ''),
          slok: String(s.slok || ''),
          iast: String(s.iast || s.transliteration || ''),
          hiText: hi.slice(0, 800),
          enText: en.slice(0, 800),
          searchBlob,
        });
      }
    }

    for (let i = 0; i < rows.length; i += 15) {
      const chunk = rows.slice(i, i + 15);
      await db
        .insert(gitaVerses)
        .values(chunk)
        .onConflictDoUpdate({
          target: gitaVerses.verseKey,
          set: {
            speaker: sql`excluded.speaker`,
            slok: sql`excluded.slok`,
            iast: sql`excluded.iast`,
            hiText: sql`excluded.hi_text`,
            enText: sql`excluded.en_text`,
            searchBlob: sql`excluded.search_blob`,
          },
        })
        .run();
    }

    await kv.set('sync:gita_chapter', chapter).catch(() => {});

    if (chapter < 18 && !input.singleStep) {
      await tasks.enqueue(taskName, { stage: 'gita', chapter: chapter + 1 }).catch(() => {});
    } else if (chapter === 18) {
      await kv.set('sync:gita_done', true).catch(() => {});
    }

    return { stage: 'gita', chapter, versesIndexed: rows.length };
  }

  return { ok: true };
}
