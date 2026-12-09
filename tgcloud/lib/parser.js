import {
  GITA_VERSE_COUNTS,
  PRINCIPAL_UPANISHADS,
  UPANISHAD_ALIASES,
  RIGVEDA_MANDALAS,
  YAJURVEDA_CHAPTER_COUNTS,
  ATHARVAVEDA_KANDAS,
} from './constants.js';

const UPANISHAD_SLUG_SET = new Set(PRINCIPAL_UPANISHADS.map((u) => u.id));

/**
 * Normalize raw text / command input into a structured intent.
 */
export function parseScriptureInput(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return { type: 'empty' };

  // Strip @BotUsername from commands like /gita@MyBot 2 47
  const cleaned = text.replace(/^(\/[a-zA-Z0-9_]+)@[a-zA-Z0-9_]+/, '$1').trim();

  // Handle slash commands
  if (cleaned.startsWith('/')) {
    const [rawCmd, ...rest] = cleaned.split(/\s+/);
    const cmd = rawCmd.slice(1).toLowerCase();
    const argsStr = rest.join(' ').trim();

    if (cmd === 'start') return { type: 'start', payload: argsStr };
    if (cmd === 'help') return { type: 'help' };
    if (cmd === 'about') return { type: 'about' };
    if (cmd === 'app' || cmd === 'reader') return { type: 'app', payload: argsStr };
    if (cmd === 'bookmarks' || cmd === 'saved') return { type: 'bookmarks' };
    if (cmd === 'settings' || cmd === 'authors' || cmd === 'author') return { type: 'settings', sub: cmd };
    if (cmd === 'daily') return { type: 'daily', arg: argsStr };
    if (cmd === 'chapters') return { type: 'gita_chapters' };
    if (cmd === 'random' || cmd === 'randomslok') return { type: 'random', target: argsStr.toLowerCase() };
    if (cmd === 'search' || cmd === 'find') {
      if (!argsStr) return { type: 'search_prompt' };
      return parseNaturalQuery(argsStr);
    }
    if (cmd === 'gita' || cmd === 'slok' || cmd === 'getslok' || cmd === 'verse') {
      if (!argsStr) return { type: 'gita_chapters' };
      const gitaRef = parseGitaNumbers(argsStr);
      if (gitaRef) return gitaRef;
      return { type: 'search', query: argsStr, scope: 'bhagavad-gita' };
    }
    if (cmd === 'upanishads' || cmd === 'upanishad' || cmd === 'up') {
      if (!argsStr) return { type: 'upanishads_menu' };
      const upRef = parseUpanishadArgs(argsStr);
      if (upRef) return upRef;
      return { type: 'search', query: argsStr, scope: 'upanishads' };
    }
    if (cmd === 'vedas' || cmd === 'veda') return { type: 'vedas_menu' };
    if (cmd === 'rigveda' || cmd === 'rv' || cmd === 'rig') {
      if (!argsStr) return { type: 'rigveda_menu' };
      return parseRigvedaArgs(argsStr) || { type: 'search', query: argsStr, scope: 'rigveda' };
    }
    if (cmd === 'yajurveda' || cmd === 'yv' || cmd === 'yajur') {
      if (!argsStr) return { type: 'yajurveda_menu' };
      return parseYajurvedaArgs(argsStr) || { type: 'search', query: argsStr, scope: 'yajurveda' };
    }
    if (cmd === 'samaveda' || cmd === 'sv' || cmd === 'sama') {
      if (!argsStr) return { type: 'samaveda_menu' };
      return parseSamavedaArgs(argsStr) || { type: 'search', query: argsStr, scope: 'samaveda' };
    }
    if (cmd === 'atharvaveda' || cmd === 'av' || cmd === 'atharva') {
      if (!argsStr) return { type: 'atharvaveda_menu' };
      return parseAtharvavedaArgs(argsStr) || { type: 'search', query: argsStr, scope: 'atharvaveda' };
    }
    return { type: 'unknown_command', command: cmd };
  }

  return parseNaturalQuery(cleaned);
}

/**
 * Parse natural free-text queries (both in chat and inline queries).
 */
