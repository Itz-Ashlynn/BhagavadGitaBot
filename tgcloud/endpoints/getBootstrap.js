import { db, kv } from 'sdk';
import { gitaVerses, libraryIndex } from '../schema.js';
import {
  COLLECTIONS,
  GITA_CHAPTERS,
  GITA_AUTHORS,
  PRINCIPAL_UPANISHADS,
  RIGVEDA_MANDALAS,
  YAJURVEDA_CHAPTER_COUNTS,
  ATHARVAVEDA_KANDAS,
  getDailyGitaRef,
} from '../lib/constants.js';
import {
  ensureUser,
  listBookmarks,
  listHistory,
} from '../lib/store.js';
import { getGitaSlok, getUpanishadsList } from '../lib/vedic.js';

export default async function (input, ctx) {
  const tgUser = ctx?.initData?.user;
  const [user, bookmarksList, historyList, upList, gitaIndexed, libIndexed] = await Promise.all([
    ensureUser(tgUser),
    tgUser?.id ? listBookmarks(tgUser.id) : [],
    tgUser?.id ? listHistory(tgUser.id, 12) : [],
    getUpanishadsList().catch(() => PRINCIPAL_UPANISHADS),
    db.$count(gitaVerses).catch(() => 0),
    db.$count(libraryIndex).catch(() => 0),
  ]);

  const daily = getDailyGitaRef();
  const dailySlok = await getGitaSlok(daily.chapter, daily.verse).catch(() => null);
  const inlineShares = await kv.get('stat:inline_shares').catch(() => 0);

  return {
    user: {
      tgId: user.tgId,
      firstName: user.firstName,
      langPref: user.langPref,
      gitaAuthor: user.gitaAuthor,
      dailySub: user.dailySub,
      dailyHourUtc: user.dailyHourUtc,
    },
    daily: {
      chapter: daily.chapter,
      verse: daily.verse,
      dateKey: daily.dateKey,
      slok: dailySlok,
    },
    collections: Object.values(COLLECTIONS),
    gitaChapters: GITA_CHAPTERS,
    gitaAuthors: GITA_AUTHORS,
    upanishads: upList,
    rigvedaMandalas: RIGVEDA_MANDALAS,
    yajurvedaCounts: YAJURVEDA_CHAPTER_COUNTS,
    atharvavedaKandas: ATHARVAVEDA_KANDAS,
    bookmarks: bookmarksList,
    history: historyList,
    stats: {
      gitaIndexed,
      libIndexed,
      inlineShares: inlineShares || 0,
    },
  };
}
