import {
  GITA_AUTHOR_MAP,
  GITA_CHAPTERS,
  COLLECTIONS,
  GITHUB_REPO_URL,
  CREATOR_NAME,
  CREATOR_URL,
} from './constants.js';

const TELEGRAM_TEXT_LIMIT = 4096;
const COPY_TEXT_LIMIT = 256;

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function truncate(str, max) {
  const s = String(str ?? '').trim();
  if (s.length <= max) return s;
  if (max <= 1) return s.slice(0, max);
  const sliced = s.slice(0, max - 1);
  const lastBreak = Math.max(sliced.lastIndexOf('\n'), sliced.lastIndexOf(' '));
  const cut = lastBreak > max * 0.6 ? sliced.slice(0, lastBreak) : sliced;
  return `${cut.trimEnd()}…`;
}

export function clampCopyText(str) {
  return truncate(String(str || '').replace(/\s+/g, ' ').trim(), COPY_TEXT_LIMIT);
}

export function isRealComment(text) {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  return !/did not comment on this sloka/i.test(trimmed);
}

/**
 * Pick the best available translation & commentary for a Gita verse.
 */
export function extractGitaExposition(slok, authorKey = 'siva', langPref = 'both') {
  const preferred = GITA_AUTHOR_MAP[authorKey] ? authorKey : 'siva';
  const entry = slok[preferred];
  const siva = slok.siva;
  const tej = slok.tej;
  const prabhu = slok.prabhu;

  let enText = '';
  let enAuthor = '';
  let hiText = '';
  let hiAuthor = '';
  let commentText = '';
  let commentAuthor = '';

  if (entry && typeof entry === 'object') {
    if (isRealComment(entry.et)) {
      enText = entry.et.trim();
      enAuthor = entry.author;
    }
    if (isRealComment(entry.ht)) {
      hiText = entry.ht.trim();
      hiAuthor = entry.author;
    }
    const rawComm = isRealComment(entry.ec)
      ? entry.ec
      : isRealComment(entry.hc)
        ? entry.hc
        : isRealComment(entry.sc)
          ? entry.sc
          : '';
    if (rawComm) {
      commentText = rawComm.trim();
      commentAuthor = entry.author;
    }
  }

  // Fallback translations so user always gets readable EN/HI when available
  if (!enText) {
    for (const k of ['siva', 'gambir', 'prabhu', 'purohit', 'adi', 'san']) {
      if (isRealComment(slok[k]?.et)) {
        enText = slok[k].et.trim();
        enAuthor = slok[k].author;
        break;
      }
    }
  }
  if (!hiText) {
    for (const k of ['tej', 'rams', 'sankar']) {
      if (isRealComment(slok[k]?.ht)) {
        hiText = slok[k].ht.trim();
        hiAuthor = slok[k].author;
        break;
      }
    }
  }
  if (!commentText && (preferred === 'siva' || preferred === 'prabhu')) {
    const fallbackComm = siva?.ec || prabhu?.ec || tej?.ht;
    if (isRealComment(fallbackComm)) {
      commentText = fallbackComm.trim();
      commentAuthor = siva?.ec ? siva.author : prabhu?.ec ? prabhu.author : tej?.author || '';
    }
  }

  return {
    preferredAuthor: GITA_AUTHOR_MAP[preferred]?.name || preferred,
    enText: langPref === 'hi' ? '' : enText,
    enAuthor,
    hiText: langPref === 'en' ? '' : hiText,
    hiAuthor,
    commentText,
    commentAuthor,
  };
}

