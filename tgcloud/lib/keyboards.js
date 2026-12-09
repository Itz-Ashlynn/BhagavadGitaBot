import {
  GITA_AUTHORS,
  GITA_CHAPTERS,
  GITA_VERSE_COUNTS,
  PRINCIPAL_UPANISHADS,
  RIGVEDA_MANDALAS,
  ATHARVAVEDA_KANDAS,
  CREATOR_NAME,
  CREATOR_URL,
} from './constants.js';

const encoder = new TextEncoder();

/**
 * Telegram Bot API limits callback_data strictly to 1..64 UTF-8 bytes.
 */
export function cb(data) {
  const bytes = encoder.encode(data).length;
  if (bytes < 1 || bytes > 64) {
    throw new Error(`callback_data exceeds 64 bytes (${bytes}B): ${data}`);
  }
  return data;
}

export function homeKeyboard({ isPrivate = false, webAppUrl = '', dailyRef = { chapter: 2, verse: 47 } } = {}) {
  const rows = [
    [
      { text: '🕉 Bhagavad Gita', callback_data: cb('g:c'), style: 'primary' },
      { text: '🪷 108 Upanishads', callback_data: cb('u:p:0'), style: 'primary' },
    ],
    [
      { text: '🔥 Four Vedas', callback_data: cb('v:m') },
      { text: '🎲 Random Slok', callback_data: cb('r:g'), style: 'success' },
    ],
    [
      { text: '🔍 Search Scriptures', switch_inline_query_current_chat: '' },
      { text: `☀️ Daily (${dailyRef.chapter}.${dailyRef.verse})`, callback_data: cb('d:v') },
    ],
    [
      { text: '🔖 Bookmarks', callback_data: cb('b:l:0') },
      { text: '⚙️ Settings', callback_data: cb('s:m') },
    ],
  ];
  if (isPrivate && webAppUrl) {
    rows.push([{ text: '📱 Open Interactive Mini App Reader', web_app: { url: webAppUrl }, style: 'primary' }]);
  }
  rows.push([
    { text: `📢 ${CREATOR_NAME}`, url: CREATOR_URL },
    { text: 'ℹ️ About & Help', callback_data: cb('h:a') },
  ]);
  return { inline_keyboard: rows };
}

export function gitaChaptersKeyboard({ isPrivate = false, webAppUrl = '' } = {}) {
  const rows = [];
  for (let i = 0; i < GITA_CHAPTERS.length; i += 3) {
    rows.push(
      GITA_CHAPTERS.slice(i, i + 3).map((ch) => ({
        text: `${ch.n}. ${ch.en.split(' ')[0]} (${ch.verses})`,
        callback_data: cb(`g:h:${ch.n}`),
      }))
    );
  }
  const bottom = [
    { text: '🎲 Random Verse', callback_data: cb('r:g'), style: 'success' },
    { text: '🏠 Home', callback_data: cb('h:m') },
  ];
  if (isPrivate && webAppUrl) {
    bottom.push({ text: '📱 Mini App', web_app: { url: `${webAppUrl}?col=bhagavad-gita` }, style: 'primary' });
  }
  rows.push(bottom);
  return { inline_keyboard: rows };
}

export function gitaChapterDetailKeyboard(chapter, { isPrivate = false, webAppUrl = '' } = {}) {
  const maxV = GITA_VERSE_COUNTS[chapter - 1] || 1;
  const rows = [
    [
      { text: `📖 Read ${chapter}.1`, callback_data: cb(`g:v:${chapter}:1:0`), style: 'primary' },
      { text: `📜 Colophon (${maxV + 1})`, callback_data: cb(`g:v:${chapter}:${maxV + 1}:0`) },
    ],
    [
      { text: '⬅️ Prev Ch', callback_data: cb(`g:h:${chapter > 1 ? chapter - 1 : 18}`) },
      { text: '📚 All Chapters', callback_data: cb('g:c') },
      { text: 'Next Ch ➡️', callback_data: cb(`g:h:${chapter < 18 ? chapter + 1 : 1}`) },
    ],
  ];
  if (isPrivate && webAppUrl) {
    rows.push([{ text: '📱 Read Chapter in Mini App', web_app: { url: `${webAppUrl}?col=bhagavad-gita&ref=${chapter}/1` } }]);
  }
  return { inline_keyboard: rows };
}

