import { db, api, cache, kv } from 'sdk';
import { eq, and, desc, sql } from 'sdk/db';
import { users, bookmarks, readingHistory } from '../schema.js';
import { GITA_AUTHOR_MAP } from './constants.js';

export async function getBotInfo() {
  const cached = await cache.get('bot:me').catch(() => null);
  if (cached) return cached;
  try {
    const me = await api.getMe();
    const info = {
      id: me.id,
      username: me.username || '',
      firstName: me.first_name || 'Vedic Scriptures',
      webAppUrl: me.id ? `https://app${me.id}.tgcloud.ai/` : '',
    };
    await cache.set('bot:me', info, { ttl: 3600 }).catch(() => {});
    return info;
  } catch (err) {
    console.warn('getBotInfo fallback:', err?.message || err);
    return {
      id: 0,
      username: '',
      firstName: 'Vedic Scriptures',
      webAppUrl: '',
    };
  }
}

export async function ensureUser(tgUser) {
  if (!tgUser?.id) {
    return {
      tgId: 0,
      firstName: 'Seeker',
      username: '',
      langPref: 'both',
      gitaAuthor: 'siva',
      dailySub: false,
      dailyHourUtc: 2,
      lastDailyKey: '',
    };
  }

  const tgId = Number(tgUser.id);
  const firstName = String(tgUser.first_name || '').slice(0, 100);
  const username = String(tgUser.username || '').slice(0, 64);

  const existing = await db.select().from(users).where(eq(users.tgId, tgId)).get();
  if (existing) {
    if (existing.firstName !== firstName || existing.username !== username) {
      const [updated] = await db
        .update(users)
        .set({ firstName, username, updatedAt: new Date() })
        .where(eq(users.tgId, tgId))
        .returning()
        .run();
      return updated || existing;
    }
    return existing;
  }

  const [created] = await db
    .insert(users)
    .values({
      tgId,
      firstName,
      username,
      langPref: 'both',
      gitaAuthor: 'siva',
      dailySub: false,
      dailyHourUtc: 2,
      lastDailyKey: '',
    })
    .onConflictDoUpdate({
      target: users.tgId,
      set: { firstName, username, updatedAt: new Date() },
    })
    .returning()
    .run();

  return created;
}

export async function getUserOrDefault(tgId) {
  if (!tgId) return ensureUser(null);
  const row = await db.select().from(users).where(eq(users.tgId, Number(tgId))).get();
  return row || ensureUser({ id: tgId });
}

export async function updateUserPrefs(tgId, patch) {
  await ensureUser({ id: tgId });
  const allowed = {};
  if (patch.langPref && ['en', 'hi', 'both'].includes(patch.langPref)) {
    allowed.langPref = patch.langPref;
  }
  if (patch.gitaAuthor && GITA_AUTHOR_MAP[patch.gitaAuthor]) {
    allowed.gitaAuthor = patch.gitaAuthor;
  }
  if (typeof patch.dailySub === 'boolean') {
    allowed.dailySub = patch.dailySub;
  }
  if (Number.isInteger(patch.dailyHourUtc) && patch.dailyHourUtc >= 0 && patch.dailyHourUtc <= 23) {
    allowed.dailyHourUtc = patch.dailyHourUtc;
  }
  if (typeof patch.lastDailyKey === 'string') {
    allowed.lastDailyKey = patch.lastDailyKey;
  }
  allowed.updatedAt = new Date();

  const [updated] = await db
    .update(users)
    .set(allowed)
    .where(eq(users.tgId, Number(tgId)))
    .returning()
    .run();
  return updated;
}

export async function cycleLangPref(tgId) {
  const user = await getUserOrDefault(tgId);
  const order = ['both', 'en', 'hi'];
  const next = order[(order.indexOf(user.langPref) + 1) % order.length];
  return updateUserPrefs(tgId, { langPref: next });
}

export async function isBookmarked(tgId, collection, refKey) {
  if (!tgId) return false;
  const row = await db
    .select({ id: bookmarks.id })
    .from(bookmarks)
    .where(
      and(
        eq(bookmarks.userTgId, Number(tgId)),
        eq(bookmarks.collection, collection),
        eq(bookmarks.refKey, String(refKey))
      )
    )
    .get();
  return Boolean(row);
}

export async function toggleBookmark(tgId, { collection, refKey, title, snippet = '' }) {
  const uid = Number(tgId);
  const ref = String(refKey);
  const existing = await db
    .select()
    .from(bookmarks)
    .where(and(eq(bookmarks.userTgId, uid), eq(bookmarks.collection, collection), eq(bookmarks.refKey, ref)))
    .get();

  if (existing) {
    await db.delete(bookmarks).where(eq(bookmarks.id, existing.id)).run();
    return { saved: false };
  }

  await db
    .insert(bookmarks)
    .values({
      userTgId: uid,
      collection,
      refKey: ref,
      title: String(title || `${collection} ${ref}`).slice(0, 180),
      snippet: String(snippet || '').slice(0, 260),
    })
    .run();
  return { saved: true };
}

export async function listBookmarks(tgId, limit = 60) {
  if (!tgId) return [];
  return db
    .select()
    .from(bookmarks)
    .where(eq(bookmarks.userTgId, Number(tgId)))
    .orderBy(desc(bookmarks.createdAt), desc(bookmarks.id))
    .limit(limit)
    .all();
}

export async function countBookmarks(tgId) {
  if (!tgId) return 0;
  return db.$count(bookmarks, eq(bookmarks.userTgId, Number(tgId)));
}

export async function getBookmarkById(tgId, id) {
  return db
    .select()
    .from(bookmarks)
    .where(and(eq(bookmarks.id, Number(id)), eq(bookmarks.userTgId, Number(tgId))))
    .get();
}

export async function deleteBookmarkById(tgId, id) {
  await db
    .delete(bookmarks)
    .where(and(eq(bookmarks.id, Number(id)), eq(bookmarks.userTgId, Number(tgId))))
    .run();
}

export async function recordHistory(tgId, { collection, refKey, title }) {
  if (!tgId) return;
  const uid = Number(tgId);
  await db
    .insert(readingHistory)
    .values({
      userTgId: uid,
      collection,
      refKey: String(refKey),
      title: String(title || `${collection} ${refKey}`).slice(0, 180),
      viewedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [readingHistory.userTgId, readingHistory.collection, readingHistory.refKey],
      set: {
        title: String(title || `${collection} ${refKey}`).slice(0, 180),
        viewedAt: sql`(unixepoch())`,
      },
    })
    .run()
    .catch(() => {});
}

export async function listHistory(tgId, limit = 15) {
  if (!tgId) return [];
  return db
    .select()
    .from(readingHistory)
    .where(eq(readingHistory.userTgId, Number(tgId)))
    .orderBy(desc(readingHistory.viewedAt), desc(readingHistory.id))
    .limit(limit)
    .all();
}

export async function saveSearchSession(query, results) {
  const token = Math.random().toString(36).slice(2, 10);
  const compact = results.slice(0, 35).map((r) => ({
    collection: r.collection,
    refKey: r.refKey,
    title: String(r.title || '').slice(0, 120),
    snippet: String(r.snippet || '').slice(0, 220),
  }));
  await cache.set(`sr:${token}`, { query, results: compact }, { ttl: 1800 }).catch(() => {});
  return token;
}

export async function getSearchSession(token) {
  if (!token) return null;
  return cache.get(`sr:${token}`).catch(() => null);
}

export async function bumpStat(metric) {
  await kv.incr(`stat:${metric}`, 1).catch(() => {});
}
