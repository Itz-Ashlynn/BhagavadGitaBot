'use strict';

const VEDIC_API = 'https://vedicscriptures.github.io';
const tg = window.Telegram?.WebApp || null;
const hasServerless = Boolean(tg?.initData && tg?.Serverless?.call);

const GITA_COUNTS = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78];
const YAJ_COUNTS = [
  31, 34, 63, 37, 43, 37, 48, 63, 40, 34,
  83, 117, 58, 31, 65, 66, 99, 77, 95, 90,
  61, 34, 65, 40, 47, 26, 45, 46, 60, 22,
  22, 16, 97, 58, 22, 24, 21, 28, 13, 17,
];

const DEFAULT_AUTHORS = [
  { key: 'siva', name: 'Swami Sivananda' },
  { key: 'tej', name: 'Swami Tejomayananda' },
  { key: 'prabhu', name: 'A.C. Bhaktivedanta Prabhupada' },
  { key: 'gambir', name: 'Swami Gambirananda' },
  { key: 'purohit', name: 'Shri Purohit Swami' },
  { key: 'rams', name: 'Swami Ramsukhdas' },
  { key: 'chinmay', name: 'Swami Chinmayananda' },
  { key: 'sankar', name: 'Sri Shankaracharya' },
  { key: 'raman', name: 'Sri Ramanuja' },
  { key: 'adi', name: 'Swami Adidevananda' },
  { key: 'san', name: 'Dr. S. Sankaranarayan' },
  { key: 'abhinav', name: 'Sri Abhinav Gupta' },
  { key: 'madhav', name: 'Sri Madhavacharya' },
  { key: 'anand', name: 'Sri Anandgiri' },
  { key: 'jaya', name: 'Sri Jayatritha' },
  { key: 'vallabh', name: 'Sri Vallabhacharya' },
  { key: 'ms', name: 'Sri Madhusudan Saraswati' },
  { key: 'srid', name: 'Sri Sridhara Swami' },
  { key: 'dhan', name: 'Sri Dhanpati' },
  { key: 'venkat', name: 'Venkatanatha' },
  { key: 'puru', name: 'Sri Purushottamji' },
  { key: 'neel', name: 'Sri Neelkanth' },
];

const DEFAULT_COLLECTIONS = [
  { id: 'bhagavad-gita', title: 'Bhagavad Gita', sa: 'श्रीमद्भगवद्गीता', emoji: '🕉', subtitle: '18 chapters · 701 verses · 22 authors' },
  { id: 'upanishads', title: 'Upanishads', sa: 'उपनिषदः', emoji: '🪷', subtitle: '108 works in Muktika order' },
  { id: 'rigveda', title: 'Rigveda', sa: 'ऋग्वेदः', emoji: '🔥', subtitle: '10 mandalas · 10,552 mantras' },
  { id: 'yajurveda', title: 'Yajurveda', sa: 'यजुर्वेदः', emoji: '🪔', subtitle: 'Madhyandina · 40 adhyayas' },
  { id: 'samaveda', title: 'Samaveda', sa: 'सामवेदः', emoji: '🎶', subtitle: 'Kauthuma · 1,875 mantras' },
  { id: 'atharvaveda', title: 'Atharvaveda', sa: 'अथर्ववेदः', emoji: '🌿', subtitle: 'Shaunaka · 20 kandas · 5,933 mantras' },
];

const state = {
  tab: 'explore',
  col: 'bhagavad-gita',
  ref: '2/47',
  author: 'siva',
  langPref: 'both',
  dailySub: false,
  dailyHourUtc: 2,
  bookmarked: false,
  bookmarks: [],
  history: [],
  upanishads: [],
  authors: DEFAULT_AUTHORS,
  collections: DEFAULT_COLLECTIONS,
  currentData: null,
  searchScope: 'all',
  dataJsonCache: null,
};

const $ = (id) => document.getElementById(id);

