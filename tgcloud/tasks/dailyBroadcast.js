import { api, db, tasks, BotApiError } from 'sdk';
import { eq, and, ne, gt, asc } from 'sdk/db';
import { users } from '../schema.js';
import { getDailyGitaRef } from '../lib/constants.js';
import { getGitaSlok } from '../lib/vedic.js';
import { formatGitaVerseCard } from '../lib/format.js';
import { gitaVerseKeyboard } from '../lib/keyboards.js';
import { getBotInfo } from '../lib/store.js';

export default async function (input = {}, ctx = {}) {
  const daily = getDailyGitaRef();
  const [slok, me] = await Promise.all([
    getGitaSlok(daily.chapter, daily.verse),
    getBotInfo(),
  ]);

  if (input.previewChatId) {
    const card = formatGitaVerseCard(slok, { isDaily: true });
    await api.sendMessage({
      chat_id: input.previewChatId,
      text: card.text,
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      reply_markup: gitaVerseKeyboard(daily.chapter, daily.verse, {
        hasComment: card.hasComment,
        copyText: card.copyText,
        isPrivate: true,
        webAppUrl: me.webAppUrl,
      }),
    });
    return { sentPreview: true, ref: `${daily.chapter}.${daily.verse}` };
  }

  const hour = Number.isInteger(input.hourUtc) ? input.hourUtc : new Date().getUTCHours();
  let cursor = Number(input.cursor || 0);

  const batch = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.dailySub, true),
        eq(users.dailyHourUtc, hour),
        ne(users.lastDailyKey, daily.dateKey),
        gt(users.tgId, cursor)
      )
    )
    .orderBy(asc(users.tgId))
    .limit(25)
    .all();

  if (!batch.length) {
    return { done: true, hour, dateKey: daily.dateKey };
  }

  const taskName = ctx?.task?.name || 'dailyBroadcast';
  let sentCount = 0;

  for (const u of batch) {
    const card = formatGitaVerseCard(slok, {
      authorKey: u.gitaAuthor,
      langPref: u.langPref,
      isDaily: true,
    });
    try {
      await api.sendMessage({
        chat_id: u.tgId,
        text: card.text,
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        reply_markup: gitaVerseKeyboard(daily.chapter, daily.verse, {
          hasComment: card.hasComment,
          copyText: card.copyText,
          isPrivate: true,
          webAppUrl: me.webAppUrl,
        }),
      });
      await db
        .update(users)
        .set({ lastDailyKey: daily.dateKey, updatedAt: new Date() })
        .where(eq(users.tgId, u.tgId))
        .run();
      sentCount++;
    } catch (e) {
      if (e instanceof BotApiError && e.parameters?.retry_after) {
        await tasks.enqueue(
          taskName,
          { hourUtc: hour, cursor },
          { delay: e.parameters.retry_after }
        ).catch(() => {});
        return { paused: true, retryAfter: e.parameters.retry_after, sentCount };
      }
      // User blocked bot or chat inaccessible -> unsubscribe cleanly
      if (e instanceof BotApiError && (e.code === 403 || e.code === 400)) {
        await db
          .update(users)
          .set({ dailySub: false, updatedAt: new Date() })
          .where(eq(users.tgId, u.tgId))
          .run()
          .catch(() => {});
      }
    }
    cursor = u.tgId;
  }

  if (batch.length === 25) {
    await tasks.enqueue(taskName, { hourUtc: hour, cursor }).catch(() => {});
  }

  return { sentCount, lastCursor: cursor, dateKey: daily.dateKey };
}
