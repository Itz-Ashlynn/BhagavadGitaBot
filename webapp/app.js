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
  const bgHex = isLight ? '#f6f2ea' : '#0f0e0d';
  const headerHex = isLight ? '#fdfaf5' : '#141210';
  document.documentElement.classList.toggle('theme-light', isLight);
  const toggleEl = $('theme-toggle-checkbox');
  if (toggleEl) toggleEl.checked = Boolean(isLight);
  const meta = $('meta-theme-color');
  if (meta) meta.setAttribute('content', bgHex);
  try {
    tg?.setBackgroundColor?.(bgHex);
    tg?.setHeaderColor?.(headerHex);
  } catch {}
}

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function getWebDailyGitaRef() {
  const now = new Date();
  const startOfYear = Date.UTC(now.getUTCFullYear(), 0, 1);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dayNum = Math.floor((today - startOfYear) / 86400000);
  let idx = ((now.getUTCFullYear() * 137 + dayNum * 79) % 701 + 701) % 701;
  for (let i = 0; i < GITA_COUNTS.length; i++) {
    if (idx < GITA_COUNTS[i]) return { chapter: i + 1, verse: idx + 1 };
    idx -= GITA_COUNTS[i];
  }
  return { chapter: 2, verse: 47 };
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
      (c) => `
      <button type="button" class="col-card" data-open-col="${escapeHtml(c.id)}">
        <span class="col-sa" lang="sa">${escapeHtml(c.sa)}</span>
        <h4>${escapeHtml(c.title)}</h4>
        <p class="col-sub">${escapeHtml(c.subtitle)}</p>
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

function renderChapterDensityChart(highlightChapter = 2) {
  const svg = $('gita-density-svg');
  if (!svg) return;
  const W = 640;
  const H = 200;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxVal = 80;

  const pts = GITA_COUNTS.map((cnt, i) => {
    const x = padL + (i / (GITA_COUNTS.length - 1)) * plotW;
    const y = padT + (1 - cnt / maxVal) * plotH;
    return { ch: i + 1, cnt, x, y };
  });

  // Smooth cubic curve path
  let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    linePath += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(H - padB).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(H - padB).toFixed(1)} Z`;

  const gridLines = [20, 40, 60, 80]
    .map((val) => {
      const y = (padT + (1 - val / maxVal) * plotH).toFixed(1);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 4" />
        <text x="${padL - 8}" y="${Number(y) + 3}" text-anchor="end" fill="currentColor" fill-opacity="0.45" font-family="JetBrains Mono, monospace" font-size="10">${val}</text>
      `;
    })
    .join('');

  const axisLabels = [1, 6, 12, 18]
    .map((ch) => {
      const p = pts[ch - 1];
      return `<text x="${p.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="currentColor" fill-opacity="0.55" font-family="JetBrains Mono, monospace" font-size="10">Ch ${ch}</text>`;
    })
    .join('');

  const dots = pts
    .map((p) => {
      const active = p.ch === highlightChapter;
      return `
        <circle
          class="chart-pt"
          data-chart-ch="${p.ch}"
          data-chart-cnt="${p.cnt}"
          cx="${p.x.toFixed(1)}"
          cy="${p.y.toFixed(1)}"
          r="${active ? 5 : 3}"
          fill="${active ? '#d9945a' : '#efe9de'}"
          fill-opacity="${active ? 1 : 0.65}"
          stroke="${active ? '#161412' : 'none'}"
          stroke-width="1.5"
        />
      `;
    })
    .join('');

  svg.innerHTML = `
    <defs>
      <linearGradient id="gitaAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#d9945a" stop-opacity="0.28" />
        <stop offset="100%" stop-color="#d9945a" stop-opacity="0" />
      </linearGradient>
    </defs>
    ${gridLines}
    <path d="${areaPath}" fill="url(#gitaAreaGrad)" />
    <path d="${linePath}" fill="none" stroke="#d9945a" stroke-width="2" stroke-linecap="round" />
    ${axisLabels}
    ${dots}
  `;

  const metaEl = $('chart-hover-meta');
  svg.querySelectorAll('[data-chart-ch]').forEach((dot) => {
    dot.addEventListener('mouseenter', () => {
      if (metaEl) metaEl.textContent = `Chapter ${dot.dataset.chartCh} · ${dot.dataset.chartCnt} verses — click to read`;
    });
    dot.addEventListener('click', () => {
      openPassage('bhagavad-gita', `${dot.dataset.chartCh}/1`);
    });
  });
}

