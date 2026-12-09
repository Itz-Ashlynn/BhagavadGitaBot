import { api } from 'sdk';
import {
  HIGHLIGHT_GITA_REFS,
  getDailyGitaRef,
  getRandomGitaRef,
} from '../lib/constants.js';
import { parseNaturalQuery } from '../lib/parser.js';
import {
  formatGitaVerseCard,
  formatUpanishadMantraCard,
  formatVedaMantraCard,
  escapeHtml,
  truncate,
} from '../lib/format.js';
import {
  getGitaSlok,
  getUpanishadsList,
  getUpanishadMeta,
  getUpanishadMantra,
  getRigvedaMantra,
  getYajurvedaMantra,
  getSamavedaMantra,
  getAtharvavedaMantra,
} from '../lib/vedic.js';
import { searchScriptures } from '../lib/search.js';
import { ensureUser, getBotInfo } from '../lib/store.js';
import { cb } from '../lib/keyboards.js';

export default async function (iq) {
  const query = String(iq.query || '').trim();
  const offset = Math.max(0, parseInt(iq.offset || '0', 10) || 0);
  const pageSize = 8;

  const [user, me] = await Promise.all([ensureUser(iq.from), getBotInfo()]);
  const results = [];

  try {
    if (!query) {
      const daily = getDailyGitaRef();
      const rand = getRandomGitaRef();
      const refs = [
        { ch: daily.chapter, v: daily.verse, title: `☀️ Today's Daily Slok (${daily.chapter}.${daily.verse})`, daily: true },
        { ch: rand.chapter, v: rand.verse, title: `🎲 Random Slok (${rand.chapter}.${rand.verse})` },
        ...HIGHLIGHT_GITA_REFS.map((h) => ({ ch: h.ch, v: h.v, title: `🕉 Gita ${h.ch}.${h.v} — ${h.title}` })),
      ];

      const slice = refs.slice(offset, offset + pageSize);
      const sloks = await Promise.all(slice.map((r) => getGitaSlok(r.ch, r.v).catch(() => null)));

      sloks.forEach((slok, i) => {
        if (!slok) return;
        const meta = slice[i];
        const card = formatGitaVerseCard(slok, {
          authorKey: user.gitaAuthor,
          langPref: user.langPref,
          isDaily: Boolean(meta.daily),
        });
        results.push(buildArticle({
          id: `bg-${slok.chapter}-${slok.verse}-${offset + i}`,
          title: meta.title,
          description: truncate(slok.siva?.et || slok.tej?.ht || slok.slok, 140),
          messageText: card.text,
          replyMarkup: inlineVerseMarkup('bg', `${slok.chapter}/${slok.verse}`, me.username, card.copyText),
        }));
      });

      const nextOffset = offset + pageSize < refs.length ? String(offset + pageSize) : '';
      await api.answerInlineQuery({
        inline_query_id: iq.id,
        results,
        cache_time: 30,
        is_personal: true,
        next_offset: nextOffset,
        button: { text: '📖 Open Scripture Library', start_parameter: 'home' },
      });
      return;
    }

    const upList = await getUpanishadsList().catch(() => []);
    const slugSet = new Set(upList.map((u) => u.id));
    const parsed = parseNaturalQuery(query, slugSet);

    if (parsed.type === 'gita_verse') {
      const slok = await getGitaSlok(parsed.chapter, parsed.verse);
      const card = formatGitaVerseCard(slok, { authorKey: user.gitaAuthor, langPref: user.langPref });
      results.push(buildArticle({
        id: `bg-${slok.chapter}-${slok.verse}`,
        title: `🕉 Bhagavad Gita ${slok.chapter}.${slok.verse}`,
        description: truncate(slok.siva?.et || slok.tej?.ht || slok.slok, 150),
        messageText: card.text,
        replyMarkup: inlineVerseMarkup('bg', `${slok.chapter}/${slok.verse}`, me.username, card.copyText),
      }));
    } else if (parsed.type === 'upanishad') {
      const num = parsed.number || 1;
      const [meta, rec] = await Promise.all([
        getUpanishadMeta(parsed.slug),
        getUpanishadMantra(parsed.slug, num),
      ]);
      const card = formatUpanishadMantraCard(meta, rec);
      results.push(buildArticle({
        id: `up-${meta.id}-${rec.number}`,
        title: `🪷 ${meta.title} #${rec.number}`,
        description: truncate(rec.iast || rec.text, 150),
        messageText: card.text,
        replyMarkup: inlineVerseMarkup('up', `${meta.id}/${rec.number}`, me.username, card.copyText),
      }));
    } else if (parsed.type === 'rigveda') {
      const payload = await getRigvedaMantra(parsed.mandala, parsed.sukta, parsed.mantra || 1);
      const card = formatVedaMantraCard('rigveda', payload, { langPref: user.langPref });
      results.push(buildArticle({
        id: `rv-${payload.mandala}-${payload.sukta}-${payload.number}`,
        title: `🔥 Rigveda ${payload.mandala}.${payload.sukta}.${payload.number}`,
        description: truncate(payload.translations?.en || payload.text, 150),
        messageText: card.text,
        replyMarkup: inlineVerseMarkup('rv', `${payload.mandala}/${payload.sukta}/${payload.number}`, me.username, card.copyText),
      }));
    } else if (parsed.type === 'yajurveda') {
      const payload = await getYajurvedaMantra(parsed.adhyaya, parsed.mantra || 1);
      const card = formatVedaMantraCard('yajurveda', payload, { langPref: user.langPref });
      results.push(buildArticle({
        id: `yv-${payload.adhyaya}-${payload.number}`,
        title: `🪔 Yajurveda ${payload.adhyaya}.${payload.number}`,
        description: truncate(payload.iast || payload.text, 150),
        messageText: card.text,
        replyMarkup: inlineVerseMarkup('yv', `${payload.adhyaya}/${payload.number}`, me.username, card.copyText),
      }));
    } else if (parsed.type === 'samaveda') {
      const payload = await getSamavedaMantra(parsed.number);
      const card = formatVedaMantraCard('samaveda', payload, { langPref: user.langPref });
      results.push(buildArticle({
        id: `sv-${payload.number}`,
        title: `🎶 Samaveda #${payload.number}`,
        description: truncate(payload.iast || payload.text, 150),
        messageText: card.text,
        replyMarkup: inlineVerseMarkup('sv', `${payload.number}`, me.username, card.copyText),
      }));
    } else if (parsed.type === 'atharvaveda') {
      const payload = await getAtharvavedaMantra(parsed.kanda, parsed.sukta, parsed.mantra || 1);
      const card = formatVedaMantraCard('atharvaveda', payload, { langPref: user.langPref });
      results.push(buildArticle({
        id: `av-${payload.kanda}-${payload.sukta}-${payload.number}`,
        title: `🌿 Atharvaveda ${payload.kanda}.${payload.sukta}.${payload.number}`,
        description: truncate(payload.translations?.en || payload.text, 150),
        messageText: card.text,
        replyMarkup: inlineVerseMarkup('av', `${payload.kanda}/${payload.sukta}/${payload.number}`, me.username, card.copyText),
      }));
    } else {
      const matches = await searchScriptures(query, { limit: 24 });
      const slice = matches.slice(offset, offset + pageSize);

      const hydrated = await Promise.all(
        slice.map(async (item, idx) => {
          if (item.collection === 'bhagavad-gita' && item.refKey.includes('/')) {
            const [c, v] = item.refKey.split('/').map(Number);
            const slok = await getGitaSlok(c, v).catch(() => null);
            if (slok) {
              const card = formatGitaVerseCard(slok, { authorKey: user.gitaAuthor, langPref: user.langPref });
              return buildArticle({
                id: `bg-${c}-${v}-${offset + idx}`,
                title: item.title,
                description: truncate(item.snippet, 140),
                messageText: card.text,
                replyMarkup: inlineVerseMarkup('bg', `${c}/${v}`, me.username, card.copyText),
              });
            }
          }
          const startParam = `${item.collection === 'bhagavad-gita' ? 'gita' : item.collection === 'upanishads' ? 'up' : item.collection}_${item.refKey.replace(/\//g, '_')}`;
          return buildArticle({
            id: `sr-${offset + idx}`,
            title: item.title,
            description: truncate(item.snippet, 140),
            messageText: `📜 <b>${escapeHtml(item.title)}</b>\n\n<i>${escapeHtml(truncate(item.snippet, 700))}</i>`,
            replyMarkup: me.username
              ? {
                  inline_keyboard: [
                    [{ text: '📖 Read Full Passage in Bot', url: `https://t.me/${me.username}?start=${startParam}`, style: 'primary' }],
                  ],
                }
              : undefined,
          });
        })
      );
      results.push(...hydrated.filter(Boolean));
      const nextOffset = offset + pageSize < matches.length ? String(offset + pageSize) : '';
      await api.answerInlineQuery({
        inline_query_id: iq.id,
        results: results.slice(0, 50),
        cache_time: 60,
        is_personal: true,
        next_offset: nextOffset,
        button: { text: '📖 Open Scripture Library', start_parameter: 'home' },
      });
      return;
    }
  } catch (err) {
    console.error('Inline query error', err);
  }

  await api.answerInlineQuery({
    inline_query_id: iq.id,
    results: results.slice(0, 50),
    cache_time: 60,
    is_personal: true,
    button: { text: '📖 Open Scripture Library', start_parameter: 'home' },
  });
}

