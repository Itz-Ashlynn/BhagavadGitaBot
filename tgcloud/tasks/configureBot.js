import { api, cache, db } from 'sdk';
import { gitaVerses, libraryIndex } from '../schema.js';
import { applyBotProfile, applyBotPhoto } from '../lib/profile.js';

export default async function (input = {}) {
  if (input.photoOnly) {
    const photoUpdated = await applyBotPhoto(input.photoUrl || '');
    return { ok: true, photoUpdated };
  }

  if (input.auditOnly) {
    const me = await api.getMe();
    const [
      cmdsDefault,
      cmdsPrivate,
      cmdsGroup,
      desc,
      shortDesc,
      menuBtn,
      photos,
      gitaCount,
      libCount,
    ] = await Promise.all([
      api.getMyCommands({ scope: { type: 'default' } }),
      api.getMyCommands({ scope: { type: 'all_private_chats' } }),
      api.getMyCommands({ scope: { type: 'all_group_chats' } }),
      api.getMyDescription({}),
      api.getMyShortDescription({}),
      api.getChatMenuButton({}),
      api.getUserProfilePhotos({ user_id: me.id, limit: 1 }).catch(() => ({ total_count: 0 })),
      db.$count(gitaVerses),
      db.$count(libraryIndex),
    ]);
    return {
      ok: true,
      me,
      profilePhotosCount: photos.total_count ?? 0,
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

  const { me, webAppUrl, photoUpdated } = await applyBotProfile({
    setPhoto: input.setPhoto !== false,
    photoUrl: input.photoUrl || '',
  });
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
    photoUpdated,
  });
  return { ok: true, id: me.id, username: me.username, webAppUrl, photoUpdated };
}
