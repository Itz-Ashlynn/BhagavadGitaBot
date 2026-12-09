import { EndpointError } from 'sdk';
import { ensureUser } from '../lib/store.js';
import { openRef } from '../lib/actions.js';

export default async function (input = {}, ctx = {}) {
  const tgUser = ctx?.initData?.user;
  if (!tgUser?.id) throw new EndpointError('User context required', { code: 'NO_USER' });

  const collection = String(input.collection || '').trim();
  const ref = String(input.ref || '').trim();
  if (!collection || !ref) {
    throw new EndpointError('Collection and reference required', { code: 'INVALID_INPUT' });
  }

  const user = await ensureUser(tgUser);
  const target = { mode: 'send', chatId: tgUser.id, isPrivate: true };
  await openRef(target, user, collection, ref);
  return { sent: true };
}
