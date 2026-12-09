export const VEDIC_API_BASE = 'https://vedicscriptures.github.io';
export const GITHUB_REPO_URL = 'https://github.com/Itz-Ashlynn/BhagavadGitaBot';
export const CREATOR_NAME = 'Ashlynn Repository';
export const CREATOR_URL = 'https://t.me/Ashlynn_Repository';

export const BOT_SHORT_DESCRIPTION =
  'Read & search Bhagavad Gita (701 verses, 22 authors), 108 Upanishads & 4 Vedas · By Ashlynn Repository.';

export const BOT_DESCRIPTION = [
  '🕉 Vedic Scriptures Bot — Your open Sanskrit library inside Telegram.',
  '',
  '• Bhagavad Gita: 18 chapters, 701 verses, Sanskrit, IAST, Hindi & English + 22 commentators',
  '• Upanishads: All 108 works in Muktika order (8,328 records)',
  '• Four Vedas: Rigveda, Yajurveda, Samaveda & Atharvaveda',
  '• Instant reference & full-text search, inline sharing, bookmarks, daily slok & Mini App reader',
  '',
  'Creator: Ashlynn Repository (https://t.me/Ashlynn_Repository)',
  'Powered by vedicscriptures.github.io & Telegram Serverless.',
].join('\n');

export const GITA_VERSE_COUNTS = [
  47, 72, 43, 42, 29, 47, 30, 28, 34,
  42, 55, 20, 35, 27, 20, 24, 28, 78,
];

export const TOTAL_GITA_VERSES = GITA_VERSE_COUNTS.reduce((sum, n) => sum + n, 0); // 701

export const GITA_CHAPTERS = [
  { n: 1, verses: 47, sa: 'अर्जुनविषादयोग', en: 'Arjuna Vishada Yoga', meaning: "Arjuna's Dilemma" },
  { n: 2, verses: 72, sa: 'सांख्ययोग', en: 'Sankhya Yoga', meaning: 'Transcendental Knowledge' },
  { n: 3, verses: 43, sa: 'कर्मयोग', en: 'Karma Yoga', meaning: 'Path of Selfless Service' },
  { n: 4, verses: 42, sa: 'ज्ञानकर्मसंन्यासयोग', en: 'Jnana Karma Sanyasa Yoga', meaning: 'Knowledge & Action' },
  { n: 5, verses: 29, sa: 'कर्मसंन्यासयोग', en: 'Karma Sanyasa Yoga', meaning: 'Path of Renunciation' },
  { n: 6, verses: 47, sa: 'ध्यानयोग', en: 'Dhyana Yoga', meaning: 'Path of Meditation' },
  { n: 7, verses: 30, sa: 'ज्ञानविज्ञानयोग', en: 'Gyaan Vigyana Yoga', meaning: 'Self-Knowledge & Wisdom' },
  { n: 8, verses: 28, sa: 'अक्षरब्रह्मयोग', en: 'Akshara Brahma Yoga', meaning: 'Path of the Eternal God' },
  { n: 9, verses: 34, sa: 'राजविद्याराजगुह्ययोग', en: 'Raja Vidya Yoga', meaning: 'King of Sciences' },
  { n: 10, verses: 42, sa: 'विभूतियोग', en: 'Vibhooti Yoga', meaning: 'Infinite Opulences of God' },
  { n: 11, verses: 55, sa: 'विश्वरूपदर्शनयोग', en: 'Vishwaroopa Darshana Yoga', meaning: 'Universal Cosmic Form' },
  { n: 12, verses: 20, sa: 'भक्तियोग', en: 'Bhakti Yoga', meaning: 'The Yoga of Devotion' },
  { n: 13, verses: 35, sa: 'क्षेत्र-क्षेत्रज्ञविभागयोग', en: 'Ksetra Ksetrajna Yoga', meaning: 'Field & Knower of the Field' },
  { n: 14, verses: 27, sa: 'गुणत्रयविभागयोग', en: 'Gunatraya Vibhaga Yoga', meaning: 'Three Modes of Nature' },
  { n: 15, verses: 20, sa: 'पुरुषोत्तमयोग', en: 'Purushottama Yoga', meaning: 'Supreme Divine Personality' },
  { n: 16, verses: 24, sa: 'दैवासुरसम्पद्विभागयोग', en: 'Daivasura Sampad Yoga', meaning: 'Divine & Demoniac Natures' },
  { n: 17, verses: 28, sa: 'श्रद्धात्रयविभागयोग', en: 'Sraddhatraya Vibhaga Yoga', meaning: 'Three Divisions of Faith' },
  { n: 18, verses: 78, sa: 'मोक्षसंन्यासयोग', en: 'Moksha Sanyaas Yoga', meaning: 'Perfection of Renunciation' },
];

