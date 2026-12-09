import { bumpStat } from '../lib/store.js';

export default async function (chosen) {
  if (!chosen?.result_id) return;
  await bumpStat('inline_shares');
}
