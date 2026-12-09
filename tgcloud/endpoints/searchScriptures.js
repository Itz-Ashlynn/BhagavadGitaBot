import { EndpointError } from 'sdk';
import { parseNaturalQuery } from '../lib/parser.js';
import { searchScriptures } from '../lib/search.js';
import { getUpanishadsList } from '../lib/vedic.js';

export default async function (input = {}) {
  const query = String(input.query || '').trim();
  const scope = String(input.scope || 'all').trim();
  if (!query) throw new EndpointError('Search query cannot be empty', { code: 'EMPTY_QUERY' });

  const upList = await getUpanishadsList().catch(() => []);
  const slugSet = new Set(upList.map((u) => u.id));
  const parsed = parseNaturalQuery(query, slugSet);

  let directHit = null;
  if (parsed.type === 'gita_verse') {
    directHit = {
      collection: 'bhagavad-gita',
      refKey: `${parsed.chapter}/${parsed.verse}`,
      title: `Bhagavad Gita ${parsed.chapter}.${parsed.verse}`,
      snippet: 'Direct verse jump',
    };
  } else if (parsed.type === 'upanishad') {
    directHit = {
      collection: 'upanishads',
      refKey: `${parsed.slug}/${parsed.number || 1}`,
      title: `${parsed.slug} #${parsed.number || 1}`,
      snippet: 'Direct Upanishad record jump',
    };
  } else if (parsed.type === 'rigveda') {
    directHit = {
      collection: 'rigveda',
      refKey: `${parsed.mandala}/${parsed.sukta}/${parsed.mantra || 1}`,
      title: `Rigveda ${parsed.mandala}.${parsed.sukta}.${parsed.mantra || 1}`,
      snippet: 'Direct Rigveda mantra jump',
    };
  } else if (parsed.type === 'yajurveda') {
    directHit = {
      collection: 'yajurveda',
      refKey: `${parsed.adhyaya}/${parsed.mantra || 1}`,
      title: `Yajurveda ${parsed.adhyaya}.${parsed.mantra || 1}`,
      snippet: 'Direct Yajurveda mantra jump',
    };
  } else if (parsed.type === 'samaveda') {
    directHit = {
      collection: 'samaveda',
      refKey: `${parsed.number}`,
      title: `Samaveda #${parsed.number}`,
      snippet: 'Direct Samaveda mantra jump',
    };
  } else if (parsed.type === 'atharvaveda') {
    directHit = {
      collection: 'atharvaveda',
      refKey: `${parsed.kanda}/${parsed.sukta}/${parsed.mantra || 1}`,
      title: `Atharvaveda ${parsed.kanda}.${parsed.sukta}.${parsed.mantra || 1}`,
      snippet: 'Direct Atharvaveda mantra jump',
    };
  }

  const results = await searchScriptures(query, { scope, limit: 35 });
  if (directHit) {
    const filtered = results.filter(
      (r) => !(r.collection === directHit.collection && r.refKey === directHit.refKey)
    );
    return { directHit, results: [directHit, ...filtered] };
  }
  return { directHit: null, results };
}