export const GITA_AUTHORS = [
  { key: 'siva', name: 'Swami Sivananda', langs: ['en'], hasComment: true },
  { key: 'tej', name: 'Swami Tejomayananda', langs: ['hi'], hasComment: false },
  { key: 'prabhu', name: 'A.C. Bhaktivedanta Prabhupada', langs: ['en'], hasComment: true },
  { key: 'gambir', name: 'Swami Gambirananda', langs: ['en'], hasComment: false },
  { key: 'purohit', name: 'Shri Purohit Swami', langs: ['en'], hasComment: false },
  { key: 'rams', name: 'Swami Ramsukhdas', langs: ['hi'], hasComment: true },
  { key: 'chinmay', name: 'Swami Chinmayananda', langs: ['hi'], hasComment: true },
  { key: 'sankar', name: 'Sri Shankaracharya', langs: ['en', 'hi', 'sa'], hasComment: true },
  { key: 'raman', name: 'Sri Ramanuja', langs: ['en', 'sa'], hasComment: true },
  { key: 'adi', name: 'Swami Adidevananda', langs: ['en'], hasComment: false },
  { key: 'san', name: 'Dr. S. Sankaranarayan', langs: ['en'], hasComment: false },
  { key: 'abhinav', name: 'Sri Abhinav Gupta', langs: ['en', 'sa'], hasComment: true },
  { key: 'madhav', name: 'Sri Madhavacharya', langs: ['sa'], hasComment: true },
  { key: 'anand', name: 'Sri Anandgiri', langs: ['sa'], hasComment: true },
  { key: 'jaya', name: 'Sri Jayatritha', langs: ['sa'], hasComment: true },
  { key: 'vallabh', name: 'Sri Vallabhacharya', langs: ['sa'], hasComment: true },
  { key: 'ms', name: 'Sri Madhusudan Saraswati', langs: ['sa'], hasComment: true },
  { key: 'srid', name: 'Sri Sridhara Swami', langs: ['sa'], hasComment: true },
  { key: 'dhan', name: 'Sri Dhanpati', langs: ['sa'], hasComment: true },
  { key: 'venkat', name: 'Venkatanatha', langs: ['sa'], hasComment: true },
  { key: 'puru', name: 'Sri Purushottamji', langs: ['sa'], hasComment: true },
  { key: 'neel', name: 'Sri Neelkanth', langs: ['sa'], hasComment: true },
];

export const GITA_AUTHOR_MAP = Object.fromEntries(GITA_AUTHORS.map((a) => [a.key, a]));

export const PRINCIPAL_UPANISHADS = [
  { id: 'isha', title: 'Isha Upanishad', sa: 'ईशोपनिषत्', count: 18 },
  { id: 'kena', title: 'Kena Upanishad', sa: 'केनोपनिषद्', count: 35 },
  { id: 'katha', title: 'Katha Upanishad', sa: 'कठोपनिषद्', count: 120 },
  { id: 'prashna', title: 'Prashna Upanishad', sa: 'प्रश्नोपनिषत्', count: 67 },
  { id: 'mundaka', title: 'Mundaka Upanishad', sa: 'मुण्डकोपनिषद्', count: 64 },
  { id: 'mandukya', title: 'Mandukya Upanishad', sa: 'माण्डूक्योपनिषत्', count: 12 },
  { id: 'taittiriya', title: 'Taittiriya Upanishad', sa: 'तैत्तिरीयोपनिषत्', count: 31 },
  { id: 'aitareya', title: 'Aitareya Upanishad', sa: 'ऐतरेयोपनिषद्', count: 33 },
  { id: 'chandogya', title: 'Chandogya Upanishad', sa: 'छान्दोग्योपनिषद्', count: 631 },
  { id: 'brihadaranyaka', title: 'Brihadaranyaka Upanishad', sa: 'बृहदारण्यकोपनिषत्', count: 442 },
  { id: 'shvetashvatara', title: 'Shvetashvatara Upanishad', sa: 'श्वेताश्वतरोपनिषत्', count: 113 },
  { id: 'kaivalya', title: 'Kaivalya Upanishad', sa: 'कैवल्योपनिषद्', count: 31 },
];