function buildArticle({ id, title, description, messageText, replyMarkup }) {
  return {
    type: 'article',
    id: String(id).slice(0, 64),
    title: String(title || 'Scripture').slice(0, 128),
    description: String(description || '').slice(0, 200),
    input_message_content: {
      message_text: messageText,
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
    },
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  };
}

function inlineVerseMarkup(colPrefix, refKey, botUsername, copyText) {
  const row = [];
  if (colPrefix === 'bg') {
    const [c, v] = refKey.split('/');
    row.push({ text: '📖 Commentary', callback_data: cb(`g:v:${c}:${v}:1:0`), style: 'primary' });
  }
  if (copyText) {
    row.push({ text: '📋 Copy', copy_text: { text: copyText } });
  }
  const secondRow = [
    { text: '🔍 Search Another', switch_inline_query_current_chat: '' },
  ];
  if (botUsername) {
    const startMap = {
      bg: `gita_${refKey.replace(/\//g, '_')}`,
      up: `up_${refKey.replace(/\//g, '_')}`,
      rv: `rv_${refKey.replace(/\//g, '_')}`,
      yv: `yv_${refKey.replace(/\//g, '_')}`,
      sv: `sv_${refKey.replace(/\//g, '_')}`,
      av: `av_${refKey.replace(/\//g, '_')}`,
    };
    secondRow.push({
      text: '🤖 Open in Bot',
      url: `https://t.me/${botUsername}?start=${startMap[colPrefix] || 'home'}`,
    });
  }
  return { inline_keyboard: [row, secondRow] };
}
