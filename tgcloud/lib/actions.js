import { api, BotApiError } from 'sdk';
import {
  COLLECTIONS,
  GITA_CHAPTERS,
  GITA_VERSE_COUNTS,
  PRINCIPAL_UPANISHADS,
  RIGVEDA_MANDALAS,
  YAJURVEDA_CHAPTER_COUNTS,
  ATHARVAVEDA_KANDAS,
  CREATOR_NAME,
  CREATOR_URL,
  GITHUB_REPO_URL,
  getDailyGitaRef,
  getRandomGitaRef,
} from './constants.js';
import { parseStartPayload } from './parser.js';
import {
  escapeHtml,
  formatWelcomeMessage,
  formatHelpMessage,
  formatAboutMessage,
  formatGitaChapterCard,
  formatGitaVerseCard,
  formatUpanishadWorkCard,
  formatUpanishadMantraCard,
  formatVedaMantraCard,
  formatSearchResultsCard,
} from './format.js';
import {
  homeKeyboard,
  gitaChaptersKeyboard,
  gitaChapterDetailKeyboard,
  gitaVerseKeyboard,
  gitaAuthorsKeyboard,
  upanishadsMenuKeyboard,
  upanishadWorkKeyboard,
  upanishadMantraKeyboard,
  vedasMenuKeyboard,
  rigvedaMandalasKeyboard,
  yajurvedaChaptersKeyboard,
  samavedaMenuKeyboard,
  atharvavedaKandasKeyboard,
  vedaMantraKeyboard,
  searchResultsKeyboard,
  settingsKeyboard,
  bookmarksKeyboard,
  cb,
} from './keyboards.js';
import {
  getGitaChapter,
  getGitaSlok,
  getUpanishadsList,
  getUpanishadMeta,
  getUpanishadMantra,
  getRigvedaMandala,
  getRigvedaMantra,
  getYajurvedaMantra,
  getSamavedaMantra,
  getAtharvavedaKanda,
  getAtharvavedaMantra,
} from './vedic.js';
import {
  getBotInfo,
  isBookmarked,
  listBookmarks,
  countBookmarks,
  getBookmarkById,
  recordHistory,
  saveSearchSession,
  getSearchSession,
  bumpStat,
} from './store.js';
import { searchScriptures } from './search.js';