export function gitaVerseKeyboard(chapter, verse, opts = {}) {
  const {
    showComment = false,
    commentPage = 0,
    totalCommentPages = 0,
    hasComment = false,
    isBookmarked = false,
    copyText = '',
    isPrivate = false,
    webAppUrl = '',
  } = opts;

  const commFlag = showComment ? 1 : 0;
  const rows = [
    [
      { text: '⬅️ Prev', callback_data: cb(`g:s:${chapter}:${verse}:-1:${commFlag}`) },
      { text: `📖 Ch ${chapter}`, callback_data: cb(`g:h:${chapter}`) },
      { text: 'Next ➡️', callback_data: cb(`g:s:${chapter}:${verse}:1:${commFlag}`) },
    ],
  ];

  const secondRow = [];
  if (hasComment) {
    secondRow.push({
      text: showComment ? '🔽 Hide Commentary' : '📖 Commentary',
      callback_data: cb(`g:v:${chapter}:${verse}:${showComment ? 0 : 1}:0`),
      style: showComment ? 'primary' : undefined,
    });
  }
  secondRow.push({ text: '✍️ Author', callback_data: cb(`g:a:${chapter}:${verse}:0`) });
  secondRow.push({ text: '🌐 Lang', callback_data: cb(`g:l:${chapter}:${verse}:${commFlag}`) });
  rows.push(secondRow);

  if (showComment && totalCommentPages > 1) {
    const prevP = commentPage > 0 ? commentPage - 1 : totalCommentPages - 1;
    const nextP = commentPage + 1 < totalCommentPages ? commentPage + 1 : 0;
    rows.push([
      { text: '◀️ Note Prev', callback_data: cb(`g:v:${chapter}:${verse}:1:${prevP}`) },
      { text: `Page ${commentPage + 1}/${totalCommentPages}`, disabled: {} },
      { text: 'Note Next ▶️', callback_data: cb(`g:v:${chapter}:${verse}:1:${nextP}`) },
    ]);
  }

  const thirdRow = [
    {
      text: isBookmarked ? '✅ Saved' : '🔖 Save',
      callback_data: cb(`b:t:bg:${chapter}/${verse}`),
      style: isBookmarked ? 'success' : undefined,
    },
  ];
  if (copyText) {
    thirdRow.push({ text: '📋 Copy', copy_text: { text: copyText } });
  }
  thirdRow.push({
    text: '📤 Share',
    switch_inline_query_current_chat: `bg ${chapter}.${verse}`,
  });
  rows.push(thirdRow);

  const navRow = [
    { text: '🎲 Random', callback_data: cb('r:g') },
    { text: '🏠 Home', callback_data: cb('h:m') },
  ];
  if (isPrivate && webAppUrl) {
    navRow.push({
      text: '📱 App',
      web_app: { url: `${webAppUrl}?col=bhagavad-gita&ref=${chapter}/${verse}` },
      style: 'primary',
    });
  }
  rows.push(navRow);

  return { inline_keyboard: rows };
}

export function gitaAuthorsKeyboard(chapter, verse, page = 0, currentAuthor = 'siva') {
  const pageSize = 8;
  const totalPages = Math.ceil(GITA_AUTHORS.length / pageSize);
  const safePage = Math.max(0, Math.min(totalPages - 1, page));
  const slice = GITA_AUTHORS.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const rows = [];
  for (let i = 0; i < slice.length; i += 2) {
    rows.push(
      slice.slice(i, i + 2).map((a) => ({
        text: `${a.key === currentAuthor ? '✅ ' : ''}${a.name}`,
        callback_data: cb(`g:sa:${chapter}:${verse}:${a.key}`),
        style: a.key === currentAuthor ? 'success' : undefined,
      }))
    );
  }
  rows.push([
    { text: '◀️', callback_data: cb(`g:a:${chapter}:${verse}:${safePage > 0 ? safePage - 1 : totalPages - 1}`) },
    { text: `${safePage + 1}/${totalPages}`, disabled: {} },
    { text: '▶️', callback_data: cb(`g:a:${chapter}:${verse}:${safePage + 1 < totalPages ? safePage + 1 : 0}`) },
    { text: '↩️ Back', callback_data: cb(`g:v:${chapter}:${verse}:1:0`) },
  ]);
  return { inline_keyboard: rows };
}