export function formatWelcomeMessage(firstName, botUsername, opts = {}) {
  const { dailyRef, user, bookmarkCount = 0 } = opts;
  const name = escapeHtml(firstName || 'Seeker');
  const handle = botUsername ? `@${escapeHtml(botUsername)}` : 'Inline Search';
  const dailyBadge = dailyRef ? `<code>BG ${dailyRef.chapter}.${dailyRef.verse}</code>` : '<code>BG 2.47</code>';
  const authorName = user?.gitaAuthor ? GITA_AUTHOR_MAP[user.gitaAuthor]?.name || user.gitaAuthor : 'Swami Sivananda';
  const langLabel = user?.langPref ? user.langPref.toUpperCase() : 'BOTH';
  const dailyState = user?.dailySub ? `Active (${String(user.dailyHourUtc ?? 2).padStart(2, '0')}:00 UTC)` : 'Paused';

  return [
    `🙏 <b>Namaste, ${name}!</b>`,
    `Welcome to the <b>Vedic Scriptures Bot</b> — an open Sanskrit scripture reader powered by <a href="https://vedicscriptures.github.io/">Vedic Scriptures API</a> on <b>Telegram Serverless</b>.`,
    '',
    '<b>Explore Six Open Collections:</b>',
    `• ${COLLECTIONS['bhagavad-gita'].emoji} <b>Bhagavad Gita</b> — 18 chapters · 701 verses · 22 commentators`,
    `• ${COLLECTIONS.upanishads.emoji} <b>Upanishads</b> — All 108 works in Muktika order (8,328 records)`,
    `• ${COLLECTIONS.rigveda.emoji} <b>Rigveda</b> — 10 mandalas · 10,552 mantras`,
    `• ${COLLECTIONS.yajurveda.emoji} <b>Yajurveda</b> — Madhyandina · 1,975 mantras`,
    `• ${COLLECTIONS.samaveda.emoji} <b>Samaveda</b> — Kauthuma · 1,875 mantras`,
    `• ${COLLECTIONS.atharvaveda.emoji} <b>Atharvaveda</b> — Shaunaka · 5,933 mantras`,
    '',
    '<b>Instant Lookup &amp; Search:</b>',
    `• Type any verse reference: <code>2.47</code>, <code>isha 1</code>, <code>rigveda 1.1.1</code>, <code>yajurveda 40.1</code>`,
    `• Type any keyword: <code>karma</code>, <code>dharma</code>, <code>peace</code>, or inline <code>${handle} karma</code>`,
    `• Today’s Daily Slok: ${dailyBadge} · Saved: <b>${bookmarkCount}</b>`,
    user ? `• Profile: <b>${langLabel}</b> · <i>${escapeHtml(authorName)}</i> · Daily: <b>${dailyState}</b>` : '',
    '',
    `✨ <b>Creator:</b> <a href="${CREATOR_URL}">${CREATOR_NAME}</a> · <a href="${GITHUB_REPO_URL}">GitHub Source</a>`,
  ]
    .filter((line) => line !== '')
    .join('\n');
}

export function formatHelpMessage(botUsername) {
  const handle = botUsername ? `@${escapeHtml(botUsername)}` : '@BhagavadGitaBot';
  return [
    '🧭 <b>Command &amp; Search Guide</b>',
    '',
    '<b>Bhagavad Gita</b>',
    '• /gita — Browse all 18 chapters',
    '• /gita <code>2 47</code> or /slok <code>2 47</code> — Read a specific verse',
    '• /random — Random Bhagavad Gita slok',
    '• /daily — Subscribe or preview Daily Slok',
    '',
    '<b>Upanishads &amp; Four Vedas</b>',
    '• /upanishads — Browse all 108 Upanishads (or <code>/up isha 1</code>)',
    '• /vedas — Browse Rigveda, Yajurveda, Samaveda &amp; Atharvaveda',
    '• /rigveda <code>1 1 1</code> · /yajurveda <code>40 1</code> · /samaveda <code>651</code> · /atharvaveda <code>1 1 1</code>',
    '',
    '<b>Search, Library &amp; Personalization</b>',
    '• /search <code>karma</code> — Search verses, commentaries, Upanishads &amp; Vedas',
    '• /bookmarks — View your saved verses',
    '• /settings or /authors — Language, Gita commentator &amp; daily reminder hour',
    '• /app — Launch the interactive Mini App Reader',
    '• /about — Credits, architecture &amp; source links',
    '',
    `💡 <b>Tip:</b> You can also just type <code>2.47</code>, <code>isha 1</code>, <code>karma</code>, or use inline search <code>${handle} 2.47</code> in any chat.`,
  ].join('\n');
}

export function formatAboutMessage(botInfo = {}) {
  const username = botInfo.username ? `@${escapeHtml(botInfo.username)}` : 'this bot';
  return [
    '🪷 <b>About Vedic Scriptures Bot</b>',
    '',
    `${username} brings classical Sanskrit scriptures into Telegram with instant reference lookup, full-text search, 22 Bhagavad Gita commentaries, cloud bookmarks, daily verse delivery, inline sharing, and an integrated Mini App reader.`,
    '',
    '<b>Platform &amp; Credits:</b>',
    `• <b>Creator:</b> <a href="${CREATOR_URL}">${CREATOR_NAME}</a> (@Ashlynn_Repository)`,
    '• <b>Runtime:</b> Telegram Serverless (<code>tgcloud</code>) + Telegram Bot API 10.5',
    '• <b>Scripture API:</b> <a href="https://vedicscriptures.github.io/">vedicscriptures.github.io</a> (free open JSON APIs)',
    `• <b>Source Code:</b> <a href="${GITHUB_REPO_URL}">GitHub · Itz-Ashlynn/BhagavadGitaBot</a>`,
    '',
    'Developed with devotion 🙏 Hare Krishna!',
  ].join('\n');
}

