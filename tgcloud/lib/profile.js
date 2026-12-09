import { api } from 'sdk';

export const PRIVATE_COMMANDS = [
  { command: 'start', description: 'Open Scripture Library & Welcome Hub' },
  { command: 'gita', description: 'Browse Bhagavad Gita chapters or read a verse (/gita 2 47)' },
  { command: 'slok', description: 'Read a specific Gita Slok (/slok 2 47)' },
  { command: 'random', description: 'Receive a random Bhagavad Gita Slok or Upanishad mantra' },
  { command: 'upanishads', description: 'Explore all 108 Upanishads in Muktika order' },
  { command: 'vedas', description: 'Browse Rigveda, Yajurveda, Samaveda & Atharvaveda' },
  { command: 'search', description: 'Search verses, Upanishads & Vedas (/search karma)' },
  { command: 'daily', description: 'Daily Bhagavad Gita Slok subscription & preview' },
  { command: 'bookmarks', description: 'View your saved verses across collections' },
  { command: 'settings', description: 'Language, Gita commentator (22 authors) & daily time' },
  { command: 'app', description: 'Launch the interactive Vedic Scriptures Mini App' },
  { command: 'about', description: 'About this bot, Vedic Scriptures API & source repo' },
  { command: 'help', description: 'Full command & reference lookup guide' },
];

export const GROUP_COMMANDS = [
  { command: 'gita', description: 'Read a Bhagavad Gita slok (/gita 2 47)' },
  { command: 'random', description: 'Get a random Bhagavad Gita slok' },
  { command: 'upanishads', description: 'Read Upanishad mantras (/upanishads isha 1)' },
  { command: 'vedas', description: 'Explore the Four Vedas' },
  { command: 'search', description: 'Search Sanskrit scriptures (/search dharma)' },
  { command: 'about', description: 'About Vedic Scriptures Bot' },
  { command: 'help', description: 'Command & reference guide' },
];

export const BOT_SHORT_DESCRIPTION =
  'Read & search Bhagavad Gita (701 verses, 22 authors), 108 Upanishads & 4 Vedas on Telegram Serverless.';

export const BOT_DESCRIPTION = [
  '🕉 Vedic Scriptures Bot — Your open Sanskrit library inside Telegram.',
  '',
  '• Bhagavad Gita: 18 chapters, 701 verses, Sanskrit, IAST, Hindi & English + 22 commentators',
  '• Upanishads: All 108 works in Muktika order (8,328 records)',
  '• Four Vedas: Rigveda, Yajurveda, Samaveda & Atharvaveda',
  '• Instant reference & full-text search, inline sharing, bookmarks, daily slok & Mini App reader',
  '',
  'Powered by vedicscriptures.github.io & Telegram Serverless.',
].join('\n');

export async function applyBotProfile() {
  const me = await api.getMe();
  const webAppUrl = `https://app${me.id}.tgcloud.ai/`;

  await api.setMyCommands({
    commands: PRIVATE_COMMANDS,
    scope: { type: 'default' },
  });
  await api.setMyCommands({
    commands: PRIVATE_COMMANDS,
    scope: { type: 'all_private_chats' },
  });
  await api.setMyCommands({
    commands: GROUP_COMMANDS,
    scope: { type: 'all_group_chats' },
  });

  await api.setMyShortDescription({
    short_description: BOT_SHORT_DESCRIPTION,
  });
  await api.setMyDescription({
    description: BOT_DESCRIPTION,
  });

  await api.setMySettings({
    supports_inline_queries: true,
    inline_query_placeholder: 'Search 2.47, isha 1, karma, dharma...',
    can_join_groups: true,
    callback_query_mode: 'auto',
    inline_feedback_share_denominator: 1,
  });

  await api.setChatMenuButton({
    menu_button: {
      type: 'web_app',
      text: '📖 Scriptures',
      web_app: { url: webAppUrl },
    },
  });

  return { me, webAppUrl };
}