export function parseNaturalQuery(input, extraSlugs = null) {
  const s = String(input || '').trim();
  if (!s) return { type: 'empty' };

  // Explicit Gita prefix: bg 2.47, gita 2 47, chapter 2 verse 47
  const gitaPrefixed = s.match(/^(?:bg|gita|bhagavad[\s-]?gita|slok|verse)\s+(.+)$/i);
  if (gitaPrefixed) {
    const g = parseGitaNumbers(gitaPrefixed[1]);
    if (g) return g;
  }

  // Bare Gita coordinate like "2.47", "2:47", "2/47", "2 47"
  const bareGita = parseGitaNumbers(s);
  if (bareGita && (bareGita.type === 'gita_verse' || /^(?:ch|chapter)\s*\d+$/i.test(s))) {
    return bareGita;
  }

  // Vedas explicit prefixes
  const rvMatch = s.match(/^(?:rigveda|rig|rv)\s+(.+)$/i);
  if (rvMatch) {
    const parsed = parseRigvedaArgs(rvMatch[1]);
    if (parsed) return parsed;
  }
  const yvMatch = s.match(/^(?:yajurveda|yajur|yv)\s+(.+)$/i);
  if (yvMatch) {
    const parsed = parseYajurvedaArgs(yvMatch[1]);
    if (parsed) return parsed;
  }
  const svMatch = s.match(/^(?:samaveda|sama|sv)\s+(.+)$/i);
  if (svMatch) {
    const parsed = parseSamavedaArgs(svMatch[1]);
    if (parsed) return parsed;
  }
  const avMatch = s.match(/^(?:atharvaveda|atharva|av)\s+(.+)$/i);
  if (avMatch) {
    const parsed = parseAtharvavedaArgs(avMatch[1]);
    if (parsed) return parsed;
  }

  // Upanishad reference like "isha 1", "katha 72", "brihadaranyaka"
  const upMatch = parseUpanishadArgs(s, extraSlugs);
  if (upMatch) return upMatch;

  return { type: 'search', query: s };
}

export function parseGitaNumbers(str) {
  const s = String(str || '').trim();
  // Match "ch 2", "chapter 2", or single number "2"
  const chOnly = s.match(/^(?:ch(?:apter)?\s*)?(\d{1,2})$/i);
  if (chOnly) {
    const ch = Number(chOnly[1]);
    if (ch >= 1 && ch <= 18) return { type: 'gita_chapter', chapter: ch };
    return { type: 'invalid_ref', message: `Bhagavad Gita has chapters 1–18 (got ${ch}).` };
  }

  // Match "2.47", "2:47", "2/47", "2 47", "ch 2 v 47"
  const two = s.match(/^(?:ch(?:apter)?\s*)?(\d{1,2})[\s.:/,-]+(?:v(?:erse)?\s*)?(\d{1,2})$/i);
  if (two) {
    const chapter = Number(two[1]);
    const verse = Number(two[2]);
    if (chapter < 1 || chapter > 18) {
      return { type: 'invalid_ref', message: `Bhagavad Gita has chapters 1–18 (got ${chapter}).` };
    }
    const maxV = GITA_VERSE_COUNTS[chapter - 1];
    // Allow colophon at maxV + 1 if explicitly asked or clamp warning
    if (verse < 1 || verse > maxV + 1) {
      return {
        type: 'invalid_ref',
        message: `Chapter ${chapter} has ${maxV} verses (plus closing colophon at ${maxV + 1}).`,
      };
    }
    return { type: 'gita_verse', chapter, verse };
  }
  return null;
}

export function resolveUpanishadSlug(token, extraSlugs = null) {
  const clean = String(token || '')
    .toLowerCase()
    .replace(/upanishad$/i, '')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+$/, '');
  if (!clean) return null;
  if (UPANISHAD_ALIASES[clean]) return UPANISHAD_ALIASES[clean];
  if (UPANISHAD_SLUG_SET.has(clean)) return clean;
  if (extraSlugs && extraSlugs.has(clean)) return clean;
  // Also allow full raw slug match (e.g. "yoga-chudamani")
  const rawLower = String(token || '').toLowerCase().trim();
  if (extraSlugs && extraSlugs.has(rawLower)) return rawLower;
  if (UPANISHAD_ALIASES[rawLower]) return UPANISHAD_ALIASES[rawLower];
  return null;
}

export function parseUpanishadArgs(str, extraSlugs = null) {
  const s = String(str || '').trim();
  const stripped = s.replace(/\bupanishad\b/i, '').trim();
  const m = stripped.match(/^([a-zA-Z0-9-]+)(?:[\s.:/,-]+(\d{1,4}))?$/);
  if (!m) return null;
  const slug = resolveUpanishadSlug(m[1], extraSlugs);
  if (!slug) return null;
  const number = m[2] ? Number(m[2]) : null;
  return { type: 'upanishad', slug, number };
}

export function parseRigvedaArgs(str) {
  const parts = String(str || '').trim().split(/[\s.:/,-]+/).filter(Boolean);
  if (!parts.length || !parts.every((p) => /^\d+$/.test(p))) return null;
  const mandala = Number(parts[0]);
  const info = RIGVEDA_MANDALAS[mandala - 1];
  if (!info) return { type: 'invalid_ref', message: 'Rigveda has Mandalas 1–10.' };
  if (parts.length === 1) return { type: 'rigveda_mandala', mandala };
  const sukta = Number(parts[1]);
  if (sukta < 1 || sukta > info.suktas) {
    return { type: 'invalid_ref', message: `Rigveda Mandala ${mandala} has Suktas 1–${info.suktas}.` };
  }
  const mantra = parts[2] ? Number(parts[2]) : 1;
  return { type: 'rigveda', mandala, sukta, mantra };
}