export function formatGitaChapterCard(chapterData, langPref = 'both') {
  const num = chapterData.chapter_number;
  const fallback = GITA_CHAPTERS[num - 1];
  const sa = escapeHtml(chapterData.name || fallback?.sa || '');
  const title = escapeHtml(chapterData.translation || fallback?.en || '');
  const iast = escapeHtml(chapterData.name_iast || chapterData.transliteration || '');
  const meaningEn = escapeHtml(chapterData.meaning?.en || fallback?.meaning || '');
  const meaningHi = escapeHtml(chapterData.meaning?.hi || '');
  const summaryEn = escapeHtml(chapterData.summary?.en || '');
  const summaryHi = escapeHtml(chapterData.summary?.hi || '');

  const lines = [
    `🕉 <b>Bhagavad Gita · Chapter ${num}</b>`,
    `<b>${sa}</b> — ${title}`,
    iast ? `<i>${iast}</i>` : '',
    `📖 <b>Verses:</b> ${chapterData.verses_count || fallback?.verses || '?'}`,
  ].filter(Boolean);

  if (langPref !== 'hi' && meaningEn) {
    lines.push(`✨ <b>Theme:</b> ${meaningEn}`);
  }
  if (langPref !== 'en' && meaningHi) {
    lines.push(`✨ <b>विषय:</b> ${meaningHi}`);
  }
  if (langPref !== 'hi' && summaryEn) {
    lines.push('', `<blockquote expandable><b>Summary (English)</b>\n${truncate(summaryEn, 1300)}</blockquote>`);
  }
  if (langPref !== 'en' && summaryHi) {
    lines.push('', `<blockquote expandable><b>सारांश (हिंदी)</b>\n${truncate(summaryHi, 1300)}</blockquote>`);
  }

  return truncate(lines.join('\n'), TELEGRAM_TEXT_LIMIT);
}

export function formatGitaVerseCard(slok, opts = {}) {
  const {
    authorKey = 'siva',
    langPref = 'both',
    showComment = false,
    commentPage = 0,
    isDaily = false,
  } = opts;

  const ch = slok.chapter;
  const v = slok.verse;
  const chMeta = GITA_CHAPTERS[ch - 1];
  const isColophon = chMeta && v > chMeta.verses;
  const headerPrefix = isDaily ? '☀️ <b>Daily Bhagavad Gita Slok</b>\n' : '';
  const badge = isColophon
    ? `🕉 <b>Bhagavad Gita ${ch} · Closing Colophon</b>`
    : `🕉 <b>Bhagavad Gita ${ch}.${v}</b>${chMeta ? ` · ${escapeHtml(chMeta.en)}` : ''}`;

  const speaker = slok.speaker ? `🗣 <i>Speaker: ${escapeHtml(slok.speaker)}</i>` : '';
  const sanskrit = escapeHtml(slok.slok || '');
  const iast = escapeHtml(slok.iast || slok.transliteration || '');

  const exp = extractGitaExposition(slok, authorKey, langPref);
  const parts = [
    `${headerPrefix}${badge}`,
    speaker,
    '',
    `<b>Sanskrit:</b>\n<blockquote>${sanskrit}</blockquote>`,
  ].filter((x) => x !== '');

  if (iast) {
    parts.push(`<i>${iast}</i>`);
  }

  if (isColophon) {
    parts.push('', '<i>This is the traditional closing chapter colophon (Pushpika).</i>');
  } else {
    if (exp.hiText) {
      parts.push('', `🇮🇳 <b>Hindi (${escapeHtml(exp.hiAuthor)}):</b>\n${truncate(escapeHtml(exp.hiText), 950)}`);
    }
    if (exp.enText) {
      parts.push('', `🇬🇧 <b>English (${escapeHtml(exp.enAuthor)}):</b>\n${truncate(escapeHtml(exp.enText), 950)}`);
    }
  }

  let totalCommentPages = 0;
  if (showComment && exp.commentText) {
    const baseLen = parts.join('\n').length;
    const chunkMax = Math.max(450, Math.min(1400, TELEGRAM_TEXT_LIMIT - baseLen - 180));
    const escapedComm = escapeHtml(exp.commentText);
    const chunks = splitTextChunks(escapedComm, chunkMax);
    totalCommentPages = chunks.length;
    const pageIdx = Math.max(0, Math.min(chunks.length - 1, commentPage));
    const pageTag = chunks.length > 1 ? ` (${pageIdx + 1}/${chunks.length})` : '';
    parts.push(
      '',
      `<blockquote expandable>📖 <b>Commentary · ${escapeHtml(exp.commentAuthor)}${pageTag}</b>\n${chunks[pageIdx]}</blockquote>`
    );
  }

  const finalText = truncate(parts.join('\n'), TELEGRAM_TEXT_LIMIT);
  const copyCandidate = `BG ${ch}.${v}\n${slok.slok || ''}\n${exp.enText || exp.hiText || iast}`;
  return {
    text: finalText,
    copyText: clampCopyText(copyCandidate),
    totalCommentPages,
    hasComment: Boolean(exp.commentText),
    activeAuthor: exp.preferredAuthor,
  };
}

