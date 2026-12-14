import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  TOTAL_GITA_VERSES,
  GITA_VERSE_COUNTS,
  GITA_AUTHORS,
  CREATOR_NAME,
  CREATOR_URL,
  BOT_SHORT_DESCRIPTION,
  BOT_DESCRIPTION,
  getDailyGitaRef,
  stepGitaRef,
} from '../tgcloud/lib/constants.js';
import { getAvatarBytes } from '../tgcloud/lib/avatarData.js';
import {
  parseScriptureInput,
  parseNaturalQuery,
  parseStartPayload,
} from '../tgcloud/lib/parser.js';
import {
  escapeHtml,
  formatWelcomeMessage,
  formatAboutMessage,
  formatGitaVerseCard,
  formatUpanishadMantraCard,
  formatVedaMantraCard,
  formatSearchResultsCard,
} from '../tgcloud/lib/format.js';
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
} from '../tgcloud/lib/keyboards.js';

const encoder = new TextEncoder();

function assertValidMarkup(markup, { allowWebApp = true } = {}) {
  assert.ok(Array.isArray(markup.inline_keyboard));
  for (const row of markup.inline_keyboard) {
    assert.ok(Array.isArray(row) && row.length > 0);
    for (const btn of row) {
      assert.ok(typeof btn.text === 'string' && btn.text.length > 0);
      if (btn.callback_data !== undefined) {
        const bytes = encoder.encode(btn.callback_data).length;
        assert.ok(bytes >= 1 && bytes <= 64, `callback_data ${bytes}B invalid: ${btn.callback_data}`);
      }
      if (btn.copy_text !== undefined) {
        assert.ok(
          btn.copy_text.text.length >= 1 && btn.copy_text.text.length <= 256,
          `copy_text invalid length: ${btn.copy_text.text.length}`
        );
      }
      if (!allowWebApp) {
        assert.equal(btn.web_app, undefined, 'web_app button must not be sent in group/inline chats');
      }
    }
  }
}

test('constants: Gita counts and daily/step navigation', () => {
  assert.equal(GITA_VERSE_COUNTS.length, 18);
  assert.equal(TOTAL_GITA_VERSES, 701);
  assert.equal(GITA_AUTHORS.length, 22);

  for (let day = 0; day < 366; day++) {
    const d = new Date(Date.UTC(2026, 0, 1 + day));
    const ref = getDailyGitaRef(d);
    assert.ok(ref.chapter >= 1 && ref.chapter <= 18);
    assert.ok(ref.verse >= 1 && ref.verse <= GITA_VERSE_COUNTS[ref.chapter - 1]);
  }

  assert.deepEqual(stepGitaRef(1, 47, 1), { chapter: 2, verse: 1 });
  assert.deepEqual(stepGitaRef(2, 1, -1), { chapter: 1, verse: 47 });
  assert.deepEqual(stepGitaRef(18, 78, 1), { chapter: 1, verse: 1 });
  assert.deepEqual(stepGitaRef(1, 1, -1), { chapter: 18, verse: 78 });
});