export const UPANISHAD_ALIASES = {
  isa: 'isha',
  ishavasya: 'isha',
  isavasya: 'isha',
  isopanishad: 'isha',
  kenopanishad: 'kena',
  kathopanishad: 'katha',
  kathaka: 'katha',
  prasna: 'prashna',
  prashnopanishad: 'prashna',
  mundak: 'mundaka',
  manduk: 'mandukya',
  taitiriya: 'taittiriya',
  taittreya: 'taittiriya',
  aitreya: 'aitareya',
  chhandogya: 'chandogya',
  chandogyopanishad: 'chandogya',
  brihad: 'brihadaranyaka',
  brihadaranyak: 'brihadaranyaka',
  svetasvatara: 'shvetashvatara',
  shwetashwatara: 'shvetashvatara',
  swetaswatara: 'shvetashvatara',
  kaivalyopanishad: 'kaivalya',
  ganapati: 'ganapati',
  atharvashirsha: 'ganapati',
  muktika: 'muktika',
};

export const COLLECTIONS = {
  'bhagavad-gita': {
    id: 'bhagavad-gita',
    title: 'Bhagavad Gita',
    sa: 'श्रीमद्भगवद्गीता',
    emoji: '🕉',
    subtitle: '18 chapters · 701 verses · 22 commentaries',
  },
  upanishads: {
    id: 'upanishads',
    title: 'Upanishads',
    sa: 'उपनिषदः',
    emoji: '🪷',
    subtitle: '108 works in Muktika order · 8,328 records',
  },
  rigveda: {
    id: 'rigveda',
    title: 'Rigveda',
    sa: 'ऋग्वेदः',
    emoji: '🔥',
    subtitle: '10 mandalas · 1,028 suktas · 10,552 mantras',
  },
  yajurveda: {
    id: 'yajurveda',
    title: 'Yajurveda',
    sa: 'यजुर्वेदः',
    emoji: '🪔',
    subtitle: 'Madhyandina · 40 adhyayas · 1,975 mantras',
  },
  samaveda: {
    id: 'samaveda',
    title: 'Samaveda',
    sa: 'सामवेदः',
    emoji: '🎶',
    subtitle: 'Kauthuma · 2 archikas · 1,875 mantras',
  },
  atharvaveda: {
    id: 'atharvaveda',
    title: 'Atharvaveda',
    sa: 'अथर्ववेदः',
    emoji: '🌿',
    subtitle: 'Shaunaka · 20 kandas · 5,933 mantras',
  },
};

export const RIGVEDA_MANDALAS = [
  { number: 1, suktas: 191, mantras: 2006 },
  { number: 2, suktas: 43, mantras: 429 },
  { number: 3, suktas: 62, mantras: 617 },
  { number: 4, suktas: 58, mantras: 589 },
  { number: 5, suktas: 87, mantras: 727 },
  { number: 6, suktas: 75, mantras: 765 },
  { number: 7, suktas: 104, mantras: 841 },
  { number: 8, suktas: 103, mantras: 1716 },
  { number: 9, suktas: 114, mantras: 1108 },
  { number: 10, suktas: 191, mantras: 1754 },
];

export const YAJURVEDA_CHAPTER_COUNTS = [
  31, 34, 63, 37, 43, 37, 48, 63, 40, 34,
  83, 117, 58, 31, 65, 66, 99, 77, 95, 90,
  61, 34, 65, 40, 47, 26, 45, 46, 60, 22,
  22, 16, 97, 58, 22, 24, 21, 28, 13, 17,
];