function haptic(type = 'light') {
  try {
    tg?.HapticFeedback?.impactOccurred?.(type);
  } catch {}
}

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2300);
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function callServerless(name, input = {}) {
  return new Promise((resolve, reject) => {
    if (!hasServerless) {
      reject(new Error('NO_SERVERLESS'));
      return;
    }
    tg.Serverless.call(name, input, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

async function fetchJson(path) {
  const res = await fetch(`${VEDIC_API}${path}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function applyThemeChrome(isLight) {
  const bgHex = isLight ? '#FFF6E8' : '#231710';
  const headerHex = isLight ? '#FFF6E8' : '#2D1D14';
  document.documentElement.classList.toggle('theme-light', isLight);
  const meta = $('meta-theme-color');
  if (meta) meta.setAttribute('content', bgHex);
  try {
    tg?.setBackgroundColor?.(bgHex);
    tg?.setHeaderColor?.(headerHex);
  } catch {}
}

function syncTheme() {
  const saved = localStorage.getItem('vs_theme');
  if (saved === 'light' || saved === 'dark') {
    applyThemeChrome(saved === 'light');
    return;
  }
  applyThemeChrome(tg?.colorScheme === 'light');
}

function setScale(scale) {
  const valid = ['sm', 'md', 'lg'].includes(scale) ? scale : 'md';
  document.body.dataset.scale = valid;
  localStorage.setItem('vs_scale', valid);
  document.querySelectorAll('[data-set-scale]').forEach((b) => {
    b.classList.toggle('active', b.dataset.setScale === valid);
  });
}

function openExternalUrl(url) {
  haptic('light');
  try {
    if (url.startsWith('https://t.me/') && tg?.openTelegramLink) {
      tg.openTelegramLink(url);
      return;
    }
    if (tg?.openLink) {
      tg.openLink(url);
      return;
    }
  } catch {}
  window.open(url, '_blank', 'noopener,noreferrer');
}

function switchTab(tabName) {
  haptic('light');
  state.tab = tabName;
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  $(`view-${tabName}`)?.classList.add('active');

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  if (tg?.BackButton) {
    if (tabName === 'explore') tg.BackButton.hide();
    else tg.BackButton.show();
  }
}

function renderCollections() {
  $('collections-grid').innerHTML = state.collections
    .map(
      (c, idx) => `
      <button type="button" class="col-card" style="--idx:${idx}" data-open-col="${escapeHtml(c.id)}">
        <div class="col-monogram">${c.emoji}</div>
        <div>
          <span class="col-sa" lang="sa">${escapeHtml(c.sa)}</span>
          <h4>${escapeHtml(c.title)}</h4>
          <p class="col-sub">${escapeHtml(c.subtitle)}</p>
        </div>
      </button>
    `
    )
    .join('');

  document.querySelectorAll('[data-open-col]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.openCol;
      const defaultRef =
        col === 'bhagavad-gita'
          ? '1/1'
          : col === 'upanishads'
            ? 'isha/1'
            : col === 'rigveda'
              ? '1/1/1'
              : col === 'yajurveda'
                ? '1/1'
                : col === 'samaveda'
                  ? '1'
                  : '1/1/1';
      openPassage(col, defaultRef);
    });
  });
}

function renderHistory() {
  const sec = $('continue-section');
  const wrap = $('history-chips');
  if (!state.history?.length) {
    sec.hidden = true;
    return;
  }
  sec.hidden = false;
  wrap.innerHTML = state.history
    .slice(0, 8)
    .map(
      (h) => `
      <button type="button" class="chip" data-hist-col="${escapeHtml(h.collection)}" data-hist-ref="${escapeHtml(h.refKey)}">
        ${escapeHtml(h.title)}
      </button>
    `
    )
    .join('');
  wrap.querySelectorAll('[data-hist-col]').forEach((b) => {
    b.addEventListener('click', () => openPassage(b.dataset.histCol, b.dataset.histRef));
  });
}

function renderBookmarks() {
  const list = $('bookmarks-list');
  $('bookmarks-count').textContent = `${state.bookmarks.length} saved`;
  if (!state.bookmarks.length) {
    list.innerHTML = `<div class="glass" style="padding:16px"><p class="muted" style="margin:0">No saved bookmarks yet. Tap 🔖 Save while reading any verse or mantra.</p></div>`;
    return;
  }
  list.innerHTML = state.bookmarks
    .map(
      (bm) => `
      <div class="result-item">
        <button type="button" class="btn-ghost" style="flex:1;justify-content:flex-start;border:none;padding:0;text-align:left" data-bm-open="${escapeHtml(bm.collection)}" data-bm-ref="${escapeHtml(bm.refKey)}">
          <div>
            <h4>${escapeHtml(bm.title)}</h4>
            <p>${escapeHtml(bm.snippet || bm.refKey)}</p>
          </div>
        </button>
        <button type="button" class="icon-btn" data-bm-del="${escapeHtml(bm.collection)}" data-bm-del-ref="${escapeHtml(bm.refKey)}" title="Remove bookmark">🗑</button>
      </div>
    `
    )
    .join('');

  list.querySelectorAll('[data-bm-open]').forEach((el) => {
    el.addEventListener('click', () => openPassage(el.dataset.bmOpen, el.dataset.bmRef));
  });
  list.querySelectorAll('[data-bm-del]').forEach((el) => {
    el.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      await toggleBookmarkAction(el.dataset.bmDel, el.dataset.bmDelRef, '');
    });
  });
}

function populatePrefsForm() {
  $('pref-lang').value = state.langPref;
  $('pref-author').innerHTML = state.authors
    .map((a) => `<option value="${escapeHtml(a.key)}">${escapeHtml(a.name)}</option>`)
    .join('');
  $('pref-author').value = state.author;
  $('pref-daily').value = state.dailySub ? 'on' : 'off';
  $('pref-hour').innerHTML = Array.from({ length: 24 }, (_, h) => {
    const label = `${String(h).padStart(2, '0')}:00 UTC`;
    return `<option value="${h}">${label}</option>`;
  }).join('');
  $('pref-hour').value = String(state.dailyHourUtc);
}

async function openPassage(col, ref) {
  state.col = col;
  state.ref = ref;
  $('reader-col-select').value = col;
  switchTab('reader');

  const stage = $('verse-stage');
  stage.innerHTML = `
    <div class="skeleton-loader">
      <div class="sk sk-title"></div>
      <div class="sk sk-line"></div>
      <div class="sk sk-line short"></div>
    </div>
  `;
  renderPickers(col, ref);

  try {
    let payload;
    if (hasServerless) {
      payload = await callServerless('getPassage', { collection: col, ref });
    } else {
      payload = await fetchPassageDirect(col, ref);
    }
    state.currentData = payload;
    state.bookmarked = Boolean(payload.bookmarked);
    renderPassageCard(payload);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (hasServerless) {
      // Refresh local history list silently
      callServerless('getBootstrap', {}).then((boot) => {
        state.history = boot.history || [];
        renderHistory();
      }).catch(() => {});
    }
  } catch (err) {
    stage.innerHTML = `
      <p class="muted">Could not load ${escapeHtml(col)} (${escapeHtml(ref)}). Please check your connection or try another passage.</p>
      <div><button type="button" class="btn btn-soft" id="btn-retry-passage">↻ Retry</button></div>
    `;
    $('btn-retry-passage')?.addEventListener('click', () => openPassage(col, ref));
  }
}

async function fetchPassageDirect(col, ref) {
  const parts = String(ref).split('/').filter(Boolean);
  if (col === 'bhagavad-gita') {
    const ch = Number(parts[0] || 2);
    const v = Number(parts[1] || 47);
    const [chapterMeta, slok] = await Promise.all([
      fetchJson(`/bhagavad-gita/${ch}/`),
      fetchJson(`/bhagavad-gita/${ch}/${v}/`),
    ]);
    return { collection: col, ref: `${ch}/${v}`, bookmarked: false, data: { chapterMeta, slok } };
  }
  if (col === 'upanishads') {
    const slug = parts[0] || 'isha';
    const meta = await fetchJson(`/upanishads/${slug}/`);
    const n = Math.max(1, Math.min(meta.mantra_count, Number(parts[1] || 1)));
    const record = await fetchJson(`/upanishads/${slug}/${n}/`);
    return { collection: col, ref: `${slug}/${n}`, bookmarked: false, data: { meta, record } };
  }
  if (col === 'rigveda') {
    const [m, s, n] = [Number(parts[0] || 1), Number(parts[1] || 1), Number(parts[2] || 1)];
    const [mandalaMeta, suktaMeta, mantra] = await Promise.all([
      fetchJson(`/rigveda/${m}/`),
      fetchJson(`/rigveda/${m}/${s}/`).catch(() => null),
      fetchJson(`/rigveda/${m}/${s}/${n}/`),
    ]);
    return { collection: col, ref: `${m}/${s}/${n}`, bookmarked: false, data: { mandalaMeta, maxMantra: suktaMeta?.mantra_count || 20, mantra } };
  }
  if (col === 'yajurveda') {
    const [a, n] = [Number(parts[0] || 1), Number(parts[1] || 1)];
    const mantra = await fetchJson(`/yajurveda/madhyandina/${a}/${n}/`);
    return { collection: col, ref: `${a}/${n}`, bookmarked: false, data: { mantra } };
  }
  if (col === 'samaveda') {
    const n = Number(parts[parts.length - 1] || 1);
    const part = n <= 650 ? 'purvarchika' : 'uttararchika';
    const mantra = await fetchJson(`/samaveda/kauthuma/${part}/${n}/`);
    return { collection: col, ref: `${n}`, bookmarked: false, data: { mantra } };
  }
  const [k, s, n] = [Number(parts[0] || 1), Number(parts[1] || 1), Number(parts[2] || 1)];
  const [suktaMeta, mantra] = await Promise.all([
    fetchJson(`/atharvaveda/shaunaka/${k}/${s}/`).catch(() => null),
    fetchJson(`/atharvaveda/shaunaka/${k}/${s}/${n}/`),
  ]);
  return { collection: col, ref: `${k}/${s}/${n}`, bookmarked: false, data: { maxMantra: suktaMeta?.mantra_count || 20, mantra } };
}

function renderPickers(col, ref) {
  const slot = $('picker-slot');
  const parts = String(ref).split('/').filter(Boolean);

  if (col === 'bhagavad-gita') {
    const ch = Number(parts[0] || 2);
    const v = Number(parts[1] || 47);
    const maxV = GITA_COUNTS[ch - 1] || 47;
    slot.innerHTML = `
      <select id="pick-ch" aria-label="Chapter">
        ${GITA_COUNTS.map((cnt, idx) => `<option value="${idx + 1}" ${idx + 1 === ch ? 'selected' : ''}>Ch ${idx + 1} (${cnt}v)</option>`).join('')}
      </select>
      <select id="pick-v" aria-label="Verse">
        ${Array.from({ length: maxV + 1 }, (_, i) => `<option value="${i + 1}" ${i + 1 === v ? 'selected' : ''}>${i + 1 > maxV ? 'Colophon' : `Verse ${i + 1}`}</option>`).join('')}
      </select>
    `;
    $('pick-ch').addEventListener('change', (e) => openPassage('bhagavad-gita', `${e.target.value}/1`));
    $('pick-v').addEventListener('change', (e) => openPassage('bhagavad-gita', `${ch}/${e.target.value}`));
    $('step-label').textContent = `BG ${ch}.${v}`;
  } else if (col === 'upanishads') {
    const slug = parts[0] || 'isha';
    const num = Number(parts[1] || 1);
    const works = state.upanishads.length ? state.upanishads : [{ id: 'isha', title: 'Isha Upanishad', mantra_count: 18 }];
    const currentWork = works.find((w) => w.id === slug) || works[0];
    const maxN = currentWork?.mantra_count || 18;
    slot.innerHTML = `
      <select id="pick-up-work" aria-label="Upanishad">
        ${works.map((w) => `<option value="${escapeHtml(w.id)}" ${w.id === slug ? 'selected' : ''}>${escapeHtml(w.title)}</option>`).join('')}
      </select>
      <select id="pick-up-num" aria-label="Mantra">
        ${Array.from({ length: maxN }, (_, i) => `<option value="${i + 1}" ${i + 1 === num ? 'selected' : ''}>Record ${i + 1}</option>`).join('')}
      </select>
    `;
    $('pick-up-work').addEventListener('change', (e) => openPassage('upanishads', `${e.target.value}/1`));
    $('pick-up-num').addEventListener('change', (e) => openPassage('upanishads', `${slug}/${e.target.value}`));
    $('step-label').textContent = `${slug} #${num}`;
  } else if (col === 'rigveda') {
    const [m, s, n] = [Number(parts[0] || 1), Number(parts[1] || 1), Number(parts[2] || 1)];
    slot.innerHTML = `
      <select id="pick-rv-m" aria-label="Mandala">
        ${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}" ${i + 1 === m ? 'selected' : ''}>Mandala ${i + 1}</option>`).join('')}
      </select>
      <input id="pick-rv-s" type="number" min="1" max="191" value="${s}" style="max-width:92px" aria-label="Sukta" />
      <input id="pick-rv-n" type="number" min="1" max="100" value="${n}" style="max-width:92px" aria-label="Mantra" />
    `;
    const go = () => openPassage('rigveda', `${$('pick-rv-m').value}/${$('pick-rv-s').value || 1}/${$('pick-rv-n').value || 1}`);
    $('pick-rv-m').addEventListener('change', () => openPassage('rigveda', `${$('pick-rv-m').value}/1/1`));
    $('pick-rv-s').addEventListener('change', go);
    $('pick-rv-n').addEventListener('change', go);
    $('step-label').textContent = `RV ${m}.${s}.${n}`;
  } else if (col === 'yajurveda') {
    const [a, n] = [Number(parts[0] || 1), Number(parts[1] || 1)];
    const maxN = YAJ_COUNTS[a - 1] || 31;
    slot.innerHTML = `
      <select id="pick-yv-a" aria-label="Adhyaya">
        ${YAJ_COUNTS.map((cnt, i) => `<option value="${i + 1}" ${i + 1 === a ? 'selected' : ''}>Adhyaya ${i + 1} (${cnt})</option>`).join('')}
      </select>
      <select id="pick-yv-n" aria-label="Mantra">
        ${Array.from({ length: maxN }, (_, i) => `<option value="${i + 1}" ${i + 1 === n ? 'selected' : ''}>Mantra ${i + 1}</option>`).join('')}
      </select>
    `;
    $('pick-yv-a').addEventListener('change', (e) => openPassage('yajurveda', `${e.target.value}/1`));
    $('pick-yv-n').addEventListener('change', (e) => openPassage('yajurveda', `${a}/${e.target.value}`));
    $('step-label').textContent = `YV ${a}.${n}`;
  } else if (col === 'samaveda') {
    const n = Number(parts[parts.length - 1] || 1);
    slot.innerHTML = `
      <select id="pick-sv-part" aria-label="Archika">
        <option value="1" ${n <= 650 ? 'selected' : ''}>Purvarchika (1–650)</option>
        <option value="651" ${n > 650 ? 'selected' : ''}>Uttararchika (651–1875)</option>
      </select>
      <input id="pick-sv-n" type="number" min="1" max="1875" value="${n}" style="max-width:110px" aria-label="Mantra Number" />
    `;
    $('pick-sv-part').addEventListener('change', (e) => openPassage('samaveda', e.target.value));
    $('pick-sv-n').addEventListener('change', (e) => openPassage('samaveda', e.target.value || '1'));
    $('step-label').textContent = `SV #${n}`;
  } else if (col === 'atharvaveda') {
    const [k, s, n] = [Number(parts[0] || 1), Number(parts[1] || 1), Number(parts[2] || 1)];
    slot.innerHTML = `
      <select id="pick-av-k" aria-label="Kanda">
        ${Array.from({ length: 20 }, (_, i) => `<option value="${i + 1}" ${i + 1 === k ? 'selected' : ''}>Kanda ${i + 1}</option>`).join('')}
      </select>
      <input id="pick-av-s" type="number" min="1" max="143" value="${s}" style="max-width:92px" aria-label="Sukta" />
      <input id="pick-av-n" type="number" min="1" max="100" value="${n}" style="max-width:92px" aria-label="Mantra" />
    `;
    const go = () => openPassage('atharvaveda', `${$('pick-av-k').value}/${$('pick-av-s').value || 1}/${$('pick-av-n').value || 1}`);
    $('pick-av-k').addEventListener('change', () => openPassage('atharvaveda', `${$('pick-av-k').value}/1/1`));
    $('pick-av-s').addEventListener('change', go);
    $('pick-av-n').addEventListener('change', go);
    $('step-label').textContent = `AV ${k}.${s}.${n}`;
  }
}

function renderPassageCard(payload) {
  const stage = $('verse-stage');
  const col = payload.collection;
  const d = payload.data;

  let badge = '';
  let sanskrit = '';
  let iast = '';
  let blocks = [];
  let title = '';
  let shareQ = '';
  let authorPills = '';

  if (col === 'bhagavad-gita') {
    const { chapterMeta, slok } = d;
    title = `Bhagavad Gita ${slok.chapter}.${slok.verse}`;
    badge = `🕉 ${title} · ${chapterMeta?.translation || ''}`;
    sanskrit = slok.slok || '';
    iast = slok.iast || slok.transliteration || '';
    shareQ = `bg ${slok.chapter}.${slok.verse}`;

    const availableAuthors = state.authors.filter((a) => {
      const entry = slok[a.key];
      return entry && [entry.et, entry.ht, entry.ec, entry.hc, entry.sc].some((t) => t && !/did not comment/i.test(t));
    });

    authorPills = `
      <div class="author-pills" aria-label="Commentators">
        ${availableAuthors
          .map(
            (a) =>
              `<button type="button" class="chip ${a.key === state.author ? 'active' : ''}" data-pick-author="${escapeHtml(a.key)}">${escapeHtml(a.name)}</button>`
          )
          .join('')}
      </div>
    `;

    const active = slok[state.author] || slok.siva;
    const en = active?.et && !/did not comment/i.test(active.et) ? active.et : slok.siva?.et;
    const hi = active?.ht && !/did not comment/i.test(active.ht) ? active.ht : slok.tej?.ht;
    const comm = [active?.ec, active?.hc, active?.sc].find((t) => t && !/did not comment/i.test(t));

    if (state.langPref !== 'en' && hi && !/did not comment/i.test(hi)) {
      blocks.push({ label: `Hindi · ${active?.ht ? active.author : slok.tej?.author || ''}`, text: hi });
    }
    if (state.langPref !== 'hi' && en && !/did not comment/i.test(en)) {
      blocks.push({ label: `English · ${active?.et ? active.author : slok.siva?.author || ''}`, text: en });
    }
    if (comm) {
      blocks.push({ label: `Commentary · ${active?.author || ''}`, text: comm, collapsible: true });
    }
  } else if (col === 'upanishads') {
    const { meta, record } = d;
    title = `${meta.title} #${record.number}`;
    badge = `🪷 ${title} · ${meta.veda || ''}`;
    sanskrit = record.text || '';
    iast = record.iast || '';
    shareQ = `${meta.id} ${record.number}`;
    if (meta.numbering_note) {
      blocks.push({ label: 'Edition Note', text: meta.numbering_note });
    }
  } else {
    const m = d.mantra;
    title = `${col.toUpperCase()} ${payload.ref.replace(/\//g, '.')}`;
    badge = `${state.collections.find((c) => c.id === col)?.emoji || '📜'} ${title}`;
    sanskrit = m.text || '';
    iast = m.iast || '';
    shareQ = `${col} ${payload.ref.replace(/\//g, '.')}`;
    if (state.langPref !== 'en' && m.translations?.hi) {
      blocks.push({ label: 'Hindi Translation', text: m.translations.hi });
    }
    if (state.langPref !== 'hi' && m.translations?.en) {
      blocks.push({ label: 'English Translation', text: m.translations.en });
    }
    if (m.source_note) blocks.push({ label: 'Editorial Note', text: m.source_note });
  }

  stage.innerHTML = `
    <div class="verse-header">
      <span class="verse-badge">${escapeHtml(badge)}</span>
      <button type="button" class="chip ${state.bookmarked ? 'active' : ''}" id="btn-bookmark-verse">
        ${state.bookmarked ? '✅ Saved' : '🔖 Save'}
      </button>
    </div>
    ${authorPills}
    <div class="sanskrit-block" lang="sa">${escapeHtml(sanskrit)}</div>
    ${iast ? `<div class="iast-block">${escapeHtml(iast)}</div>` : ''}
    ${blocks
      .map((b) =>
        b.collapsible
          ? `
      <details class="translation-card commentary-details" ${window.innerWidth >= 860 ? 'open' : ''}>
        <summary class="commentary-summary">
          <span>📖 ${escapeHtml(b.label)}</span>
          <span aria-hidden="true">▾</span>
        </summary>
        <div class="commentary-body">
          <p>${escapeHtml(b.text)}</p>
        </div>
      </details>
    `
          : `
      <div class="translation-card">
        <h4>${escapeHtml(b.label)}</h4>
        <p>${escapeHtml(b.text)}</p>
      </div>
    `
      )
      .join('')}
    <div class="verse-actions">
      <button type="button" class="btn btn-soft" id="btn-copy-verse">📋 Copy</button>
      ${hasServerless ? `<button type="button" class="btn btn-primary" id="btn-send-chat">💬 Send to Chat</button>` : ''}
      ${tg?.switchInlineQuery ? `<button type="button" class="btn btn-soft" id="btn-share-inline">📤 Share Inline</button>` : ''}
    </div>
  `;

  stage.querySelectorAll('[data-pick-author]').forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('light');
      state.author = btn.dataset.pickAuthor;
      renderPassageCard(payload);
    });
  });

  $('btn-bookmark-verse')?.addEventListener('click', () =>
    toggleBookmarkAction(col, payload.ref, title, blocks[0]?.text || sanskrit)
  );

  $('btn-copy-verse')?.addEventListener('click', async () => {
    const txt = `${title}\n${sanskrit}\n${blocks[0]?.text || iast}`;
    try {
      await navigator.clipboard.writeText(txt);
      showToast('Copied to clipboard 📋');
    } catch {
      showToast('Copy not permitted in this browser');
    }
  });

  $('btn-send-chat')?.addEventListener('click', async () => {
    try {
      await callServerless('sendToChat', { collection: col, ref: payload.ref });
      showToast('Sent to your Telegram chat ✅');
    } catch {
      showToast('Could not send to chat');
    }
  });

  $('btn-share-inline')?.addEventListener('click', () => {
    tg.switchInlineQuery(shareQ);
  });
}