test('parser: slash commands, deep links, natural refs & validation', () => {
  assert.deepEqual(parseScriptureInput('/start@MyBot gita_2_47'), { type: 'start', payload: 'gita_2_47' });
  assert.deepEqual(parseStartPayload('gita_2_47'), { type: 'gita_verse', chapter: 2, verse: 47 });
  assert.deepEqual(parseStartPayload('up_isha_1'), { type: 'upanishad', slug: 'isha', number: 1 });
  assert.deepEqual(parseScriptureInput('/getSlok 2 47'), { type: 'gita_verse', chapter: 2, verse: 47 });
  assert.deepEqual(parseScriptureInput('/chapters'), { type: 'gita_chapters' });
  assert.deepEqual(parseScriptureInput('/randomSlok'), { type: 'random', target: '' });
  assert.deepEqual(parseNaturalQuery('2.47'), { type: 'gita_verse', chapter: 2, verse: 47 });
  assert.deepEqual(parseNaturalQuery('BG 18:66'), { type: 'gita_verse', chapter: 18, verse: 66 });
  assert.deepEqual(parseNaturalQuery('isha 1'), { type: 'upanishad', slug: 'isha', number: 1 });
  assert.deepEqual(parseNaturalQuery('rigveda 1.1.1'), { type: 'rigveda', mandala: 1, sukta: 1, mantra: 1 });
  assert.deepEqual(parseNaturalQuery('yv 40 1'), { type: 'yajurveda', adhyaya: 40, mantra: 1 });
  assert.deepEqual(parseNaturalQuery('sv 651'), { type: 'samaveda', part: 'uttararchika', number: 651 });
  assert.deepEqual(parseNaturalQuery('av 12.1.1'), { type: 'atharvaveda', kanda: 12, sukta: 1, mantra: 1 });
  assert.deepEqual(parseNaturalQuery('karma yoga'), { type: 'search', query: 'karma yoga' });

  assert.equal(parseNaturalQuery('bg 19.1').type, 'invalid_ref');
  assert.equal(parseNaturalQuery('rigveda 11.1.1').type, 'invalid_ref');
  assert.equal(parseNaturalQuery('samaveda 5000').type, 'invalid_ref');
});

test('formatter: HTML escaping, huge commentary pagination, colophon & 4096-char cap', () => {
  assert.equal(escapeHtml('<script>&"test"</script>'), '&lt;script&gt;&amp;"test"&lt;/script&gt;');

  const hugeSlok = {
    chapter: 2,
    verse: 47,
    speaker: 'श्रीभगवान् <test>',
    slok: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन',
    iast: 'karmaṇyevādhikāraste',
    siva: { author: 'Swami Sivananda', et: 'Action alone', ec: 'A '.repeat(6000) },
    tej: { author: 'Swami Tejomayananda', ht: 'कर्म करने में अधिकार' },
  };
  const card = formatGitaVerseCard(hugeSlok, { authorKey: 'siva', langPref: 'both', showComment: true, commentPage: 0 });
  assert.ok(card.text.length <= 4096);
  assert.ok(card.copyText.length <= 256);
  assert.ok(card.totalCommentPages > 1);
  assert.ok(!card.text.includes('<test>'));

  const colophon = {
    chapter: 1,
    verse: 48,
    speaker: 'सञ्जय',
    slok: 'ॐ तत्सदिति...',
    siva: { author: 'Swami Sivananda', et: 'Swami Sivananda did not comment on this sloka' },
  };
  const colCard = formatGitaVerseCard(colophon, { authorKey: 'siva', showComment: true });
  assert.equal(colCard.hasComment, false);
  assert.ok(colCard.text.includes('closing chapter colophon'));
});