export function upanishadsMenuKeyboard(works = PRINCIPAL_UPANISHADS, page = 0, mode = 'principal') {
  const rows = [
    [
      {
        text: mode === 'principal' ? '⭐ Principal 12' : 'Principal 12',
        callback_data: cb('u:p:0'),
        style: mode === 'principal' ? 'primary' : undefined,
      },
      {
        text: mode === 'all' ? '📚 All 108' : 'All 108 Works',
        callback_data: cb('u:all:0'),
        style: mode === 'all' ? 'primary' : undefined,
      },
    ],
  ];

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(works.length / pageSize));
  const safePage = Math.max(0, Math.min(totalPages - 1, page));
  const slice = works.slice(safePage * pageSize, (safePage + 1) * pageSize);

  for (let i = 0; i < slice.length; i += 2) {
    rows.push(
      slice.slice(i, i + 2).map((w) => ({
        text: `${w.title.replace(/ Upanishad$/i, '')} (${w.mantra_count ?? w.count})`,
        callback_data: cb(`u:w:${w.id}`),
      }))
    );
  }

  if (totalPages > 1) {
    rows.push([
      { text: '◀️ Prev', callback_data: cb(`u:all:${safePage > 0 ? safePage - 1 : totalPages - 1}`) },
      { text: `Page ${safePage + 1}/${totalPages}`, disabled: {} },
      { text: 'Next ▶️', callback_data: cb(`u:all:${safePage + 1 < totalPages ? safePage + 1 : 0}`) },
    ]);
  }

  rows.push([
    { text: '🎲 Random Mantra', callback_data: cb('r:u'), style: 'success' },
    { text: '🏠 Home', callback_data: cb('h:m') },
  ]);
  return { inline_keyboard: rows };
}

export function upanishadWorkKeyboard(meta, { isPrivate = false, webAppUrl = '' } = {}) {
  const slug = meta.id;
  const rows = [
    [
      { text: '📖 Read Mantra 1', callback_data: cb(`u:m:${slug}:1`), style: 'primary' },
      { text: `🔚 Record ${meta.mantra_count}`, callback_data: cb(`u:m:${slug}:${meta.mantra_count}`) },
    ],
    [
      { text: '🪷 All Upanishads', callback_data: cb('u:p:0') },
      { text: '🏠 Home', callback_data: cb('h:m') },
    ],
  ];
  if (isPrivate && webAppUrl) {
    rows.push([{ text: '📱 Open in Mini App', web_app: { url: `${webAppUrl}?col=upanishads&ref=${slug}/1` } }]);
  }
  return { inline_keyboard: rows };
}

export function upanishadMantraKeyboard(meta, number, opts = {}) {
  const { isBookmarked = false, copyText = '', isPrivate = false, webAppUrl = '' } = opts;
  const slug = meta.id;
  const max = meta.mantra_count;
  const prev = number > 1 ? number - 1 : max;
  const next = number < max ? number + 1 : 1;

  const rows = [
    [
      { text: '⬅️ Prev', callback_data: cb(`u:m:${slug}:${prev}`) },
      { text: `🪷 ${number}/${max}`, callback_data: cb(`u:w:${slug}`) },
      { text: 'Next ➡️', callback_data: cb(`u:m:${slug}:${next}`) },
    ],
    [
      {
        text: isBookmarked ? '✅ Saved' : '🔖 Save',
        callback_data: cb(`b:t:up:${slug}/${number}`),
        style: isBookmarked ? 'success' : undefined,
      },
      ...(copyText ? [{ text: '📋 Copy', copy_text: { text: copyText } }] : []),
      { text: '📤 Share', switch_inline_query_current_chat: `${slug} ${number}` },
    ],
    [
      { text: '🪷 Upanishads', callback_data: cb('u:p:0') },
      { text: '🏠 Home', callback_data: cb('h:m') },
      ...(isPrivate && webAppUrl
        ? [{ text: '📱 App', web_app: { url: `${webAppUrl}?col=upanishads&ref=${slug}/${number}` }, style: 'primary' }]
        : []),
    ],
  ];
  return { inline_keyboard: rows };
}

