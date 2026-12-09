import { api } from 'sdk';
import { COLLECTIONS, stepGitaRef } from '../lib/constants.js';
import {
  ensureUser,
  cycleLangPref,
  updateUserPrefs,
  toggleBookmark,
  deleteBookmarkById,
} from '../lib/store.js';
import {
  showHome,
  showAbout,
  showHelp,
  showGitaChapters,
  showGitaChapter,
  showGitaVerse,
  showGitaAuthors,
  showUpanishadsMenu,
  showUpanishadWork,
  showUpanishadMantra,
  showVedasMenu,
  showRigvedaMandalas,
  showRigvedaMantra,
  showYajurvedaChapters,
  showYajurvedaMantra,
  showSamavedaMenu,
  showSamavedaMantra,
  showAtharvavedaKandas,
  showAtharvavedaMantra,
  showSearchPage,
  openSearchItem,
  showBookmarks,
  openBookmark,
  showSettings,
  showDailyVerse,
  showRandomScripture,
} from '../lib/actions.js';

const COL_ALIAS = {
  bg: 'bhagavad-gita',
  up: 'upanishads',
  rv: 'rigveda',
  yv: 'yajurveda',
  sv: 'samaveda',
  av: 'atharvaveda',
};

export default async function (cq) {
  const data = String(cq?.data || '');
  if (!data) {
    await api.answerCallbackQuery({ callback_query_id: cq.id }).catch(() => {});
    return;
  }

  const user = await ensureUser(cq.from);
  const msg = cq.message;
  const isPrivate = cq.inline_message_id
    ? false
    : msg?.chat?.type === 'private';

  const target = cq.inline_message_id
    ? { mode: 'edit', inlineMessageId: cq.inline_message_id, isPrivate: false }
    : msg && msg.date !== 0
      ? { mode: 'edit', chatId: msg.chat.id, messageId: msg.message_id, isPrivate }
      : { mode: 'send', chatId: cq.from.id, isPrivate: true };

  let toast = '';
  const parts = data.split(':');
  const [ns, act, ...args] = parts;

  try {
    if (ns === 'h') {
      if (act === 'a') await showAbout(target);
      else if (act === 'h') await showHelp(target);
      else await showHome(target, user);
    } else if (ns === 'g') {
      if (act === 'c') {
        await showGitaChapters(target);
      } else if (act === 'h') {
        await showGitaChapter(target, user, Number(args[0]));
      } else if (act === 'v') {
        await showGitaVerse(target, user, Number(args[0]), Number(args[1]), {
          showComment: args[2] === '1',
          commentPage: Number(args[3] || 0),
        });
      } else if (act === 's') {
        const next = stepGitaRef(Number(args[0]), Number(args[1]), Number(args[2]));
        await showGitaVerse(target, user, next.chapter, next.verse, {
          showComment: args[3] === '1',
          commentPage: 0,
        });
      } else if (act === 'a') {
        await showGitaAuthors(target, user, Number(args[0]), Number(args[1]), Number(args[2] || 0));
      } else if (act === 'sa') {
        const updated = await updateUserPrefs(user.tgId, { gitaAuthor: args[2] });
        toast = `Author switched to ${args[2]}`;
        await showGitaVerse(target, updated, Number(args[0]), Number(args[1]), { showComment: true });
      } else if (act === 'l') {
        const updated = await cycleLangPref(user.tgId);
        toast = `Language: ${updated.langPref.toUpperCase()}`;
        await showGitaVerse(target, updated, Number(args[0]), Number(args[1]), {
          showComment: args[2] === '1',
        });
      }
    } else if (ns === 'u') {
      if (act === 'p') {
        await showUpanishadsMenu(target, 'principal', Number(args[0] || 0));
      } else if (act === 'all') {
        await showUpanishadsMenu(target, 'all', Number(args[0] || 0));
      } else if (act === 'w') {
        await showUpanishadWork(target, user, args[0]);
      } else if (act === 'm') {
        await showUpanishadMantra(target, user, args[0], Number(args[1] || 1));
      }
    } else if (ns === 'v' && act === 'm') {
      await showVedasMenu(target);
    } else if (ns === 'rv') {
      if (act === 'm') await showRigvedaMandalas(target);
      else if (act === 's') await showRigvedaMantra(target, user, Number(args[0]), Number(args[1]), Number(args[2]));
    } else if (ns === 'yv') {
      if (act === 'm') await showYajurvedaChapters(target, Number(args[0] || 0));
      else if (act === 'v') await showYajurvedaMantra(target, user, Number(args[0]), Number(args[1]));
    } else if (ns === 'sv') {
      if (act === 'm') await showSamavedaMenu(target);
      else if (act === 'v') await showSamavedaMantra(target, user, Number(args[0]));
    } else if (ns === 'av') {
      if (act === 'm') await showAtharvavedaKandas(target);
      else if (act === 's') await showAtharvavedaMantra(target, user, Number(args[0]), Number(args[1]), Number(args[2]));
    } else if (ns === 'sr') {
      if (act === 'p') await showSearchPage(target, args[0], Number(args[1] || 0));
      else if (act === 'o') await openSearchItem(target, user, args[0], Number(args[1] || 0));
    } else if (ns === 'b') {
      if (act === 'l') {
        await showBookmarks(target, user, Number(args[0] || 0));
      } else if (act === 'o') {
        await openBookmark(target, user, Number(args[0]));
      } else if (act === 'd') {
        await deleteBookmarkById(user.tgId, Number(args[0]));
        toast = 'Bookmark removed';
        await showBookmarks(target, user, Number(args[1] || 0));
      } else if (act === 't') {
        const col = COL_ALIAS[args[0]] || args[0];
        const refKey = args.slice(1).join(':');
        const label = `${COLLECTIONS[col]?.title || col} ${refKey.replace(/\//g, '.')}`;
        const res = await toggleBookmark(user.tgId, { collection: col, refKey, title: label });
        toast = res.saved ? 'Saved to Bookmarks 🔖' : 'Removed from Bookmarks';

        // Re-render current verse/mantra button state cleanly
        if (col === 'bhagavad-gita') {
          const [c, v] = refKey.split('/').map(Number);
          await showGitaVerse(target, user, c, v);
        } else if (col === 'upanishads') {
          const [slug, num] = refKey.split('/');
          await showUpanishadMantra(target, user, slug, Number(num));
        } else if (col === 'rigveda') {
          const [m, s, n] = refKey.split('/').map(Number);
          await showRigvedaMantra(target, user, m, s, n);
        } else if (col === 'yajurveda') {
          const [a, n] = refKey.split('/').map(Number);
          await showYajurvedaMantra(target, user, a, n);
        } else if (col === 'samaveda') {
          await showSamavedaMantra(target, user, Number(refKey));
        } else if (col === 'atharvaveda') {
          const [k, s, n] = refKey.split('/').map(Number);
          await showAtharvavedaMantra(target, user, k, s, n);
        }
      }
    } else if (ns === 's') {
      if (act === 'm') {
        await showSettings(target, user);
      } else if (act === 'lang') {
        const updated = await cycleLangPref(user.tgId);
        toast = `Language: ${updated.langPref.toUpperCase()}`;
        await showSettings(target, updated);
      } else if (act === 'hr') {
        const hr = Number(args[0]);
        const updated = await updateUserPrefs(user.tgId, { dailyHourUtc: hr, dailySub: true });
        toast = `Daily Slok set to ${String(hr).padStart(2, '0')}:00 UTC`;
        await showSettings(target, updated);
      }
    } else if (ns === 'd') {
      if (act === 'v') {
        await showDailyVerse(target, user);
      } else if (act === 't') {
        const updated = await updateUserPrefs(user.tgId, { dailySub: !user.dailySub });
        toast = updated.dailySub ? 'Daily Slok enabled ☀️' : 'Daily Slok paused';
        await showSettings(target, updated);
      }
    } else if (ns === 'r') {
      await showRandomScripture(target, user, act === 'u' ? 'upanishad' : 'gita');
    }
  } catch (err) {
    console.error('Callback handler error', err);
    toast = 'Could not load content — try again.';
  }

  await api
    .answerCallbackQuery({
      callback_query_id: cq.id,
      ...(toast ? { text: toast } : {}),
    })
    .catch(() => {});
}