test('keyboards: every callback_data <= 64 bytes and web_app gated to private chats', () => {
  const url = 'https://app9020097346.tgcloud.ai/';
  assertValidMarkup(homeKeyboard({ isPrivate: true, webAppUrl: url }), { allowWebApp: true });
  assertValidMarkup(homeKeyboard({ isPrivate: false, webAppUrl: url }), { allowWebApp: false });
  assertValidMarkup(gitaChaptersKeyboard({ isPrivate: false, webAppUrl: url }), { allowWebApp: false });
  assertValidMarkup(gitaChapterDetailKeyboard(18, { isPrivate: false, webAppUrl: url }), { allowWebApp: false });
  assertValidMarkup(
    gitaVerseKeyboard(2, 47, {
      showComment: true,
      commentPage: 0,
      totalCommentPages: 3,
      hasComment: true,
      isBookmarked: true,
      copyText: 'BG 2.47 sample',
      isPrivate: false,
      webAppUrl: url,
    }),
    { allowWebApp: false }
  );
  for (let p = 0; p < 3; p++) {
    assertValidMarkup(gitaAuthorsKeyboard(2, 47, p, 'siva'));
  }

  // Test longest Upanishad slug (34 bytes!)
  const longUp = { id: 'tripadvibhuti-mahanarayana', title: 'Tripadvibhuti Mahanarayana Upanishad', mantra_count: 18 };
  assertValidMarkup(upanishadsMenuKeyboard([longUp], 0, 'all'));
  assertValidMarkup(upanishadWorkKeyboard(longUp, { isPrivate: false, webAppUrl: url }), { allowWebApp: false });
  assertValidMarkup(upanishadMantraKeyboard(longUp, 5, { copyText: 'ok', isPrivate: false, webAppUrl: url }), { allowWebApp: false });

  assertValidMarkup(vedasMenuKeyboard({ isPrivate: false, webAppUrl: url }), { allowWebApp: false });
  assertValidMarkup(rigvedaMandalasKeyboard());
  assertValidMarkup(yajurvedaChaptersKeyboard(2));
  assertValidMarkup(samavedaMenuKeyboard());
  assertValidMarkup(atharvavedaKandasKeyboard());
  assertValidMarkup(vedaMantraKeyboard('rigveda', { mandala: 10, sukta: 191, mantra: 4, maxMantra: 4, maxSukta: 191 }));
  assertValidMarkup(vedaMantraKeyboard('yajurveda', { adhyaya: 40, mantra: 1, maxMantra: 17 }));
  assertValidMarkup(vedaMantraKeyboard('samaveda', { number: 1875 }));
  assertValidMarkup(vedaMantraKeyboard('atharvaveda', { kanda: 20, sukta: 143, mantra: 1, maxMantra: 9, maxSukta: 143 }));

  assertValidMarkup(searchResultsKeyboard('abcd1234', [{ collection: 'bhagavad-gita', refKey: '2/47', title: 'Gita 2.47' }], 0));
  assertValidMarkup(settingsKeyboard({ langPref: 'both', gitaAuthor: 'siva', dailySub: true, dailyHourUtc: 2 }, { isPrivate: false, webAppUrl: url }), { allowWebApp: false });
  assertValidMarkup(bookmarksKeyboard([{ id: 12345, title: 'Gita 2.47' }], 0));

  const searchTxt = formatSearchResultsCard('karma', [{ collection: 'bhagavad-gita', title: 'Gita 2.47', snippet: 'Test' }], 0);
  assert.ok(searchTxt.includes('karma'));
});