export function parseYajurvedaArgs(str) {
  const parts = String(str || '').trim().split(/[\s.:/,-]+/).filter(Boolean);
  if (!parts.length || !parts.every((p) => /^\d+$/.test(p))) return null;
  const adhyaya = Number(parts[0]);
  if (adhyaya < 1 || adhyaya > 40) {
    return { type: 'invalid_ref', message: 'Yajurveda (Madhyandina) has Adhyayas 1–40.' };
  }
  const maxM = YAJURVEDA_CHAPTER_COUNTS[adhyaya - 1];
  const mantra = parts[1] ? Number(parts[1]) : 1;
  if (mantra < 1 || mantra > maxM) {
    return { type: 'invalid_ref', message: `Yajurveda Adhyaya ${adhyaya} has Mantras 1–${maxM}.` };
  }
  return { type: 'yajurveda', adhyaya, mantra };
}

export function parseSamavedaArgs(str) {
  const s = String(str || '').trim().toLowerCase();
  const m = s.match(/^(?:(purvarchika|uttararchika|purva|uttara)[\s.:/,-]+)?(\d{1,4})$/);
  if (!m) {
    if (s.startsWith('purva')) return { type: 'samaveda', part: 'purvarchika', number: 1 };
    if (s.startsWith('uttara')) return { type: 'samaveda', part: 'uttararchika', number: 651 };
    return null;
  }
  const num = Number(m[2]);
  if (num < 1 || num > 1875) {
    return { type: 'invalid_ref', message: 'Samaveda (Kauthuma) uses continuous mantra numbers 1–1875.' };
  }
  const part = num <= 650 ? 'purvarchika' : 'uttararchika';
  return { type: 'samaveda', part, number: num };
}

export function parseAtharvavedaArgs(str) {
  const parts = String(str || '').trim().split(/[\s.:/,-]+/).filter(Boolean);
  if (!parts.length || !parts.every((p) => /^\d+$/.test(p))) return null;
  const kanda = Number(parts[0]);
  const info = ATHARVAVEDA_KANDAS[kanda - 1];
  if (!info) return { type: 'invalid_ref', message: 'Atharvaveda (Shaunaka) has Kandas 1–20.' };
  if (parts.length === 1) return { type: 'atharvaveda_kanda', kanda };
  const sukta = Number(parts[1]);
  if (sukta < 1 || sukta > info.suktas) {
    return { type: 'invalid_ref', message: `Atharvaveda Kanda ${kanda} has Suktas 1–${info.suktas}.` };
  }
  const mantra = parts[2] ? Number(parts[2]) : 1;
  return { type: 'atharvaveda', kanda, sukta, mantra };
}

export function parseStartPayload(payload) {
  const p = String(payload || '').trim();
  if (!p || p === 'home') return { type: 'home' };
  if (p === 'daily') return { type: 'daily' };
  if (p === 'bookmarks') return { type: 'bookmarks' };
  if (p === 'settings') return { type: 'settings' };
  if (p === 'vedas') return { type: 'vedas_menu' };
  if (p === 'upanishads') return { type: 'upanishads_menu' };
  if (p === 'gita') return { type: 'gita_chapters' };

  let m = p.match(/^gita_(\d{1,2})_(\d{1,2})$/);
  if (m) return { type: 'gita_verse', chapter: Number(m[1]), verse: Number(m[2]) };

  m = p.match(/^gita_(\d{1,2})$/);
  if (m) return { type: 'gita_chapter', chapter: Number(m[1]) };

  m = p.match(/^up_([a-z0-9-]+?)(?:_(\d{1,4}))?$/);
  if (m) return { type: 'upanishad', slug: m[1], number: m[2] ? Number(m[2]) : null };

  m = p.match(/^rv_(\d{1,2})_(\d{1,3})_(\d{1,3})$/);
  if (m) return { type: 'rigveda', mandala: Number(m[1]), sukta: Number(m[2]), mantra: Number(m[3]) };

  m = p.match(/^yv_(\d{1,2})_(\d{1,3})$/);
  if (m) return { type: 'yajurveda', adhyaya: Number(m[1]), mantra: Number(m[2]) };

  m = p.match(/^sv_(\d{1,4})$/);
  if (m) {
    const number = Number(m[1]);
    return { type: 'samaveda', part: number <= 650 ? 'purvarchika' : 'uttararchika', number };
  }

  m = p.match(/^av_(\d{1,2})_(\d{1,3})_(\d{1,3})$/);
  if (m) return { type: 'atharvaveda', kanda: Number(m[1]), sukta: Number(m[2]), mantra: Number(m[3]) };

  if (p.startsWith('search_')) {
    return parseNaturalQuery(decodeURIComponent(p.slice(7).replace(/_/g, ' ')));
  }

  return { type: 'home' };
}
