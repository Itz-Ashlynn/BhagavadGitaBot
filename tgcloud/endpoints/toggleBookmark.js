import { EndpointError } from 'sdk';
import { ensureUser, toggleBookmark, listBookmarks } from '../lib/store.js';

export default async function (input = {}, ctx = {}) {
  const user = ctx?.initData?.user;
  if (!user?.id) throw new EndpointError('User context required', { code: 'NO_USER' });

  const collection = String(input.collection || '').trim();
  const refKey = String(input.ref || '').trim();
  const title = String(input.title || `${collection} ${refKey}`).trim();
  const snippet = String(input.snippet || '').trim();
  if (!collection || !refKey) {
    throw new EndpointError('Collection and reference required', { code: 'INVALID_INPUT' });
  }

  await ensureUser(user);
  const res = await toggleBookmark(user.id, { collection, refKey, title, snippet });
  const bookmarks = await listBookmarks(user.id);
  return { saved: res.saved, bookmarks };
}