export function vedasMenuKeyboard({ isPrivate = false, webAppUrl = '' } = {}) {
  const rows = [
    [
      { text: '🔥 Rigveda (10 Mandalas)', callback_data: cb('rv:m'), style: 'primary' },
      { text: '🪔 Yajurveda (40 Adhyayas)', callback_data: cb('yv:m:0'), style: 'primary' },
    ],
    [
      { text: '🎶 Samaveda (1,875)', callback_data: cb('sv:m') },
      { text: '🌿 Atharvaveda (20 Kandas)', callback_data: cb('av:m') },
    ],
    [
      { text: '🔍 Search Mantras', switch_inline_query_current_chat: 'agni' },
      { text: '🏠 Home', callback_data: cb('h:m') },
    ],
  ];
  if (isPrivate && webAppUrl) {
    rows.push([{ text: '📱 Browse Vedas in Mini App', web_app: { url: `${webAppUrl}?col=rigveda` } }]);
  }
  return { inline_keyboard: rows };
}

export function rigvedaMandalasKeyboard() {
  const rows = [];
  for (let i = 0; i < RIGVEDA_MANDALAS.length; i += 2) {
    rows.push(
      RIGVEDA_MANDALAS.slice(i, i + 2).map((m) => ({
        text: `Mandala ${m.number} (${m.suktas} suktas)`,
        callback_data: cb(`rv:s:${m.number}:1:1`),
      }))
    );
  }
  rows.push([
    { text: '🔥 Vedas Hub', callback_data: cb('v:m') },
    { text: '🏠 Home', callback_data: cb('h:m') },
  ]);
  return { inline_keyboard: rows };
}

export function yajurvedaChaptersKeyboard(page = 0) {
  const pageSize = 10;
  const start = page * pageSize + 1;
  const end = Math.min(40, start + pageSize - 1);
  const rows = [];
  for (let i = start; i <= end; i += 2) {
    const pair = [{ text: `Adhyaya ${i}`, callback_data: cb(`yv:v:${i}:1`) }];
    if (i + 1 <= end) pair.push({ text: `Adhyaya ${i + 1}`, callback_data: cb(`yv:v:${i + 1}:1`) });
    rows.push(pair);
  }
  rows.push([
    { text: '◀️', callback_data: cb(`yv:m:${page > 0 ? page - 1 : 3}`) },
    { text: `Page ${page + 1}/4`, disabled: {} },
    { text: '▶️', callback_data: cb(`yv:m:${page < 3 ? page + 1 : 0}`) },
  ]);
  rows.push([
    { text: '🔥 Vedas Hub', callback_data: cb('v:m') },
    { text: '🏠 Home', callback_data: cb('h:m') },
  ]);
  return { inline_keyboard: rows };
}

export function samavedaMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '🎶 Purvarchika (1–650)', callback_data: cb('sv:v:1'), style: 'primary' },
        { text: '🎶 Uttararchika (651–1875)', callback_data: cb('sv:v:651'), style: 'primary' },
      ],
      [
        { text: '🔥 Vedas Hub', callback_data: cb('v:m') },
        { text: '🏠 Home', callback_data: cb('h:m') },
      ],
    ],
  };
}