function attachSpotlight() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let rafId = 0;
  document.addEventListener('mousemove', (ev) => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      const target = ev.target?.closest?.('.spotlight-surface');
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const x = ((ev.clientX - rect.left) / rect.width) * 100;
      const y = ((ev.clientY - rect.top) / rect.height) * 100;
      target.style.setProperty('--mx', `${x.toFixed(1)}%`);
      target.style.setProperty('--my', `${y.toFixed(1)}%`);
    });
  }, { passive: true });
}

function renderHistory() {
  const wrap = $('history-chips');
  if (!wrap) return;
  if (!state.history?.length) {
    wrap.innerHTML = `<div class="panel-sub" style="padding:12px">No recent verses yet. Open any chapter or verse to begin.</div>`;
    return;
  }
  wrap.innerHTML = state.history
    .slice(0, 6)
    .map(
      (h, idx) => `
      <button type="button" class="list-row" data-hist-col="${escapeHtml(h.collection)}" data-hist-ref="${escapeHtml(h.refKey)}">
        <span class="row-num">${String(idx + 1).padStart(2, '0')}</span>
        <div class="row-copy">
          <strong>${escapeHtml(h.title)}</strong>
          <small>${escapeHtml(h.collection)}</small>
        </div>
        <span class="row-ref">${escapeHtml(String(h.refKey).replace(/\//g, '.'))}</span>
        <span class="row-go" aria-hidden="true">→</span>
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
    list.innerHTML = `<div class="glass-surface" style="padding:16px"><p class="panel-sub" style="margin:0">No saved bookmarks yet. Select Save while reading any passage.</p></div>`;
    return;
  }
  list.innerHTML = state.bookmarks
    .map(
      (bm) => `
      <div class="result-item">
        <button type="button" class="clean-row-open" style="flex:1;background:none;border:none;color:inherit;text-align:left;cursor:pointer;padding:0" data-bm-open="${escapeHtml(bm.collection)}" data-bm-ref="${escapeHtml(bm.refKey)}">
          <div>
            <h4>${escapeHtml(bm.title)}</h4>
            <p>${escapeHtml(bm.snippet || bm.refKey)}</p>
          </div>
        </button>
        <button type="button" class="icon-circle-btn" data-bm-del="${escapeHtml(bm.collection)}" data-bm-del-ref="${escapeHtml(bm.refKey)}" title="Remove bookmark" aria-label="Remove bookmark">×</button>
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
  const dailyChk = $('pref-daily-check');
  if (dailyChk) dailyChk.checked = Boolean(state.dailySub);
  const dailyLbl = $('pref-daily-label');
  if (dailyLbl) dailyLbl.textContent = state.dailySub ? 'Active (Daily UTC)' : 'Paused';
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
    <div class="loading-stage">
      <div class="ui-loader" aria-hidden="true"></div>
      <div class="skeleton-loader" style="width:100%">
        <div class="sk sk-title"></div>
        <div class="sk sk-line"></div>
        <div class="sk sk-line short"></div>
      </div>
    </div>
  `;
  renderPickers(col, ref);

  try {
    let payload;
    if (hasServerless) {
      payload = await callServerless('getPassage', { collection: col, ref });
    } else {
      payload = await fetchPassageDirect(col, ref);
      payload.bookmarked = state.bookmarks.some(
        (b) => b.collection === col && String(b.refKey) === String(payload.ref)
      );
      const niceTitle = `${DEFAULT_COLLECTIONS.find((c) => c.id === col)?.title || col} ${String(payload.ref).replace(/\//g, '.')}`;
      state.history = [
        { collection: col, refKey: payload.ref, title: niceTitle },
        ...state.history.filter((h) => !(h.collection === col && h.refKey === payload.ref)),
      ].slice(0, 12);
      writeJsonStorage('vs_history', state.history);
      renderHistory();
    }
    state.currentData = payload;
    state.bookmarked = Boolean(payload.bookmarked);
    renderPassageCard(payload);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (hasServerless) {
      callServerless('getBootstrap', {}).then((boot) => {
        state.history = boot.history || [];
        renderHistory();
      }).catch(() => {});
    }
  } catch (err) {
    stage.innerHTML = `
      <p class="panel-sub">Could not load ${escapeHtml(col)} (${escapeHtml(ref)}). Check your connection or choose another reference.</p>
      <div><button type="button" class="btn-secondary-glass compact" id="btn-retry-passage">Retry</button></div>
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
    badge = `${title} · ${chapterMeta?.translation || ''}`;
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
    badge = `${title} · ${meta.veda || ''}`;
    sanskrit = record.text || '';
    iast = record.iast || '';
    shareQ = `${meta.id} ${record.number}`;
    if (meta.numbering_note) {
      blocks.push({ label: 'Edition note', text: meta.numbering_note });
    }
  } else {
    const m = d.mantra;
    title = `${col.toUpperCase()} ${payload.ref.replace(/\//g, '.')}`;
    badge = `${state.collections.find((c) => c.id === col)?.title || col} · ${payload.ref.replace(/\//g, '.')}`;
    sanskrit = m.text || '';
    iast = m.iast || '';
    shareQ = `${col} ${payload.ref.replace(/\//g, '.')}`;
    if (state.langPref !== 'en' && m.translations?.hi) {
      blocks.push({ label: 'Hindi translation', text: m.translations.hi });
    }
    if (state.langPref !== 'hi' && m.translations?.en) {
      blocks.push({ label: 'English translation', text: m.translations.en });
    }
    if (m.source_note) blocks.push({ label: 'Editorial note', text: m.source_note });
  }

  stage.innerHTML = `
    <div class="verse-header">
      <span class="verse-badge">${escapeHtml(badge)}</span>
      <button type="button" class="chip ${state.bookmarked ? 'active' : ''}" id="btn-bookmark-verse">
        ${state.bookmarked ? 'Saved' : 'Save'}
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
          <span>${escapeHtml(b.label)}</span>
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
      <button type="button" class="btn-secondary-glass compact" id="btn-copy-verse">Copy text</button>
      <button type="button" class="btn-secondary-glass compact" id="btn-copy-link">Copy link</button>
      ${hasServerless ? `<button type="button" class="btn-primary-solid compact" id="btn-send-chat">Send to chat</button>` : ''}
      ${tg?.switchInlineQuery ? `<button type="button" class="btn-secondary-glass compact" id="btn-share-inline">Share inline</button>` : ''}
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
      showToast('Copied to clipboard');
    } catch {
      showToast('Copy unavailable in this browser');
    }
  });

  $('btn-copy-link')?.addEventListener('click', async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.search = `?col=${encodeURIComponent(col)}&ref=${encodeURIComponent(payload.ref)}`;
    shareUrl.hash = '';
    try {
      await navigator.clipboard.writeText(shareUrl.toString());
      showToast('Passage link copied');
    } catch {
      showToast('Could not copy link');
    }
  });

  $('btn-send-chat')?.addEventListener('click', async () => {
    try {
      await callServerless('sendToChat', { collection: col, ref: payload.ref });
      showToast('Sent to Telegram chat');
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
    const refStr = String(ref);
    const exists = state.bookmarks.findIndex((b) => b.collection === col && String(b.refKey) === refStr);
    let saved = false;
    if (exists >= 0) {
      state.bookmarks.splice(exists, 1);
    } else {
      state.bookmarks.unshift({
        collection: col,
        refKey: refStr,
        title: title || `${col} ${refStr.replace(/\//g, '.')}`,
        snippet: String(snippet || '').slice(0, 200),
      });
      saved = true;
    }
    writeJsonStorage('vs_bookmarks', state.bookmarks);
    state.bookmarked = saved;
    renderBookmarks();
    if (state.currentData && state.col === col && state.ref === ref) {
      renderPassageCard(state.currentData);
    }
    showToast(saved ? 'Saved to browser bookmarks' : 'Removed from bookmarks');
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
    showToast(res.saved ? 'Saved to bookmarks' : 'Removed from bookmarks');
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

function tryDirectWebRef(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  let m = s.match(/^(?:bg|gita|bhagavad[\s-]?gita)?\s*(\d{1,2})[\s.:/,-]+(\d{1,2})$/i);
  if (m) {
    const ch = Number(m[1]);
    const v = Number(m[2]);
    if (ch >= 1 && ch <= 18 && v >= 1 && v <= (GITA_COUNTS[ch - 1] || 78) + 1) {
      return { collection: 'bhagavad-gita', refKey: `${ch}/${v}`, title: `Bhagavad Gita ${ch}.${v}` };
    }
  }
  m = s.match(/^(?:rigveda|rig|rv)\s+(\d{1,2})(?:[\s.:/,-]+(\d{1,3}))?(?:[\s.:/,-]+(\d{1,3}))?$/i);
  if (m) {
    const ref = `${m[1]}/${m[2] || 1}/${m[3] || 1}`;
    return { collection: 'rigveda', refKey: ref, title: `Rigveda ${ref.replace(/\//g, '.')}` };
  }
  m = s.match(/^(?:yajurveda|yajur|yv)\s+(\d{1,2})(?:[\s.:/,-]+(\d{1,3}))?$/i);
  if (m) {
    const ref = `${m[1]}/${m[2] || 1}`;
    return { collection: 'yajurveda', refKey: ref, title: `Yajurveda ${ref.replace(/\//g, '.')}` };
  }
  m = s.match(/^(?:samaveda|sama|sv)\s+(\d{1,4})$/i);
  if (m) {
    return { collection: 'samaveda', refKey: `${m[1]}`, title: `Samaveda #${m[1]}` };
  }
  m = s.match(/^(?:atharvaveda|atharva|av)\s+(\d{1,2})(?:[\s.:/,-]+(\d{1,3}))?(?:[\s.:/,-]+(\d{1,3}))?$/i);
  if (m) {
    const ref = `${m[1]}/${m[2] || 1}/${m[3] || 1}`;
    return { collection: 'atharvaveda', refKey: ref, title: `Atharvaveda ${ref.replace(/\//g, '.')}` };
  }
  m = s.match(/^([a-z-]+)(?:\s+upanishad)?(?:[\s.:/,-]+(\d{1,4}))?$/i);
  if (m) {
    const slug = m[1].toLowerCase().replace(/upanishad$/, '');
    const work = state.upanishads.find((w) => w.id === slug || w.id.startsWith(slug));
    if (work || slug === 'isha' || slug === 'katha' || slug === 'kena' || slug === 'mundaka') {
      const id = work?.id || slug;
      const n = m[2] || '1';
      return { collection: 'upanishads', refKey: `${id}/${n}`, title: `${work?.title || id} #${n}` };
    }
  }
  return null;
}

async function runSearch(query) {
  const q = String(query || '').trim();
  if (!q) return;
  $('search-input').value = q;
  switchTab('search');

  const out = $('search-results');
  out.innerHTML = `<div class="glass-surface loading-stage" style="padding:20px"><div class="ui-loader" aria-hidden="true"></div></div>`;

  try {
    let results = [];
    if (hasServerless) {
      const res = await callServerless('searchScriptures', { query: q, scope: state.searchScope });
      results = res.results || [];
    } else {
      const direct = tryDirectWebRef(q);
      if (direct && (state.searchScope === 'all' || state.searchScope === direct.collection)) {
        results.push({
          ...direct,
          snippet: 'Direct reference match — tap to open in Reader',
        });
      }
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
      out.innerHTML = `<div class="glass-surface" style="padding:18px"><p class="panel-sub" style="margin:0">No matches found for "${escapeHtml(q)}". Try 2.47, karma, isha 1, or peace.</p></div>`;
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

async function loadPlaygroundSample(col, ref) {
  const prev = $('playground-preview');
  const badge = $('daily-ref-badge');
  if (!prev || !badge) return;
  badge.textContent = `${col === 'bhagavad-gita' ? 'BG' : col.toUpperCase()} ${ref.replace(/\//g, '.')}`;
  prev.dataset.activeCol = col;
  prev.dataset.activeRef = ref;
  prev.innerHTML = `<div class="skeleton-loader"><div class="sk sk-line"></div><div class="sk sk-line short"></div></div>`;
  try {
    const payload = hasServerless
      ? await callServerless('getPassage', { collection: col, ref })
      : await fetchPassageDirect(col, ref);
    let sa = '';
    let en = '';
    if (col === 'bhagavad-gita') {
      sa = payload.data.slok?.slok || '';
      en = payload.data.slok?.siva?.et || payload.data.slok?.tej?.ht || '';
    } else if (col === 'upanishads') {
      sa = payload.data.record?.text || '';
      en = payload.data.record?.iast || payload.data.meta?.title || '';
    } else {
      sa = payload.data.mantra?.text || '';
      en = payload.data.mantra?.translations?.en || payload.data.mantra?.translations?.hi || payload.data.mantra?.iast || '';
    }
    prev.innerHTML = `
      <h4 id="explore-heading" class="hero-sanskrit" lang="sa">${escapeHtml(sa)}</h4>
      <p class="hero-translation" id="daily-translation">${escapeHtml(en)}</p>
    `;
  } catch {
    prev.innerHTML = `<p class="hero-translation">Could not load preview for ${escapeHtml(col)} ${escapeHtml(ref)}.</p>`;
  }
}

async function init() {
  document.body.dataset.env = hasServerless ? 'miniapp' : 'web';
  const syncText = $('sync-badge-text');
  if (syncText) {
    syncText.textContent = hasServerless ? 'Telegram Serverless' : 'Live Vedic API';
  }
  setScale(localStorage.getItem('vs_scale') || 'md');
  attachSpotlight();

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

  // Scriptures glass popover dropdown
  const menuBtn = $('btn-scriptures-menu');
  const popover = $('scriptures-popover');
  const closePopover = () => {
    if (!popover || popover.hidden) return;
    popover.hidden = true;
    menuBtn?.setAttribute('aria-expanded', 'false');
  };
  menuBtn?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const nextOpen = Boolean(popover.hidden);
    popover.hidden = !nextOpen;
    menuBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  });
  document.addEventListener('click', (ev) => {
    if (!ev.target?.closest?.('#scriptures-menu-wrap')) closePopover();
  });

  // Chart / Daily Slok segmented tabs
  $('tab-chart-curve')?.addEventListener('click', () => {
    $('tab-chart-curve')?.classList.add('active');
    $('tab-chart-daily')?.classList.remove('active');
    if ($('chart-panel')) $('chart-panel').hidden = false;
  });
  $('tab-chart-daily')?.addEventListener('click', () => {
    $('tab-chart-daily')?.classList.add('active');
    $('tab-chart-curve')?.classList.remove('active');
    if ($('chart-panel')) $('chart-panel').hidden = true;
  });

  // Notable vs Recent list toggle
  $('btn-list-essential')?.addEventListener('click', () => {
    $('btn-list-essential')?.classList.add('active');
    $('btn-list-recent')?.classList.remove('active');
    if ($('essential-list')) $('essential-list').hidden = false;
    if ($('history-chips')) $('history-chips').hidden = true;
    if ($('rail-list-title')) $('rail-list-title').textContent = 'Essential Verses';
    if ($('rail-list-sub')) $('rail-list-sub').textContent = 'Select a passage to study';
  });
  $('btn-list-recent')?.addEventListener('click', () => {
    $('btn-list-recent')?.classList.add('active');
    $('btn-list-essential')?.classList.remove('active');
    if ($('essential-list')) $('essential-list').hidden = true;
    if ($('history-chips')) $('history-chips').hidden = false;
    if ($('rail-list-title')) $('rail-list-title').textContent = 'Recent Reading';
    if ($('rail-list-sub')) $('rail-list-sub').textContent = 'Pick up where you left off';
    renderHistory();
  });

  document.querySelectorAll('[data-set-scale]').forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('light');
      setScale(btn.dataset.setScale);
    });
  });

  document.querySelectorAll('[data-open-url]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      openExternalUrl(btn.dataset.openUrl);
    });
  });

  document.querySelectorAll('[data-copy-cmd]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const cmd = btn.dataset.copyCmd;
      try {
        await navigator.clipboard.writeText(cmd);
        showToast(`Copied ${cmd}`);
      } catch {
        showToast(cmd);
      }
    });
  });

  document.querySelectorAll('[data-jump-col]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closePopover();
      const [col, ref] = btn.dataset.jumpCol.split('|');
      openPassage(col, ref || '1/1');
    });
  });

  document.querySelectorAll('[data-author-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.author = btn.dataset.authorOpen;
      openPassage('bhagavad-gita', '2/47');
    });
  });

  $('kpi-acharyas-card')?.addEventListener('click', () => {
    openPassage('bhagavad-gita', '2/47');
  });

  $('theme-toggle-checkbox')?.addEventListener('change', (ev) => {
    const nextLight = Boolean(ev.target.checked);
    localStorage.setItem('vs_theme', nextLight ? 'light' : 'dark');
    applyThemeChrome(nextLight);
    haptic('light');
  });

  $('pref-daily-check')?.addEventListener('change', (ev) => {
    const dailyLbl = $('pref-daily-label');
    if (dailyLbl) {
      dailyLbl.textContent = ev.target.checked ? 'Active' : 'Paused';
    }
  });

  let dailyRef = getWebDailyGitaRef();
  renderChapterDensityChart(dailyRef.chapter);

  $('playground-chips')?.querySelectorAll('[data-play]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('playground-chips').querySelectorAll('[data-play]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (btn.dataset.play === 'daily') {
        loadPlaygroundSample('bhagavad-gita', `${dailyRef.chapter}/${dailyRef.verse}`);
      } else {
        const [col, ref] = btn.dataset.play.split('|');
        loadPlaygroundSample(col, ref);
      }
    });
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') closePopover();
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (ev.key === '/' || ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k')) {
      ev.preventDefault();
      switchTab('search');
      $('search-input')?.focus();
      return;
    }
    if (state.tab !== 'reader') return;
    if (ev.key === 'ArrowLeft') stepCurrent(-1);
    else if (ev.key === 'ArrowRight') stepCurrent(1);
  });

  $('btn-header-search')?.addEventListener('click', () => {
    switchTab('search');
    $('search-input')?.focus();
  });
  $('btn-random-top')?.addEventListener('click', openRandomGita);
  $('btn-random-hero')?.addEventListener('click', openRandomGita);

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
    const direct = tryDirectWebRef(val);
    if (direct) {
      openPassage(direct.collection, direct.refKey);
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
    state.dailySub = Boolean($('pref-daily-check')?.checked);
    state.dailyHourUtc = Number($('pref-hour').value);

    if (!hasServerless) {
      writeJsonStorage('vs_prefs', {
        langPref: state.langPref,
        author: state.author,
        dailySub: state.dailySub,
        dailyHourUtc: state.dailyHourUtc,
      });
      $('prefs-status').textContent = 'Preferences saved locally';
      showToast('Preferences saved');
      return;
    }
    try {
      await callServerless('saveSettings', {
        langPref: state.langPref,
        gitaAuthor: state.author,
        dailySub: state.dailySub,
        dailyHourUtc: state.dailyHourUtc,
      });
      $('prefs-status').textContent = 'Synced to Telegram';
      showToast('Preferences saved');
    } catch {
      showToast('Could not save preferences');
    }
  });

  if (!hasServerless) {
    const savedPrefs = readJsonStorage('vs_prefs', null);
    if (savedPrefs) {
      state.langPref = savedPrefs.langPref || 'both';
      state.author = savedPrefs.author || 'siva';
      state.dailySub = Boolean(savedPrefs.dailySub);
      state.dailyHourUtc = savedPrefs.dailyHourUtc ?? 2;
    }
    state.bookmarks = readJsonStorage('vs_bookmarks', []);
    state.history = readJsonStorage('vs_history', []);
  }

  renderCollections();
  renderHistory();
  renderBookmarks();
  populatePrefsForm();

  // Bootstrap from Telegram Serverless (or public Vedic Scriptures API on GitHub Pages)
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
        renderChapterDensityChart(dailyRef.chapter);
        const prev = $('playground-preview');
        if (prev) {
          prev.dataset.activeCol = 'bhagavad-gita';
          prev.dataset.activeRef = `${dailyRef.chapter}/${dailyRef.verse}`;
        }
        document.querySelector('.hero-sanskrit').textContent = boot.daily.slok.slok;
        $('daily-translation').textContent = boot.daily.slok.siva?.et || boot.daily.slok.tej?.ht || '';
      }
      renderCollections();
      renderHistory();
      renderBookmarks();
      populatePrefsForm();
    } else {
      const [slok, upList] = await Promise.all([
        fetchJson(`/bhagavad-gita/${dailyRef.chapter}/${dailyRef.verse}/`),
        fetchJson('/upanishads/').catch(() => []),
      ]);
      state.upanishads = upList;
      $('daily-ref-badge').textContent = `BG ${dailyRef.chapter}.${dailyRef.verse}`;
      const prev = $('playground-preview');
      if (prev) {
        prev.dataset.activeCol = 'bhagavad-gita';
        prev.dataset.activeRef = `${dailyRef.chapter}/${dailyRef.verse}`;
      }
      document.querySelector('.hero-sanskrit').textContent = slok.slok;
      $('daily-translation').textContent = slok.siva?.et || slok.tej?.ht || '';
    }
  } catch {}

  $('btn-hero-open-reader')?.addEventListener('click', () => {
    openPassage('bhagavad-gita', `${dailyRef.chapter}/${dailyRef.verse}`);
  });

  $('btn-read-daily')?.addEventListener('click', () => {
    const prev = $('playground-preview');
    const col = prev?.dataset.activeCol || 'bhagavad-gita';
    const ref = prev?.dataset.activeRef || `${dailyRef.chapter}/${dailyRef.verse}`;
    openPassage(col, ref);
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