async function toggleBookmarkAction(col, ref, title, snippet = '') {
  haptic('medium');
  if (!hasServerless) {
    showToast('Open inside Telegram to sync bookmarks');
    return;
  }
  try {
    const res = await callServerless('toggleBookmark', { collection: col, ref, title, snippet });
    state.bookmarked = res.saved;
    state.bookmarks = res.bookmarks || [];
    renderBookmarks();
    if (state.currentData && state.col === col && state.ref === ref) {
      renderPassageCard(state.currentData);
    }
    showToast(res.saved ? 'Saved to Bookmarks 🔖' : 'Removed from Bookmarks');
  } catch {
    showToast('Bookmark update failed');
  }
}

function stepCurrent(delta) {
  const parts = String(state.ref).split('/').filter(Boolean);
  if (state.col === 'bhagavad-gita') {
    let ch = Number(parts[0] || 2);
    let v = Number(parts[1] || 47) + delta;
    if (v > GITA_COUNTS[ch - 1]) {
      ch = ch < 18 ? ch + 1 : 1;
      v = 1;
    } else if (v < 1) {
      ch = ch > 1 ? ch - 1 : 18;
      v = GITA_COUNTS[ch - 1];
    }
    openPassage('bhagavad-gita', `${ch}/${v}`);
  } else if (state.col === 'upanishads') {
    const slug = parts[0] || 'isha';
    const max = state.currentData?.data?.meta?.mantra_count || 18;
    let n = Number(parts[1] || 1) + delta;
    if (n > max) n = 1;
    if (n < 1) n = max;
    openPassage('upanishads', `${slug}/${n}`);
  } else if (state.col === 'yajurveda') {
    const a = Number(parts[0] || 1);
    const max = YAJ_COUNTS[a - 1] || 31;
    let n = Number(parts[1] || 1) + delta;
    if (n > max) n = 1;
    if (n < 1) n = max;
    openPassage('yajurveda', `${a}/${n}`);
  } else if (state.col === 'samaveda') {
    let n = Number(parts[parts.length - 1] || 1) + delta;
    if (n > 1875) n = 1;
    if (n < 1) n = 1875;
    openPassage('samaveda', `${n}`);
  } else {
    const p0 = Number(parts[0] || 1);
    const p1 = Number(parts[1] || 1);
    const max = state.currentData?.data?.maxMantra || 20;
    let n = Number(parts[2] || 1) + delta;
    if (n > max) n = 1;
    if (n < 1) n = max;
    openPassage(state.col, `${p0}/${p1}/${n}`);
  }
}

