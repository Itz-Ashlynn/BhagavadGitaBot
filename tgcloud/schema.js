import {
  table,
  integer,
  text,
  boolean,
  index,
  uniqueIndex,
  sql,
} from 'sdk/db';

export const users = table(
  'users',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    tgId: integer('tg_id').notNull().unique(),
    firstName: text('first_name').default(''),
    username: text('username').default(''),
    langPref: text('lang_pref').notNull().default('both'),
    gitaAuthor: text('gita_author').notNull().default('siva'),
    dailySub: boolean('daily_sub').notNull().default(false),
    dailyHourUtc: integer('daily_hour_utc').notNull().default(2),
    lastDailyKey: text('last_daily_key').default(''),
    createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
  },
  (t) => ({
    dailyIdx: index('idx_users_daily').on(t.dailySub, t.dailyHourUtc),
  })
);

export const bookmarks = table(
  'bookmarks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userTgId: integer('user_tg_id').notNull(),
    collection: text('collection').notNull(),
    refKey: text('ref_key').notNull(),
    title: text('title').notNull(),
    snippet: text('snippet').default(''),
    createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
  },
  (t) => ({
    uniqBookmark: uniqueIndex('uidx_bookmark_user_ref').on(t.userTgId, t.collection, t.refKey),
    userIdx: index('idx_bookmarks_user').on(t.userTgId, t.createdAt),
  })
);

export const readingHistory = table(
  'reading_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userTgId: integer('user_tg_id').notNull(),
    collection: text('collection').notNull(),
    refKey: text('ref_key').notNull(),
    title: text('title').notNull(),
    viewedAt: integer('viewed_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
  },
  (t) => ({
    uniqHistory: uniqueIndex('uidx_history_user_ref').on(t.userTgId, t.collection, t.refKey),
    userHistIdx: index('idx_history_user').on(t.userTgId, t.viewedAt),
  })
);

export const gitaVerses = table(
  'gita_verses',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    verseKey: text('verse_key').notNull().unique(),
    chapter: integer('chapter').notNull(),
    verse: integer('verse').notNull(),
    speaker: text('speaker').default(''),
    slok: text('slok').notNull(),
    iast: text('iast').default(''),
    hiText: text('hi_text').default(''),
    enText: text('en_text').default(''),
    searchBlob: text('search_blob').notNull(),
  },
  (t) => ({
    chVerseIdx: index('idx_gita_ch_verse').on(t.chapter, t.verse),
  })
);

export const libraryIndex = table(
  'library_index',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    url: text('url').notNull().unique(),
    collection: text('collection').notNull(),
    refKey: text('ref_key').notNull(),
    title: text('title').notNull(),
    excerpt: text('excerpt').default(''),
    searchBlob: text('search_blob').notNull(),
  },
  (t) => ({
    colIdx: index('idx_lib_collection').on(t.collection),
  })
);
