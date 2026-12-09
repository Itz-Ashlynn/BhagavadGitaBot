import { api, cache, db } from 'sdk';
import { gitaVerses, libraryIndex } from '../schema.js';
import { applyBotProfile } from '../lib/profile.js';

export default async function (input = {}) {
  if (input.auditOnly) {
    const [
      me,
      cmdsDefault,
      cmdsPrivate,
      cmdsGroup,
      desc,
      shortDesc,
      menuBtn,
      gitaCount,
      libCount,
    ] = await Promise.all([
      api.getMe(),
      api.getMyCommands({ scope: { type: 'default' } }),
      api.getMyCommands({ scope: { type: 'all_private_chats' } }),
      api.getMyCommands({ scope: { type: 'all_group_chats' } }),
      api.getMyDescription({}),
      api.getMyShortDescription({}),
      api.getChatMenuButton({}),
      db.$count(gitaVerses),
      db.$count(libraryIndex),
    ]);
    return {
      ok: true,
      me,
      commandsCounts: {
        default: cmdsDefault.length,
        private: cmdsPrivate.length,
        group: cmdsGroup.length,
      },
      descriptionLen: desc.description?.length || 0,
      shortDescription: shortDesc.short_description,
      menuBtn,
      indexCounts: { gitaVerses: gitaCount, libraryIndex: libCount },
    };
  }

  const { me, webAppUrl } = await applyBotProfile();
  await cache.delete('bot:me').catch(() => {});
  await cache.set(
    'bot:me',
    {
      id: me.id,
      username: me.username || '',
      firstName: me.first_name || 'Vedic Scriptures',
      webAppUrl,
    },
    { ttl: 3600 }
  ).catch(() => {});

  console.info('Configured Bot API profile', {
    id: me.id,
    username: me.username,
    webAppUrl,
  });
  return { ok: true, id: me.id, username: me.username, webAppUrl };
}