export function atharvavedaKandasKeyboard() {
  const rows = [];
  for (let i = 0; i < ATHARVAVEDA_KANDAS.length; i += 4) {
    rows.push(
      ATHARVAVEDA_KANDAS.slice(i, i + 4).map((k) => ({
        text: `Kanda ${k.number}`,
        callback_data: cb(`av:s:${k.number}:1:1`),
      }))
    );
  }
  rows.push([
    { text: '🔥 Vedas Hub', callback_data: cb('v:m') },
    { text: '🏠 Home', callback_data: cb('h:m') },
  ]);
  return { inline_keyboard: rows };
}

export function vedaMantraKeyboard(collection, ref, opts = {}) {
  const { isBookmarked = false, copyText = '', isPrivate = false, webAppUrl = '' } = opts;
  let prevCb = '';
  let nextCb = '';
  let refKey = '';
  let shareQ = '';
  let menuCb = 'v:m';

  if (collection === 'rigveda') {
    const { mandala, sukta, mantra, maxMantra, maxSukta } = ref;
    const prevM = mantra > 1 ? mantra - 1 : mantra;
    const nextM = mantra < maxMantra ? mantra + 1 : 1;
    const nextS = mantra < maxMantra ? sukta : (sukta < maxSukta ? sukta + 1 : 1);
    prevCb = cb(`rv:s:${mandala}:${sukta}:${prevM}`);
    nextCb = cb(`rv:s:${mandala}:${nextS}:${nextM}`);
    refKey = `${mandala}/${sukta}/${mantra}`;
    shareQ = `rigveda ${mandala}.${sukta}.${mantra}`;
    menuCb = 'rv:m';
  } else if (collection === 'yajurveda') {
    const { adhyaya, mantra, maxMantra } = ref;
    const prevM = mantra > 1 ? mantra - 1 : maxMantra;
    const nextM = mantra < maxMantra ? mantra + 1 : 1;
    prevCb = cb(`yv:v:${adhyaya}:${prevM}`);
    nextCb = cb(`yv:v:${adhyaya}:${nextM}`);
    refKey = `${adhyaya}/${mantra}`;
    shareQ = `yajurveda ${adhyaya}.${mantra}`;
    menuCb = `yv:m:${Math.floor((adhyaya - 1) / 10)}`;
  } else if (collection === 'samaveda') {
    const { number } = ref;
    const prevN = number > 1 ? number - 1 : 1875;
    const nextN = number < 1875 ? number + 1 : 1;
    prevCb = cb(`sv:v:${prevN}`);
    nextCb = cb(`sv:v:${nextN}`);
    refKey = `${number}`;
    shareQ = `samaveda ${number}`;
    menuCb = 'sv:m';
  } else if (collection === 'atharvaveda') {
    const { kanda, sukta, mantra, maxMantra, maxSukta } = ref;
    const prevM = mantra > 1 ? mantra - 1 : mantra;
    const nextM = mantra < maxMantra ? mantra + 1 : 1;
    const nextS = mantra < maxMantra ? sukta : (sukta < maxSukta ? sukta + 1 : 1);
    prevCb = cb(`av:s:${kanda}:${sukta}:${prevM}`);
    nextCb = cb(`av:s:${kanda}:${nextS}:${nextM}`);
    refKey = `${kanda}/${sukta}/${mantra}`;
    shareQ = `atharvaveda ${kanda}.${sukta}.${mantra}`;
    menuCb = 'av:m';
  }

  const colPrefix = collection === 'rigveda' ? 'rv' : collection === 'yajurveda' ? 'yv' : collection === 'samaveda' ? 'sv' : 'av';
  const rows = [
    [
      { text: '⬅️ Prev', callback_data: prevCb },
      { text: '📚 Index', callback_data: cb(menuCb) },
      { text: 'Next ➡️', callback_data: nextCb },
    ],
    [
      {
        text: isBookmarked ? '✅ Saved' : '🔖 Save',
        callback_data: cb(`b:t:${colPrefix}:${refKey}`),
        style: isBookmarked ? 'success' : undefined,
      },
      ...(copyText ? [{ text: '📋 Copy', copy_text: { text: copyText } }] : []),
      { text: '📤 Share', switch_inline_query_current_chat: shareQ },
    ],
    [
      { text: '🔥 Vedas Hub', callback_data: cb('v:m') },
      { text: '🏠 Home', callback_data: cb('h:m') },
      ...(isPrivate && webAppUrl
        ? [{ text: '📱 App', web_app: { url: `${webAppUrl}?col=${collection}&ref=${refKey}` }, style: 'primary' }]
        : []),
    ],
  ];
  return { inline_keyboard: rows };
}