export function formatUpanishadWorkCard(meta) {
  const lines = [
    `🪷 <b>${escapeHtml(meta.title)}</b>`,
    meta.name ? `<b>${escapeHtml(meta.name)}</b>` : '',
    `📜 <b>Veda:</b> ${escapeHtml(meta.veda || 'Vedic tradition')} · <b>Records:</b> ${meta.mantra_count}`,
    meta.numbering_note ? `ℹ️ <i>${escapeHtml(truncate(meta.numbering_note, 350))}</i>` : '',
  ].filter(Boolean);

  if (meta.opening_invocation) {
    lines.push(
      '',
      `<blockquote expandable>🙏 <b>Opening Peace Invocation</b>\n${escapeHtml(truncate(meta.opening_invocation, 900))}</blockquote>`
    );
  }
  return truncate(lines.join('\n'), TELEGRAM_TEXT_LIMIT);
}

export function formatUpanishadMantraCard(meta, record) {
  const unit = meta.record_unit ? capitalize(meta.record_unit) : 'Mantra';
  const loc = describeUpanishadLocation(record, unit);
  const sanskrit = escapeHtml(record.text || '');
  const iast = escapeHtml(record.iast || '');

  const lines = [
    `🪷 <b>${escapeHtml(meta.title)} · ${escapeHtml(loc)}</b>`,
    meta.name ? `<i>${escapeHtml(meta.name)} (${record.number}/${meta.mantra_count})</i>` : '',
    '',
    `<blockquote>${sanskrit}</blockquote>`,
    iast ? `<i>${truncate(iast, 1200)}</i>` : '',
    record.printed_number != null && record.printed_number !== record.number
      ? `ℹ️ <i>Printed edition number: ${record.printed_number}</i>`
      : '',
  ].filter((x) => x !== '');

  return {
    text: truncate(lines.join('\n'), TELEGRAM_TEXT_LIMIT),
    copyText: clampCopyText(`${meta.title} #${record.number}\n${record.text || ''}`),
  };
}

export function formatVedaMantraCard(collection, payload, meta = {}) {
  const col = COLLECTIONS[collection];
  let title = `${col.emoji} <b>${col.title}</b>`;
  if (collection === 'rigveda') {
    title = `${col.emoji} <b>Rigveda · Mandala ${payload.mandala}, Sukta ${payload.sukta}, Mantra ${payload.number}</b>`;
  } else if (collection === 'yajurveda') {
    title = `${col.emoji} <b>Yajurveda (Madhyandina) · Adhyaya ${payload.adhyaya}, Mantra ${payload.number}</b>`;
  } else if (collection === 'samaveda') {
    const partName = capitalize(payload.part || '');
    const localNote = payload.local_number ? ` (Group #${payload.local_number})` : '';
    title = `${col.emoji} <b>Samaveda (Kauthuma) · ${partName} #${payload.number}${localNote}</b>`;
  } else if (collection === 'atharvaveda') {
    const printedNote = payload.printed_number && payload.printed_number !== payload.number
      ? ` [printed ${payload.printed_number}]`
      : '';
    title = `${col.emoji} <b>Atharvaveda · Kanda ${payload.kanda}, Sukta ${payload.sukta}, Mantra ${payload.number}${printedNote}</b>`;
  }

  const lines = [
    title,
    '',
    `<blockquote>${escapeHtml(payload.text || '')}</blockquote>`,
    payload.iast ? `<i>${truncate(escapeHtml(payload.iast), 1000)}</i>` : '',
  ].filter((x) => x !== '');

  const tr = payload.translations || {};
  const langPref = meta.langPref || 'both';
  if (langPref !== 'en' && tr.hi) {
    lines.push('', `🇮🇳 <b>Hindi:</b>\n${truncate(escapeHtml(tr.hi), 1050)}`);
  }
  if (langPref !== 'hi' && tr.en) {
    lines.push('', `🇬🇧 <b>English:</b>\n${truncate(escapeHtml(tr.en), 1050)}`);
  }
  if (payload.source_note) {
    lines.push('', `ℹ️ <i>${escapeHtml(truncate(payload.source_note, 300))}</i>`);
  }

  return {
    text: truncate(lines.join('\n'), TELEGRAM_TEXT_LIMIT),
    copyText: clampCopyText(`${col.title}\n${payload.text || ''}\n${tr.en || tr.hi || ''}`),
  };
}