async function runSearch(query) {
  const q = String(query || '').trim();
  if (!q) return;
  $('search-input').value = q;
  switchTab('search');

  const out = $('search-results');
  out.innerHTML = `<div class="glass" style="padding:16px"><div class="sk sk-title"></div><div class="sk sk-line" style="margin-top:10px"></div></div>`;

  try {
    let results = [];
    if (hasServerless) {
      const res = await callServerless('searchScriptures', { query: q, scope: state.searchScope });
      results = res.results || [];
    } else {
      if (!state.dataJsonCache) {
        state.dataJsonCache = await fetchJson('/data.json');
      }
      const terms = q.toLowerCase().split(/\s+/);
      for (const p of state.dataJsonCache) {
        const hay = `${p.title} ${p.content}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) continue;
        const clean = p.url.replace(/^\/docs\//, '').replace(/\/$/, '').split('/');
        const col = clean[0];
        if (!DEFAULT_COLLECTIONS.some((c) => c.id === col)) continue;
        if (state.searchScope !== 'all' && state.searchScope !== col) continue;
        let rest = clean.slice(1);
        if (col === 'yajurveda' && rest[0] === 'madhyandina') rest = rest.slice(1);
        if (col === 'samaveda' && rest[0] === 'kauthuma') {
          rest = rest[1] === 'uttararchika' ? [rest[2] || '651'] : [rest[2] || '1'];
        }
        if (col === 'atharvaveda' && rest[0] === 'shaunaka') rest = rest.slice(1);
        results.push({
          collection: col,
          refKey: rest.join('/') || '1',
          title: p.title,
          snippet: p.content.slice(0, 180),
        });
        if (results.length >= 25) break;
      }
    }

    if (!results.length) {
      out.innerHTML = `<div class="glass" style="padding:18px"><p class="muted" style="margin:0">No matches found for "${escapeHtml(q)}". Try <code>2.47</code>, <code>karma</code>, <code>isha 1</code>, or <code>peace</code>.</p></div>`;
      return;
    }

    out.innerHTML = results
      .map(
        (r) => `
        <button type="button" class="result-item" data-sr-col="${escapeHtml(r.collection)}" data-sr-ref="${escapeHtml(r.refKey)}">
          <div>
            <h4>${escapeHtml(r.title)}</h4>
            <p>${escapeHtml(r.snippet || '')}</p>
          </div>
          <span class="muted">→</span>
        </button>
      `
      )
      .join('');
    out.querySelectorAll('[data-sr-col]').forEach((btn) => {
      btn.addEventListener('click', () => openPassage(btn.dataset.srCol, btn.dataset.srRef));
    });
  } catch {
    out.innerHTML = `<div class="glass" style="padding:18px"><p class="muted">Search failed — please try again.</p></div>`;
  }
}

function openRandomGita() {
  const ch = Math.floor(Math.random() * 18) + 1;
  const v = Math.floor(Math.random() * GITA_COUNTS[ch - 1]) + 1;
  openPassage('bhagavad-gita', `${ch}/${v}`);
}

function renderBrowserDrawer() {
  const drawer = $('browser-drawer');
  if (state.col === 'bhagavad-gita') {
    drawer.innerHTML = `
      <div class="section-head" style="margin:0"><strong>Bhagavad Gita · 18 Chapters</strong><span class="muted">Tap to jump</span></div>
      <div class="drawer-grid">
        ${GITA_COUNTS.map((cnt, i) => `<button type="button" class="chip" data-dr-ref="${i + 1}/1">Ch ${i + 1} (${cnt}v)</button>`).join('')}
      </div>
    `;
  } else if (state.col === 'upanishads') {
    const works = state.upanishads.length ? state.upanishads : [{ id: 'isha', title: 'Isha Upanishad', mantra_count: 18 }];
    drawer.innerHTML = `
      <div class="section-head" style="margin:0"><strong>All ${works.length} Upanishads</strong><input id="up-filter" type="search" placeholder="Filter Upanishad..." style="max-width:220px;min-height:36px;padding:6px 10px" /></div>
      <div class="drawer-grid" id="up-drawer-grid">
        ${works.map((w) => `<button type="button" class="chip" data-dr-ref="${escapeHtml(w.id)}/1">${escapeHtml(w.title.replace(/ Upanishad$/i, ''))} (${w.mantra_count})</button>`).join('')}
      </div>
    `;
    $('up-filter')?.addEventListener('input', (ev) => {
      const f = ev.target.value.trim().toLowerCase();
      drawer.querySelectorAll('#up-drawer-grid button').forEach((b) => {
        b.style.display = b.textContent.toLowerCase().includes(f) ? '' : 'none';
      });
    });
  } else if (state.col === 'rigveda') {
    drawer.innerHTML = `
      <div class="section-head" style="margin:0"><strong>Rigveda · 10 Mandalas</strong></div>
      <div class="drawer-grid">
        ${Array.from({ length: 10 }, (_, i) => `<button type="button" class="chip" data-dr-ref="${i + 1}/1/1">Mandala ${i + 1}</button>`).join('')}
      </div>
    `;
  } else if (state.col === 'yajurveda') {
    drawer.innerHTML = `
      <div class="section-head" style="margin:0"><strong>Yajurveda · 40 Adhyayas</strong></div>
      <div class="drawer-grid">
        ${YAJ_COUNTS.map((c, i) => `<button type="button" class="chip" data-dr-ref="${i + 1}/1">Adh ${i + 1} (${c})</button>`).join('')}
      </div>
    `;
  } else if (state.col === 'samaveda') {
    drawer.innerHTML = `
      <div class="section-head" style="margin:0"><strong>Samaveda · Archikas</strong></div>
      <div class="drawer-grid">
        <button type="button" class="chip" data-dr-ref="1">Purvarchika (1–650)</button>
        <button type="button" class="chip" data-dr-ref="651">Uttararchika (651–1875)</button>
      </div>
    `;
  } else {
    drawer.innerHTML = `
      <div class="section-head" style="margin:0"><strong>Atharvaveda · 20 Kandas</strong></div>
      <div class="drawer-grid">
        ${Array.from({ length: 20 }, (_, i) => `<button type="button" class="chip" data-dr-ref="${i + 1}/1/1">Kanda ${i + 1}</button>`).join('')}
      </div>
    `;
  }
  drawer.querySelectorAll('[data-dr-ref]').forEach((b) => {
    b.addEventListener('click', () => {
      drawer.classList.remove('open');
      openPassage(state.col, b.dataset.drRef);
    });
  });
}

async function init() {
  setScale(localStorage.getItem('vs_scale') || 'md');

  if (tg) {
    tg.ready();
    tg.expand?.();
    syncTheme();
    tg.onEvent?.('themeChanged', syncTheme);
    tg.BackButton?.onClick?.(() => switchTab('explore'));
  } else {
    syncTheme();
  }

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-set-scale]').forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('light');
      setScale(btn.dataset.setScale);
    });
  });

  document.querySelectorAll('[data-open-url]').forEach((btn) => {
    btn.addEventListener('click', () => openExternalUrl(btn.dataset.openUrl));
  });

  $('btn-theme-toggle').addEventListener('click', () => {
    const nextLight = !document.documentElement.classList.contains('theme-light');
    localStorage.setItem('vs_theme', nextLight ? 'light' : 'dark');
    applyThemeChrome(nextLight);
    haptic('light');
  });

  document.addEventListener('keydown', (ev) => {
    if (state.tab !== 'reader') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (ev.key === 'ArrowLeft') stepCurrent(-1);
    else if (ev.key === 'ArrowRight') stepCurrent(1);
  });

  $('btn-random-top').addEventListener('click', openRandomGita);
  $('btn-random-hero').addEventListener('click', openRandomGita);
  $('btn-quick-search').addEventListener('click', () => {
    switchTab('search');
    $('search-input').focus();
  });

  $('btn-prev-verse').addEventListener('click', () => stepCurrent(-1));
  $('btn-next-verse').addEventListener('click', () => stepCurrent(1));
  $('btn-toggle-drawer').addEventListener('click', () => {
    const drawer = $('browser-drawer');
    const willOpen = !drawer.classList.contains('open');
    drawer.classList.toggle('open', willOpen);
    if (willOpen) renderBrowserDrawer();
    haptic('light');
  });
  $('reader-col-select').addEventListener('change', (e) => {
    $('browser-drawer').classList.remove('open');
    const col = e.target.value;
    const def = col === 'bhagavad-gita' ? '1/1' : col === 'upanishads' ? 'isha/1' : col === 'samaveda' ? '1' : col === 'yajurveda' ? '1/1' : '1/1/1';
    openPassage(col, def);
  });

  $('quick-jump-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = $('quick-jump-input').value.trim();
    if (!val) return;
    const gMatch = val.match(/^(?:bg|gita)?\s*(\d{1,2})[\s.:/,-]+(\d{1,2})$/i);
    if (gMatch) {
      openPassage('bhagavad-gita', `${gMatch[1]}/${gMatch[2]}`);
      return;
    }
    if (hasServerless) {
      try {
        const res = await callServerless('searchScriptures', { query: val, scope: 'all' });
        if (res.directHit) {
          openPassage(res.directHit.collection, res.directHit.refKey);
          return;
        }
      } catch {}
    }
    runSearch(val);
  });

  $('search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    runSearch($('search-input').value);
  });

  $('search-scopes').querySelectorAll('[data-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.searchScope = btn.dataset.scope;
      $('search-scopes').querySelectorAll('[data-scope]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if ($('search-input').value.trim()) runSearch($('search-input').value);
    });
  });

  document.querySelectorAll('.suggestion').forEach((btn) => {
    btn.addEventListener('click', () => runSearch(btn.dataset.q));
  });

  $('btn-save-prefs').addEventListener('click', async () => {
    state.langPref = $('pref-lang').value;
    state.author = $('pref-author').value;
    state.dailySub = $('pref-daily').value === 'on';
    state.dailyHourUtc = Number($('pref-hour').value);

    if (!hasServerless) {
      showToast('Preferences applied locally');
      return;
    }
    try {
      await callServerless('saveSettings', {
        langPref: state.langPref,
        gitaAuthor: state.author,
        dailySub: state.dailySub,
        dailyHourUtc: state.dailyHourUtc,
      });
      $('prefs-status').textContent = 'Saved ✓';
      showToast('Preferences saved to Telegram cloud ✅');
    } catch {
      showToast('Could not save preferences');
    }
  });

  renderCollections();
  populatePrefsForm();

  // Bootstrap from Telegram Serverless (or public fallback)
  let dailyRef = { chapter: 2, verse: 47 };
  try {
    if (hasServerless) {
      const boot = await callServerless('getBootstrap', {});
      if (boot.user) {
        state.langPref = boot.user.langPref || 'both';
        state.author = boot.user.gitaAuthor || 'siva';
        state.dailySub = Boolean(boot.user.dailySub);
        state.dailyHourUtc = boot.user.dailyHourUtc ?? 2;
      }
      if (boot.authors || boot.gitaAuthors) state.authors = boot.gitaAuthors;
      if (boot.collections) state.collections = boot.collections;
      if (boot.upanishads) state.upanishads = boot.upanishads;
      state.bookmarks = boot.bookmarks || [];
      state.history = boot.history || [];
      if (boot.daily?.slok) {
        dailyRef = { chapter: boot.daily.chapter, verse: boot.daily.verse };
        $('daily-ref-badge').textContent = `BG ${dailyRef.chapter}.${dailyRef.verse}`;
        document.querySelector('.hero-sanskrit').textContent = boot.daily.slok.slok;
        $('daily-translation').textContent = boot.daily.slok.siva?.et || boot.daily.slok.tej?.ht || '';
      }
      renderCollections();
      renderHistory();
      renderBookmarks();
      populatePrefsForm();
    } else {
      const [slok, upList] = await Promise.all([
        fetchJson('/bhagavad-gita/2/47/'),
        fetchJson('/upanishads/').catch(() => []),
      ]);
      state.upanishads = upList;
      $('daily-ref-badge').textContent = 'BG 2.47';
      document.querySelector('.hero-sanskrit').textContent = slok.slok;
      $('daily-translation').textContent = slok.siva?.et || '';
    }
  } catch {}

  $('btn-read-daily').addEventListener('click', () => {
    openPassage('bhagavad-gita', `${dailyRef.chapter}/${dailyRef.verse}`);
  });

  // Check URL deep-link query params (?col=...&ref=...) or start_param or #saved
  const params = new URLSearchParams(window.location.search);
  const paramCol = params.get('col');
  const paramRef = params.get('ref');
  const startParam = tg?.initDataUnsafe?.start_param || '';
  if (paramCol && paramRef) {
    openPassage(paramCol, paramRef);
  } else if (paramCol) {
    const def = paramCol === 'bhagavad-gita' ? '1/1' : paramCol === 'upanishads' ? 'isha/1' : paramCol === 'samaveda' ? '1' : '1/1/1';
    openPassage(paramCol, def);
  } else if (startParam.startsWith('gita_')) {
    openPassage('bhagavad-gita', startParam.slice(5).replace(/_/g, '/'));
  } else if (startParam.startsWith('up_')) {
    openPassage('upanishads', startParam.slice(3).replace(/_/g, '/'));
  } else if (window.location.hash === '#saved') {
    switchTab('saved');
  }
}

init();