export async function respond(target, text, replyMarkup = undefined) {
  const linkPreviewOptions = { is_disabled: true };

  if (target.mode === 'edit') {
    const params = {
      text,
      parse_mode: 'HTML',
      link_preview_options: linkPreviewOptions,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    };
    if (target.inlineMessageId) {
      params.inline_message_id = target.inlineMessageId;
    } else {
      params.chat_id = target.chatId;
      params.message_id = target.messageId;
    }
    try {
      return await api.editMessageText(params);
    } catch (e) {
      if (e instanceof BotApiError && e.code === 400 && /message is not modified/i.test(e.description || '')) {
        return null;
      }
      throw e;
    }
  }

  return api.sendMessage({
    chat_id: target.chatId,
    text,
    parse_mode: 'HTML',
    link_preview_options: linkPreviewOptions,
    ...(target.replyToMessageId
      ? { reply_parameters: { message_id: target.replyToMessageId, allow_sending_without_reply: true } }
      : {}),
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function sendTyping(target) {
  if (target.mode === 'send' && target.chatId) {
    await api.sendChatAction({ chat_id: target.chatId, action: 'typing' }).catch(() => {});
  }
}

export async function showHome(target, user) {
  const [me, bookmarkCount] = await Promise.all([
    getBotInfo().catch(() => ({ id: 0, username: '', webAppUrl: '' })),
    target.isPrivate && user?.tgId ? countBookmarks(user.tgId).catch(() => 0) : 0,
  ]);
  const dailyRef = getDailyGitaRef();
  const text = formatWelcomeMessage(user?.firstName, me.username, { dailyRef, user, bookmarkCount });
  const markup = homeKeyboard({ isPrivate: target.isPrivate, webAppUrl: me.webAppUrl, dailyRef });
  return respond(target, text, markup);
}

export async function showHelp(target) {
  const me = await getBotInfo();
  const markup = homeKeyboard({
    isPrivate: target.isPrivate,
    webAppUrl: me.webAppUrl,
    dailyRef: getDailyGitaRef(),
  });
  return respond(target, formatHelpMessage(me.username), markup);
}

export async function showAbout(target) {
  const me = await getBotInfo();
  const markup = {
    inline_keyboard: [
      [
        { text: `📢 ${CREATOR_NAME}`, url: CREATOR_URL, style: 'primary' },
        { text: '💻 GitHub Repo', url: GITHUB_REPO_URL },
      ],
      [{ text: '🌐 Vedic Scriptures API', url: 'https://vedicscriptures.github.io/' }],
      ...(target.isPrivate && me.webAppUrl
        ? [[{ text: '📱 Open Mini App Reader', web_app: { url: me.webAppUrl }, style: 'success' }]]
        : []),
      [
        { text: '🧭 Commands', callback_data: cb('h:h') },
        { text: '🏠 Home', callback_data: cb('h:m') },
      ],
    ],
  };
  return respond(target, formatAboutMessage(me), markup);
}

export async function showAppLauncher(target) {
  const me = await getBotInfo();
  if (!target.isPrivate) {
    return respond(
      target,
      '📱 <b>Vedic Scriptures Mini App</b>\nOpen the interactive reader privately with the bot:',
      {
        inline_keyboard: [
          [
            {
              text: '📖 Launch Mini App',
              url: `https://t.me/${me.username || 'bot'}?start=home`,
              style: 'primary',
            },
          ],
        ],
      }
    );
  }
  return respond(
    target,
    '📱 <b>Vedic Scriptures Interactive Mini App</b>\n\nBrowse all 6 collections, switch across 22 Gita commentators, search verses instantly, and sync bookmarks.',
    {
      inline_keyboard: [
        [{ text: '📖 Open Scripture Reader', web_app: { url: me.webAppUrl }, style: 'primary' }],
        [{ text: '🏠 Home', callback_data: cb('h:m') }],
      ],
    }
  );
}

export async function showGitaChapters(target) {
  const me = await getBotInfo();
  const text = [
    '🕉 <b>Shreemad Bhagavad Gita — 18 Chapters</b>',
    'Select a chapter below to read its summary &amp; verses, or type e.g. <code>2.47</code> anytime.',
  ].join('\n');
  return respond(
    target,
    text,
    gitaChaptersKeyboard({ isPrivate: target.isPrivate, webAppUrl: me.webAppUrl })
  );
}

export async function showGitaChapter(target, user, chapter) {
  const chNum = Math.max(1, Math.min(18, Number(chapter) || 1));
  await sendTyping(target);
  const [me, chData] = await Promise.all([getBotInfo(), getGitaChapter(chNum)]);
  const text = formatGitaChapterCard(chData, user.langPref);
  return respond(
    target,
    text,
    gitaChapterDetailKeyboard(chNum, { isPrivate: target.isPrivate, webAppUrl: me.webAppUrl })
  );
}

export async function showGitaVerse(target, user, chapter, verse, opts = {}) {
  const ch = Math.max(1, Math.min(18, Number(chapter) || 1));
  const maxV = GITA_VERSE_COUNTS[ch - 1];
  const v = Math.max(1, Math.min(maxV + 1, Number(verse) || 1));
  const { showComment = false, commentPage = 0, isDaily = false } = opts;

  await sendTyping(target);
  const [me, slok, saved] = await Promise.all([
    getBotInfo(),
    getGitaSlok(ch, v),
    isBookmarked(user.tgId, 'bhagavad-gita', `${ch}/${v}`),
  ]);

  await recordHistory(user.tgId, {
    collection: 'bhagavad-gita',
    refKey: `${ch}/${v}`,
    title: `Gita ${ch}.${v}${GITA_CHAPTERS[ch - 1] ? ` · ${GITA_CHAPTERS[ch - 1].en}` : ''}`,
  });
  await bumpStat('gita_views');

  const card = formatGitaVerseCard(slok, {
    authorKey: user.gitaAuthor,
    langPref: user.langPref,
    showComment,
    commentPage,
    isDaily,
  });

  const markup = gitaVerseKeyboard(ch, v, {
    showComment,
    commentPage,
    totalCommentPages: card.totalCommentPages,
    hasComment: card.hasComment,
    isBookmarked: saved,
    copyText: card.copyText,
    isPrivate: target.isPrivate,
    webAppUrl: me.webAppUrl,
  });

  return respond(target, card.text, markup);
}

export async function showGitaAuthors(target, user, chapter, verse, page = 0) {
  const text = [
    `✍️ <b>Choose Bhagavad Gita Commentator / Translator</b>`,
    `Current selection: <code>${escapeHtml(user.gitaAuthor)}</code>`,
    `<i>Applies across all verses and saves to your profile.</i>`,
  ].join('\n');
  return respond(target, text, gitaAuthorsKeyboard(chapter, verse, page, user.gitaAuthor));
}

export async function showUpanishadsMenu(target, mode = 'principal', page = 0) {
  let works = PRINCIPAL_UPANISHADS;
  if (mode === 'all') {
    await sendTyping(target);
    works = await getUpanishadsList();
  }
  const text = [
    '🪷 <b>Upanishads — Muktika Canon (108 Works)</b>',
    mode === 'principal'
      ? 'Choose one of the Principal Upanishads or switch to <b>All 108 Works</b>:'
      : 'Browsing all <b>108 Upanishads</b> in canonical Muktika order:',
    '',
    '<i>Tip: Type any work &amp; number directly, e.g. <code>isha 1</code> or <code>katha 72</code>.</i>',
  ].join('\n');
  return respond(target, text, upanishadsMenuKeyboard(works, page, mode));
}

export async function showUpanishadWork(target, user, slug) {
  await sendTyping(target);
  const [me, meta] = await Promise.all([getBotInfo(), getUpanishadMeta(slug)]);
  const text = formatUpanishadWorkCard(meta);
  return respond(
    target,
    text,
    upanishadWorkKeyboard(meta, { isPrivate: target.isPrivate, webAppUrl: me.webAppUrl })
  );
}

export async function showUpanishadMantra(target, user, slug, number) {
  await sendTyping(target);
  const [me, meta] = await Promise.all([getBotInfo(), getUpanishadMeta(slug)]);
  const safeNum = Math.max(1, Math.min(meta.mantra_count, Number(number) || 1));
  const [record, saved] = await Promise.all([
    getUpanishadMantra(slug, safeNum),
    isBookmarked(user.tgId, 'upanishads', `${slug}/${safeNum}`),
  ]);

  await recordHistory(user.tgId, {
    collection: 'upanishads',
    refKey: `${slug}/${safeNum}`,
    title: `${meta.title} #${safeNum}`,
  });
  await bumpStat('upanishad_views');

  const card = formatUpanishadMantraCard(meta, record);
  const markup = upanishadMantraKeyboard(meta, safeNum, {
    isBookmarked: saved,
    copyText: card.copyText,
    isPrivate: target.isPrivate,
    webAppUrl: me.webAppUrl,
  });
  return respond(target, card.text, markup);
}

export async function showVedasMenu(target) {
  const me = await getBotInfo();
  const text = [
    '🔥 <b>The Four Vedas — Open Sanskrit Samhitas</b>',
    '',
    '• 🔥 <b>Rigveda</b> — 10 Mandalas · 1,028 Suktas · 10,552 Mantras (EN + HI)',
    '• 🪔 <b>Yajurveda</b> — Madhyandina · 40 Adhyayas · 1,975 Mantras',
    '• 🎶 <b>Samaveda</b> — Kauthuma · Purvarchika &amp; Uttararchika · 1,875 Mantras',
    '• 🌿 <b>Atharvaveda</b> — Shaunaka · 20 Kandas · 731 Suktas · 5,933 Mantras (EN + HI)',
  ].join('\n');
  return respond(target, text, vedasMenuKeyboard({ isPrivate: target.isPrivate, webAppUrl: me.webAppUrl }));
}

export async function showRigvedaMandalas(target) {
  return respond(
    target,
    '🔥 <b>Rigveda Samhita</b>\nSelect a Mandala (or type e.g. <code>rigveda 1.1.1</code> or <code>rv 10.129.1</code>):',
    rigvedaMandalasKeyboard()
  );
}

export async function showRigvedaMantra(target, user, mandala, sukta = 1, mantra = 1) {
  await sendTyping(target);
  const m = Math.max(1, Math.min(10, Number(mandala) || 1));
  const mMeta = RIGVEDA_MANDALAS[m - 1];
  const s = Math.max(1, Math.min(mMeta.suktas, Number(sukta) || 1));
  const mandalaIndex = await getRigvedaMandala(m).catch(() => null);
  const sEntry = mandalaIndex?.suktas?.find((x) => x.number === s);
  const maxM = sEntry?.mantra_count || 100;
  const n = Math.max(1, Math.min(maxM, Number(mantra) || 1));

  const [me, payload, saved] = await Promise.all([
    getBotInfo(),
    getRigvedaMantra(m, s, n),
    isBookmarked(user.tgId, 'rigveda', `${m}/${s}/${n}`),
  ]);

  await recordHistory(user.tgId, {
    collection: 'rigveda',
    refKey: `${m}/${s}/${n}`,
    title: `Rigveda ${m}.${s}.${n}`,
  });

  const card = formatVedaMantraCard('rigveda', payload, { langPref: user.langPref });
  const markup = vedaMantraKeyboard(
    'rigveda',
    { mandala: m, sukta: s, mantra: n, maxMantra: maxM, maxSukta: mMeta.suktas },
    { isBookmarked: saved, copyText: card.copyText, isPrivate: target.isPrivate, webAppUrl: me.webAppUrl }
  );
  return respond(target, card.text, markup);
}

export async function showYajurvedaChapters(target, page = 0) {
  return respond(
    target,
    '🪔 <b>Shukla Yajurveda (Madhyandina)</b>\nSelect an Adhyaya (1–40) or type e.g. <code>yajurveda 40.1</code>:',
    yajurvedaChaptersKeyboard(page)
  );
}

export async function showYajurvedaMantra(target, user, adhyaya, mantra = 1) {
  await sendTyping(target);
  const a = Math.max(1, Math.min(40, Number(adhyaya) || 1));
  const maxM = YAJURVEDA_CHAPTER_COUNTS[a - 1];
  const n = Math.max(1, Math.min(maxM, Number(mantra) || 1));

  const [me, payload, saved] = await Promise.all([
    getBotInfo(),
    getYajurvedaMantra(a, n),
    isBookmarked(user.tgId, 'yajurveda', `${a}/${n}`),
  ]);

  await recordHistory(user.tgId, {
    collection: 'yajurveda',
    refKey: `${a}/${n}`,
    title: `Yajurveda ${a}.${n}`,
  });

  const card = formatVedaMantraCard('yajurveda', payload, { langPref: user.langPref });
  const markup = vedaMantraKeyboard(
    'yajurveda',
    { adhyaya: a, mantra: n, maxMantra: maxM },
    { isBookmarked: saved, copyText: card.copyText, isPrivate: target.isPrivate, webAppUrl: me.webAppUrl }
  );
  return respond(target, card.text, markup);
}

export async function showSamavedaMenu(target) {
  return respond(
    target,
    '🎶 <b>Samaveda (Kauthuma Recension)</b>\n1,875 mantras across Purvarchika (1–650) and Uttararchika (651–1875).\nType e.g. <code>samaveda 651</code> or select an Archika:',
    samavedaMenuKeyboard()
  );
}

export async function showSamavedaMantra(target, user, number = 1) {
  await sendTyping(target);
  const n = Math.max(1, Math.min(1875, Number(number) || 1));

  const [me, payload, saved] = await Promise.all([
    getBotInfo(),
    getSamavedaMantra(n),
    isBookmarked(user.tgId, 'samaveda', `${n}`),
  ]);

  await recordHistory(user.tgId, {
    collection: 'samaveda',
    refKey: `${n}`,
    title: `Samaveda #${n}`,
  });

  const card = formatVedaMantraCard('samaveda', payload, { langPref: user.langPref });
  const markup = vedaMantraKeyboard(
    'samaveda',
    { number: n },
    { isBookmarked: saved, copyText: card.copyText, isPrivate: target.isPrivate, webAppUrl: me.webAppUrl }
  );
  return respond(target, card.text, markup);
}

export async function showAtharvavedaKandas(target) {
  return respond(
    target,
    '🌿 <b>Atharvaveda (Shaunaka Samhita)</b>\n20 Kandas · 731 Suktas · 5,933 Mantras (with Hindi &amp; English).\nSelect a Kanda or type e.g. <code>atharvaveda 12.1.1</code>:',
    atharvavedaKandasKeyboard()
  );
}

export async function showAtharvavedaMantra(target, user, kanda, sukta = 1, mantra = 1) {
  await sendTyping(target);
  const k = Math.max(1, Math.min(20, Number(kanda) || 1));
  const kMeta = ATHARVAVEDA_KANDAS[k - 1];
  const s = Math.max(1, Math.min(kMeta.suktas, Number(sukta) || 1));
  const kandaData = await getAtharvavedaKanda(k).catch(() => null);
  const suktaObj = kandaData?.suktas?.find((x) => x.number === s);
  const maxM = suktaObj?.mantras?.length || 50;
  const n = Math.max(1, Math.min(maxM, Number(mantra) || 1));

  const [me, payload, saved] = await Promise.all([
    getBotInfo(),
    getAtharvavedaMantra(k, s, n),
    isBookmarked(user.tgId, 'atharvaveda', `${k}/${s}/${n}`),
  ]);

  await recordHistory(user.tgId, {
    collection: 'atharvaveda',
    refKey: `${k}/${s}/${n}`,
    title: `Atharvaveda ${k}.${s}.${n}`,
  });

  const card = formatVedaMantraCard('atharvaveda', payload, { langPref: user.langPref });
  const markup = vedaMantraKeyboard(
    'atharvaveda',
    { kanda: k, sukta: s, mantra: n, maxMantra: maxM, maxSukta: kMeta.suktas },
    { isBookmarked: saved, copyText: card.copyText, isPrivate: target.isPrivate, webAppUrl: me.webAppUrl }
  );
  return respond(target, card.text, markup);
}

export async function runAndShowSearch(target, user, query, scope = 'all') {
  await sendTyping(target);
  await bumpStat('searches');
  const results = await searchScriptures(query, { scope, limit: 35 });
  const token = await saveSearchSession(query, results);
  const text = formatSearchResultsCard(query, results, 0);
  return respond(target, text, searchResultsKeyboard(token, results, 0));
}

export async function showSearchPage(target, token, page) {
  const session = await getSearchSession(token);
  if (!session) {
    return respond(target, '⌛ Search session expired. Please send a new query or use /search.', {
      inline_keyboard: [[{ text: '🏠 Home', callback_data: cb('h:m') }]],
    });
  }
  const text = formatSearchResultsCard(session.query, session.results, page);
  return respond(target, text, searchResultsKeyboard(token, session.results, page));
}

export async function openSearchItem(target, user, token, index) {
  const session = await getSearchSession(token);
  if (!session || !session.results[index]) {
    return respond(target, '⌛ Search session expired. Please run your search again.', {
      inline_keyboard: [[{ text: '🏠 Home', callback_data: cb('h:m') }]],
    });
  }
  const item = session.results[index];
  return openRef(target, user, item.collection, item.refKey);
}

export async function showBookmarks(target, user, page = 0) {
  const items = await listBookmarks(user.tgId);
  const text = items.length
    ? `🔖 <b>Your Saved Bookmarks (${items.length})</b>\nSelect any passage to jump straight back to it:`
    : '🔖 <b>No Bookmarks Yet</b>\nTap <b>Save</b> on any Bhagavad Gita slok, Upanishad mantra, or Veda hymn to save it here.';
  return respond(target, text, bookmarksKeyboard(items, page));
}

export async function openBookmark(target, user, bookmarkId) {
  const bm = await getBookmarkById(user.tgId, bookmarkId);
  if (!bm) {
    return respond(target, 'Bookmark not found.', {
      inline_keyboard: [[{ text: '🔖 Back to Bookmarks', callback_data: cb('b:l:0') }]],
    });
  }
  return openRef(target, user, bm.collection, bm.refKey);
}

export async function showSettings(target, user) {
  const me = await getBotInfo();
  const text = [
    '⚙️ <b>Your Preferences</b>',
    '',
    `• <b>Display Language:</b> ${user.langPref.toUpperCase()}`,
    `• <b>Gita Commentator:</b> <code>${escapeHtml(user.gitaAuthor)}</code>`,
    `• <b>Daily Gita Slok:</b> ${user.dailySub ? `Enabled (${String(user.dailyHourUtc).padStart(2, '0')}:00 UTC)` : 'Disabled'}`,
  ].join('\n');
  return respond(
    target,
    text,
    settingsKeyboard(user, { isPrivate: target.isPrivate, webAppUrl: me.webAppUrl })
  );
}

export async function showDailyVerse(target, user) {
  const daily = getDailyGitaRef();
  return showGitaVerse(target, user, daily.chapter, daily.verse, { isDaily: true });
}

export async function showRandomScripture(target, user, kind = '') {
  if (kind.startsWith('up')) {
    const pick = PRINCIPAL_UPANISHADS[Math.floor(Math.random() * PRINCIPAL_UPANISHADS.length)];
    const num = Math.floor(Math.random() * pick.count) + 1;
    return showUpanishadMantra(target, user, pick.id, num);
  }
  const { chapter, verse } = getRandomGitaRef();
  return showGitaVerse(target, user, chapter, verse);
}

export async function openRef(target, user, collection, refKey) {
  const parts = String(refKey || '').split('/').filter(Boolean);
  if (collection === 'bhagavad-gita' || collection === 'bg') {
    if (parts.length >= 2) return showGitaVerse(target, user, Number(parts[0]), Number(parts[1]));
    if (parts.length === 1 && /^\d+$/.test(parts[0])) return showGitaChapter(target, user, Number(parts[0]));
    return showGitaChapters(target);
  }
  if (collection === 'upanishads' || collection === 'up') {
    if (parts.length >= 2 && parts[0] !== 'index') return showUpanishadMantra(target, user, parts[0], Number(parts[1]));
    if (parts.length === 1 && parts[0] !== 'index') return showUpanishadWork(target, user, parts[0]);
    return showUpanishadsMenu(target);
  }
  if (collection === 'rigveda' || collection === 'rv') {
    if (parts.length >= 1 && /^\d+$/.test(parts[0])) {
      return showRigvedaMantra(target, user, Number(parts[0]), Number(parts[1] || 1), Number(parts[2] || 1));
    }
    return showRigvedaMandalas(target);
  }
  if (collection === 'yajurveda' || collection === 'yv') {
    if (parts.length >= 1 && /^\d+$/.test(parts[0])) {
      return showYajurvedaMantra(target, user, Number(parts[0]), Number(parts[1] || 1));
    }
    return showYajurvedaChapters(target);
  }
  if (collection === 'samaveda' || collection === 'sv') {
    if (parts.length >= 1) {
      const last = parts[parts.length - 1];
      if (/^\d+$/.test(last)) return showSamavedaMantra(target, user, Number(last));
      if (last === 'uttararchika') return showSamavedaMantra(target, user, 651);
      if (last === 'purvarchika') return showSamavedaMantra(target, user, 1);
    }
    return showSamavedaMenu(target);
  }
  if (collection === 'atharvaveda' || collection === 'av') {
    if (parts.length >= 1 && /^\d+$/.test(parts[0])) {
      return showAtharvavedaMantra(target, user, Number(parts[0]), Number(parts[1] || 1), Number(parts[2] || 1));
    }
    return showAtharvavedaKandas(target);
  }
  return showHome(target, user);
}

export async function dispatchParsedIntent(target, user, intent) {
  switch (intent.type) {
    case 'start': {
      const deep = parseStartPayload(intent.payload);
      if (deep.type === 'home') return showHome(target, user);
      try {
        return await dispatchParsedIntent(target, user, deep);
      } catch (deepErr) {
        if (deepErr instanceof BotApiError) throw deepErr;
        console.warn('Deep-link /start fallback to home:', deepErr?.message || deepErr);
        return showHome(target, user);
      }
    }
    case 'home':
      return showHome(target, user);
    case 'help':
      return showHelp(target);
    case 'about':
      return showAbout(target);
    case 'app':
      return showAppLauncher(target);
    case 'bookmarks':
      return showBookmarks(target, user, 0);
    case 'settings':
      return intent.sub === 'authors' || intent.sub === 'author'
        ? showGitaAuthors(target, user, 2, 47, 0)
        : showSettings(target, user);
    case 'daily':
      return showDailyVerse(target, user);
    case 'random':
      return showRandomScripture(target, user, intent.target);
    case 'gita_chapters':
      return showGitaChapters(target);
    case 'gita_chapter':
      return showGitaChapter(target, user, intent.chapter);
    case 'gita_verse':
      return showGitaVerse(target, user, intent.chapter, intent.verse);
    case 'upanishads_menu':
      return showUpanishadsMenu(target);
    case 'upanishad':
      return intent.number
        ? showUpanishadMantra(target, user, intent.slug, intent.number)
        : showUpanishadWork(target, user, intent.slug);
    case 'vedas_menu':
      return showVedasMenu(target);
    case 'rigveda_menu':
      return showRigvedaMandalas(target);
    case 'rigveda_mandala':
      return showRigvedaMantra(target, user, intent.mandala, 1, 1);
    case 'rigveda':
      return showRigvedaMantra(target, user, intent.mandala, intent.sukta, intent.mantra);
    case 'yajurveda_menu':
      return showYajurvedaChapters(target, 0);
    case 'yajurveda':
      return showYajurvedaMantra(target, user, intent.adhyaya, intent.mantra);
    case 'samaveda_menu':
      return showSamavedaMenu(target);
    case 'samaveda':
      return showSamavedaMantra(target, user, intent.number);
    case 'atharvaveda_menu':
      return showAtharvavedaKandas(target);
    case 'atharvaveda_kanda':
      return showAtharvavedaMantra(target, user, intent.kanda, 1, 1);
    case 'atharvaveda':
      return showAtharvavedaMantra(target, user, intent.kanda, intent.sukta, intent.mantra);
    case 'search_prompt':
      return respond(
        target,
        '🔍 <b>Search Scriptures</b>\nSend <code>/search karma</code>, or type any keyword or reference (<code>2.47</code>, <code>isha 1</code>, <code>rigveda 1.1.1</code>).',
        { inline_keyboard: [[{ text: '🔍 Try Inline Search', switch_inline_query_current_chat: 'karma' }]] }
      );
    case 'search':
      return runAndShowSearch(target, user, intent.query, intent.scope || 'all');
    case 'invalid_ref':
      return respond(target, `⚠️ ${escapeHtml(intent.message)}`);
    case 'unknown_command':
      return respond(
        target,
        `Unknown command <code>/${escapeHtml(intent.command)}</code>. Use /help to see all commands.`
      );
    default:
      return showHome(target, user);
  }
}
