import { api, cache } from 'sdk';
import { parseScriptureInput, parseNaturalQuery } from '../lib/parser.js';
import { getUpanishadsList } from '../lib/vedic.js';
import { ensureUser } from '../lib/store.js';
import { dispatchParsedIntent, respond } from '../lib/actions.js';

export default async function (message) {
  if (!message?.chat?.id) return;
  const chatId = message.chat.id;
  const isPrivate = message.chat.type === 'private';

  // Ignore service messages without text or web_app_data
  const rawText = typeof message.text === 'string' ? message.text.trim() : '';
  if (!rawText) {
    if (isPrivate) {
      await api.sendMessage({
        chat_id: chatId,
        text: 'Send a command like /start, /gita, /upanishads, /search karma, or a verse reference like 2.47.',
      });
    }
    return;
  }

  // In groups, only respond to slash commands or explicit bot replies
  if (!isPrivate && !rawText.startsWith('/')) {
    return;
  }

  // Gentle per-user rate limit protection
  if (message.from?.id) {
    const n = await cache.incr(`flood:${message.from.id}`, 1, { ttl: 60 }).catch(() => 0);
    if (n > 45) return;
  }

  const user = await ensureUser(message.from);
  const target = {
    mode: 'send',
    chatId,
    replyToMessageId: !isPrivate ? message.message_id : undefined,
    isPrivate,
  };

  let intent = parseScriptureInput(rawText);

  // If plain text or /search fell back to generic search, check against all 108 Upanishad slugs
  if (intent.type === 'search' && !rawText.startsWith('/gita') && !rawText.startsWith('/slok')) {
    const upList = await getUpanishadsList().catch(() => []);
    if (upList.length) {
      const slugSet = new Set(upList.map((u) => u.id));
      const reparsed = parseNaturalQuery(intent.query, slugSet);
      if (reparsed && reparsed.type !== 'search') {
        intent = reparsed;
      }
    }
  }

  // Optional warm reaction on /start in private chat
  if (intent.type === 'start' && isPrivate && message.message_id) {
    await api
      .setMessageReaction({
        chat_id: chatId,
        message_id: message.message_id,
        reaction: [{ type: 'emoji', emoji: '🙏' }],
      })
      .catch(() => {});
  }

  try {
    await dispatchParsedIntent(target, user, intent);
  } catch (err) {
    console.error('Message handler error', err);
    await respond(
      target,
      '⚠️ Could not load that scripture right now. Please try another reference or use /help.'
    ).catch(() => {});
  }
}