export const ATHARVAVEDA_KANDAS = [
  { number: 1, suktas: 35, mantras: 153 },
  { number: 2, suktas: 36, mantras: 207 },
  { number: 3, suktas: 31, mantras: 230 },
  { number: 4, suktas: 40, mantras: 324 },
  { number: 5, suktas: 31, mantras: 376 },
  { number: 6, suktas: 142, mantras: 454 },
  { number: 7, suktas: 118, mantras: 286 },
  { number: 8, suktas: 10, mantras: 259 },
  { number: 9, suktas: 10, mantras: 302 },
  { number: 10, suktas: 10, mantras: 350 },
  { number: 11, suktas: 10, mantras: 313 },
  { number: 12, suktas: 5, mantras: 304 },
  { number: 13, suktas: 4, mantras: 188 },
  { number: 14, suktas: 2, mantras: 139 },
  { number: 15, suktas: 18, mantras: 220 },
  { number: 16, suktas: 9, mantras: 103 },
  { number: 17, suktas: 1, mantras: 30 },
  { number: 18, suktas: 4, mantras: 283 },
  { number: 19, suktas: 72, mantras: 453 },
  { number: 20, suktas: 143, mantras: 959 },
];

export const HIGHLIGHT_GITA_REFS = [
  { ch: 2, v: 47, title: 'Karma Yoga — Right to action alone' },
  { ch: 4, v: 7, title: 'Dharma Restoration — Yada yada hi dharmasya' },
  { ch: 18, v: 66, title: 'Sarva-dharman parityajya — Surrender' },
  { ch: 2, v: 20, title: 'Immortality of the Atman' },
  { ch: 6, v: 5, title: 'Elevate the self by the self' },
  { ch: 9, v: 22, title: 'Yoga-kshemam vahamyaham' },
  { ch: 12, v: 13, title: 'Compassion & Equanimity' },
  { ch: 15, v: 7, title: 'Eternal fragment of the Divine' },
];

/**
 * Deterministic daily Gita verse (1..701 across 18 chapters, excluding colophons).
 */
export function getDailyGitaRef(date = new Date()) {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
  const nowDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const dayNum = Math.floor((nowDay - startOfYear) / 86400000);
  // Coprime stride over 701 so consecutive days jump meaningfully across chapters
  const index = ((date.getUTCFullYear() * 137 + dayNum * 79) % TOTAL_GITA_VERSES + TOTAL_GITA_VERSES) % TOTAL_GITA_VERSES;
  let rem = index;
  for (let i = 0; i < GITA_VERSE_COUNTS.length; i++) {
    if (rem < GITA_VERSE_COUNTS[i]) {
      return { chapter: i + 1, verse: rem + 1, dateKey: date.toISOString().slice(0, 10) };
    }
    rem -= GITA_VERSE_COUNTS[i];
  }
  return { chapter: 2, verse: 47, dateKey: date.toISOString().slice(0, 10) };
}

/**
 * Compute sequential global index (0..700) and resolve next/prev Gita verse across chapters.
 */
export function stepGitaRef(chapter, verse, delta) {
  const ch = Math.max(1, Math.min(18, Number(chapter) || 1));
  const maxV = GITA_VERSE_COUNTS[ch - 1];
  const v = Math.max(1, Math.min(maxV, Number(verse) || 1));
  if (delta > 0) {
    if (v < maxV) return { chapter: ch, verse: v + 1 };
    return ch < 18 ? { chapter: ch + 1, verse: 1 } : { chapter: 1, verse: 1 };
  }
  if (delta < 0) {
    if (v > 1) return { chapter: ch, verse: v - 1 };
    const prevCh = ch > 1 ? ch - 1 : 18;
    return { chapter: prevCh, verse: GITA_VERSE_COUNTS[prevCh - 1] };
  }
  return { chapter: ch, verse: v };
}

export function getRandomGitaRef() {
  const chapter = Math.floor(Math.random() * GITA_VERSE_COUNTS.length) + 1;
  const verse = Math.floor(Math.random() * GITA_VERSE_COUNTS[chapter - 1]) + 1;
  return { chapter, verse };
}
