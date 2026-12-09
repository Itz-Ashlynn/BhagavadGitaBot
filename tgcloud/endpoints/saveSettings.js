import { EndpointError } from 'sdk';
import { updateUserPrefs } from '../lib/store.js';

export default async function (input = {}, ctx = {}) {
  const user = ctx?.initData?.user;
  if (!user?.id) throw new EndpointError('User context required', { code: 'NO_USER' });

  const updated = await updateUserPrefs(user.id, {
    langPref: input.langPref,
    gitaAuthor: input.gitaAuthor,
    dailySub: typeof input.dailySub === 'boolean' ? input.dailySub : undefined,
    dailyHourUtc: Number.isInteger(input.dailyHourUtc) ? input.dailyHourUtc : undefined,
  });

  return {
    user: {
      tgId: updated.tgId,
      firstName: updated.firstName,
      langPref: updated.langPref,
      gitaAuthor: updated.gitaAuthor,
      dailySub: updated.dailySub,
      dailyHourUtc: updated.dailyHourUtc,
    },
  };
}