test('runtime safety & creator metadata: no dynamic imports in tgcloud and valid profile lengths', () => {
  function walk(dir) {
    const out = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) out.push(...walk(full));
      else if (ent.name.endsWith('.js')) out.push(full);
    }
    return out;
  }

  for (const file of walk(path.resolve('tgcloud'))) {
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(/\bimport\s*\(/.test(src), false, `Dynamic import() unsupported in tgcloud isolate: ${file}`);
  }

  assert.ok(BOT_SHORT_DESCRIPTION.length <= 120, `Short desc too long: ${BOT_SHORT_DESCRIPTION.length}`);
  assert.ok(BOT_DESCRIPTION.length <= 512, `Description too long: ${BOT_DESCRIPTION.length}`);

  const welcome = formatWelcomeMessage('Arjuna', 'ARBhagavadGitaBot', {
    dailyRef: { chapter: 2, verse: 47 },
    user: { langPref: 'both', gitaAuthor: 'siva', dailySub: false, dailyHourUtc: 2 },
    bookmarkCount: 3,
  });
  assert.ok(welcome.includes(CREATOR_NAME));
  assert.ok(welcome.includes(CREATOR_URL));

  const about = formatAboutMessage({ username: 'ARBhagavadGitaBot' });
  assert.ok(about.includes(CREATOR_NAME));
  assert.ok(about.includes(CREATOR_URL));

  const kb = homeKeyboard({ isPrivate: true, webAppUrl: 'https://app9020097346.tgcloud.ai/' });
  assert.ok(kb.inline_keyboard.flat().some((b) => b.url === CREATOR_URL));

  const jpgBytes = getAvatarBytes();
  const diskBytes = fs.readFileSync(path.resolve('webapp/bot-avatar.jpg'));
  assert.equal(jpgBytes.length, diskBytes.length);
  assert.equal(jpgBytes[0], 0xff);
  assert.equal(jpgBytes[1], 0xd8);
  const svg = fs.readFileSync(path.resolve('webapp/icon.svg'), 'utf8');
  assert.ok(svg.includes('<svg') && svg.includes('#D9A870'));

  const distHtml = fs.readFileSync(path.resolve('dist/index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
  const distCss = fs.readFileSync(path.resolve('dist/styles.css'), 'utf8');
  const distApp = fs.readFileSync(path.resolve('dist/app.js'), 'utf8');
  assert.ok(distHtml.includes('./styles.css') && distHtml.includes('./app.js') && distHtml.includes('./icon.svg'));
  assert.ok(rootHtml.includes('./dist/styles.css') && rootHtml.includes('./dist/app.js') && rootHtml.includes('./dist/bot-avatar.jpg'));
  assert.ok(distHtml.includes('<title>Bhagavad Gita · Sacred Sanskrit Scriptures</title>'));
  assert.ok(rootHtml.includes('<title>Bhagavad Gita · Sacred Sanskrit Scriptures</title>'));
  assert.ok(fs.existsSync(path.resolve('.nojekyll')));
  assert.ok(
    distCss.includes('#0f0e0d') &&
      distCss.includes('#d9945a') &&
      distCss.includes('.glass-shell') &&
      distCss.includes('.theme-switch') &&
      distCss.includes('.kpi-grid')
  );
  assert.ok(distApp.includes('renderChapterDensityChart'));
});

test('live Vedic Scriptures API contract check across all 6 collections', async () => {
  const endpoints = [
    ['gita', 'https://vedicscriptures.github.io/bhagavad-gita/2/47/'],
    ['gita_colophon', 'https://vedicscriptures.github.io/bhagavad-gita/1/48/'],
    ['upan_meta', 'https://vedicscriptures.github.io/upanishads/isha/'],
    ['upan_mantra', 'https://vedicscriptures.github.io/upanishads/isha/1/'],
    ['rigveda', 'https://vedicscriptures.github.io/rigveda/1/1/1/'],
    ['yajurveda', 'https://vedicscriptures.github.io/yajurveda/madhyandina/1/1/'],
    ['samaveda', 'https://vedicscriptures.github.io/samaveda/kauthuma/uttararchika/651/'],
    ['atharvaveda', 'https://vedicscriptures.github.io/atharvaveda/shaunaka/1/1/1/'],
  ];

  const data = {};
  for (const [k, u] of endpoints) {
    const res = await fetch(u);
    assert.equal(res.status, 200, `Expected 200 from ${u}`);
    data[k] = await res.json();
  }

  const bgCard = formatGitaVerseCard(data.gita, { authorKey: 'siva', langPref: 'both', showComment: true });
  assert.ok(bgCard.text.includes('Bhagavad Gita 2.47'));
  assert.ok(bgCard.text.length <= 4096);

  const upCard = formatUpanishadMantraCard(data.upan_meta, data.upan_mantra);
  assert.ok(upCard.text.includes('Isha Upanishad'));

  const rvCard = formatVedaMantraCard('rigveda', data.rigveda);
  assert.ok(rvCard.text.includes('Rigveda'));

  const yvCard = formatVedaMantraCard('yajurveda', data.yajurveda);
  assert.ok(yvCard.text.includes('Yajurveda'));

  const svCard = formatVedaMantraCard('samaveda', data.samaveda);
  assert.ok(svCard.text.includes('Samaveda'));

  const avCard = formatVedaMantraCard('atharvaveda', data.atharvaveda);
  assert.ok(avCard.text.includes('Atharvaveda'));
});