export function searchResultsKeyboard(token, results, page = 0, pageSize = 5) {
  const totalPages = Math.max(1, Math.ceil(results.length / pageSize));
  const safePage = Math.max(0, Math.min(totalPages - 1, page));
  const slice = results.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const rows = [];
  if (slice.length) {
    rows.push(
      slice.map((item, idx) => ({
        text: `Open #${safePage * pageSize + idx + 1}`,
        callback_data: cb(`sr:o:${token}:${safePage * pageSize + idx}`),
        style: idx === 0 ? 'primary' : undefined,
      }))
    );
  }
  if (totalPages > 1) {
    rows.push([
      { text: '◀️ Prev', callback_data: cb(`sr:p:${token}:${safePage > 0 ? safePage - 1 : totalPages - 1}`) },
      { text: `${safePage + 1}/${totalPages}`, disabled: {} },
      { text: 'Next ▶️', callback_data: cb(`sr:p:${token}:${safePage + 1 < totalPages ? safePage + 1 : 0}`) },
    ]);
  }
  rows.push([
    { text: '🔍 Inline Search', switch_inline_query_current_chat: '' },
    { text: '🏠 Home', callback_data: cb('h:m') },
  ]);
  return { inline_keyboard: rows };
}

export function settingsKeyboard(user, { isPrivate = false, webAppUrl = '' } = {}) {
  const langLabel = user.langPref === 'en' ? '🇬🇧 English' : user.langPref === 'hi' ? '🇮🇳 Hindi' : '🌐 Both (EN+HI)';
  const dailyLabel = user.dailySub ? `☀️ Daily Slok: ON (${String(user.dailyHourUtc).padStart(2, '0')}:00 UTC)` : '☀️ Daily Slok: OFF';
  const rows = [
    [
      { text: `Language: ${langLabel}`, callback_data: cb('s:lang'), style: 'primary' },
    ],
    [
      { text: `✍️ Commentator: ${user.gitaAuthor}`, callback_data: cb('g:a:2:47:0') },
    ],
    [
      { text: dailyLabel, callback_data: cb('d:t'), style: user.dailySub ? 'success' : undefined },
    ],
    [
      { text: '🕒 02:00 UTC (07:30 IST)', callback_data: cb('s:hr:2') },
      { text: '🕒 06:00 UTC', callback_data: cb('s:hr:6') },
      { text: '🕒 14:00 UTC', callback_data: cb('s:hr:14') },
    ],
    [
      { text: '🏠 Home', callback_data: cb('h:m') },
    ],
  ];
  if (isPrivate && webAppUrl) {
    rows[rows.length - 1].push({ text: '📱 Mini App Settings', web_app: { url: `${webAppUrl}#saved` } });
  }
  return { inline_keyboard: rows };
}

export function bookmarksKeyboard(items, page = 0, pageSize = 6) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.max(0, Math.min(totalPages - 1, page));
  const slice = items.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const rows = slice.map((bm) => [
    { text: `📖 ${bm.title}`.slice(0, 40), callback_data: cb(`b:o:${bm.id}`) },
    { text: '🗑', callback_data: cb(`b:d:${bm.id}:${safePage}`), style: 'danger' },
  ]);

  if (totalPages > 1) {
    rows.push([
      { text: '◀️ Prev', callback_data: cb(`b:l:${safePage > 0 ? safePage - 1 : totalPages - 1}`) },
      { text: `${safePage + 1}/${totalPages}`, disabled: {} },
      { text: 'Next ▶️', callback_data: cb(`b:l:${safePage + 1 < totalPages ? safePage + 1 : 0}`) },
    ]);
  }
  rows.push([{ text: '🏠 Home', callback_data: cb('h:m') }]);
  return { inline_keyboard: rows };
}