export function formatSearchResultsCard(query, results, page, pageSize = 5) {
  const total = results.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.max(0, Math.min(totalPages - 1, page));
  const slice = results.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const lines = [
    `🔍 <b>Search results for</b> <code>${escapeHtml(query)}</code>`,
    total === 0
      ? '\nNo matching passages found. Try a word like <code>karma</code>, <code>peace</code>, <code>agni</code>, or a reference like <code>2.47</code> or <code>isha 1</code>.'
      : `<i>Showing ${safePage * pageSize + 1}–${safePage * pageSize + slice.length} of ${total} matches (Page ${safePage + 1}/${totalPages}):</i>`,
  ];

  slice.forEach((item, idx) => {
    const colIcon = COLLECTIONS[item.collection]?.emoji || '📜';
    const num = safePage * pageSize + idx + 1;
    lines.push(
      '',
      `<b>${num}. ${colIcon} ${escapeHtml(item.title)}</b>`,
      item.snippet ? `<i>${escapeHtml(truncate(item.snippet, 170))}</i>` : ''
    );
  });

  return truncate(lines.filter((x) => x !== '').join('\n'), TELEGRAM_TEXT_LIMIT);
}

export function describeUpanishadLocation(row, unit = 'Mantra') {
  if (row.kind === 'peace_invocation') return `Record ${row.number} · Peace Invocation`;
  if ('khanda' in row && 'mundaka' in row) {
    return `Mundaka ${row.mundaka} · Khanda ${row.khanda} · ${unit} ${row.number_in_khanda}`;
  }
  if ('khanda' in row && 'adhyaya' in row) {
    return `Adhyaya ${row.adhyaya} · Khanda ${row.khanda} · ${unit} ${row.number_in_khanda}`;
  }
  if ('khanda' in row) {
    return `Khanda ${row.khanda} · ${unit} ${row.number_in_khanda}`;
  }
  if ('brahmana' in row) {
    return `Adhyaya ${row.adhyaya} · Brahmana ${row.brahmana} · ${unit} ${row.number_in_brahmana}`;
  }
  if ('anuvaka' in row) {
    return `Valli ${row.valli} · Anuvaka ${row.anuvaka}`;
  }
  if ('valli' in row) {
    return `Adhyaya ${row.adhyaya} · Valli ${row.valli} · ${unit} ${row.number_in_valli}`;
  }
  if ('number_in_adhyaya' in row) {
    return `Adhyaya ${row.adhyaya} · ${unit} ${row.number_in_adhyaya}`;
  }
  if ('prashna' in row) {
    return `Prashna ${row.prashna} · ${unit} ${row.number_in_prashna}`;
  }
  return `${unit} ${row.number}`;
}

export function splitTextChunks(text, maxLen) {
  const s = String(text || '');
  if (s.length <= maxLen) return [s];
  const chunks = [];
  let pos = 0;
  while (pos < s.length) {
    let end = Math.min(pos + maxLen, s.length);
    if (end < s.length) {
      const splitAt = Math.max(s.lastIndexOf('\n', end), s.lastIndexOf(' ', end));
      if (splitAt > pos + maxLen * 0.5) end = splitAt;
    }
    chunks.push(s.slice(pos, end).trim());
    pos = end;
    while (pos < s.length && /\s/.test(s[pos])) pos++;
  }
  return chunks.filter(Boolean);
}

function capitalize(s) {
  const str = String(s || '');
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}
