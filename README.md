# 🕉 Vedic Scriptures Bot & Mini App (`@ARBhagavadGitaBot`)

An advanced Telegram bot and responsive Mini App built natively on **Telegram Serverless (`tgcloud`)** and **Telegram Bot API 10.5**, powered by the open **[Vedic Scriptures API](https://vedicscriptures.github.io/)**.

Read, search, bookmark, and share verses across **six complete Sanskrit scripture collections** right inside Telegram chats, inline mode, or the interactive Mini App reader — with zero servers, zero containers, and an integrated SQLite database.

- **Bot:** [@ARBhagavadGitaBot](https://t.me/ARBhagavadGitaBot)
- **Mini App:** [https://app9020097346.tgcloud.ai/](https://app9020097346.tgcloud.ai/)
- **Web Portal (GitHub Pages):** [https://itz-ashlynn.github.io/BhagavadGitaBot/](https://itz-ashlynn.github.io/BhagavadGitaBot/)
- **Creator:** [Ashlynn Repository](https://t.me/Ashlynn_Repository)
- **Scripture APIs:** [vedicscriptures.github.io](https://vedicscriptures.github.io/)

---

## ✨ Features

### 📚 Six Complete Scripture Collections
1. **Bhagavad Gita (`/bhagavad-gita/`)** — All **18 chapters** and **701 verses** (plus closing chapter colophons), Sanskrit Devanagari, IAST transliteration, Hindi & English translations, and **22 classical & modern commentators** (Swami Sivananda, Swami Tejomayananda, A.C. Bhaktivedanta Swami Prabhupada, Swami Ramsukhdas, Swami Chinmayananda, Adi Shankaracharya, Sri Ramanuja, and more).
2. **Upanishads (`/upanishads/`)** — All **108 Upanishads in canonical Muktika order** (**8,328 records**), including Principal 12 quick navigation, hierarchical section locators (`Adhyaya`, `Valli`, `Khanda`, `Prashna`, `Mundaka`, `Brahmana`, `Anuvaka`), peace invocations, and IAST.
3. **Rigveda (`/rigveda/`)** — 10 Mandalas, 1,028 Suktas, **10,552 accented mantras** with IAST, English, and Hindi translations.
4. **Yajurveda (`/yajurveda/madhyandina/`)** — Shukla Yajurveda Madhyandina recension, 40 Adhyayas, **1,975 mantras**.
5. **Samaveda (`/samaveda/kauthuma/`)** — Kauthuma recension across Purvarchika (1–650) & Uttararchika (651–1,875), **1,875 mantras**.
6. **Atharvaveda (`/atharvaveda/shaunaka/`)** — 20 Kandas, 731 Suktas, **5,933 mantras** with Hindi and English translations.

### 🤖 Bot API 10.5 & Telegram Serverless Capabilities
- **Smart Reference & Full-Text Search**: Type `2.47`, `BG 18:66`, `isha 1`, `rigveda 1.1.1`, `yajurveda 40.1`, `samaveda 651`, `atharvaveda 12.1.1`, or any keyword (`karma`, `dharma`, `peace`, `agni`) directly in private chat or via `/search`.
- **SQLite Pre-Indexed Search (`gita_verses` & `library_index`)**: Seeded by a self-chaining background task (`tasks/syncIndex.js`) for millisecond search across all 701 Gita verses and 2,000+ scripture index pages.
- **Inline Mode Anywhere (`@ARBhagavadGitaBot <query>`)**: Share formatted Gita verses, Upanishad mantras, and Vedas in any chat with pagination, `CopyTextButton`, and deep links.
- **Interactive Navigation & Rich Formatting**:
  - Expandable `<blockquote expandable>` commentaries with automatic 4,096-character pagination.
  - Styled `InlineKeyboardButton` controls (`primary`, `success`, `danger`), one-tap `copy_text`, `DisabledButton` page indicators, and private-chat `web_app` launchers.
  - Scoped commands (`default`, `all_private_chats`, `all_group_chats`), automated bot description, short description, inline placeholder, and `callback_query_mode: 'auto'` via `setMySettings`.
- **Cloud Bookmarks & Daily Slok Cron (`schedules`)**:
  - Save verses across any collection into SQLite (`bookmarks`) synced between the bot chat and the Mini App.
  - Subscribe to daily Bhagavad Gita Slok delivery at your chosen UTC hour via the hourly cron schedule (`dailyBroadcast`).
- **Responsive Modern Mini App (`dist/`)**:
  - Mobile-first warm **Desert Sand** (`#3E2A1F` · `#6B4426` · `#A0673A` · `#D9A870` · `#F4D9B6` · `#FFF6E8`) glassmorphism UI (`360px` phones, `768px` tablets, `1024px+` desktop) with light/dark modes, reading scale (`A-` / `A` / `A+`), collapsible commentaries, and Telegram `BackButton` + `HapticFeedback`.
  - Bidirectional `Telegram.WebApp.Serverless.call(...)` integration for search, reading history, bookmarks, preferences, and sending passages straight to your bot chat.

---

## 💬 Bot Commands

| Command | Description |
| :--- | :--- |
| `/start` | Welcome hub & deep-link router (`/start gita_2_47`, `/start up_isha_1`) |
| `/gita [ch] [verse]` | Browse Bhagavad Gita chapters (1–18), summaries, or jump to a verse |
| `/slok <ch> <verse>` | Read a specific Bhagavad Gita slok (`/getSlok` also supported) |
| `/chapters` | Interactive Bhagavad Gita 18-chapter browser |
| `/random` | Random Bhagavad Gita slok or Upanishad mantra (`/randomSlok` also supported) |
| `/upanishads [work] [num]` | Browse Principal 12 & all 108 Upanishads or open a mantra |
| `/vedas` | Hub for Rigveda, Yajurveda, Samaveda & Atharvaveda |
| `/rigveda` · `/yajurveda` · `/samaveda` · `/atharvaveda` | Direct access to each Veda |
| `/search <query>` | Search verses, translations, commentaries, Upanishads & Vedas |
| `/daily` | View today's Daily Bhagavad Gita Slok |
| `/bookmarks` | Manage saved passages across all 6 collections |
| `/settings` · `/authors` | Choose display language (`EN`/`HI`/`Both`), 22 Gita commentators & daily hour |
| `/app` | Launch the interactive Mini App Scripture Reader |
| `/about` · `/help` | Bot info, attribution & command guide |

---

## 🗂 Project Structure

```text
BhagavadGitaBot/
├── tgcloud/
│   ├── schema.js                  # SQLite tables (users, bookmarks, reading_history, gita_verses, library_index)
│   ├── handlers/
│   │   ├── message.js             # Commands, deep links, smart ref & keyword search
│   │   ├── callback_query.js      # Inline pagination, author/lang switching, bookmarks
│   │   ├── inline_query.js        # Inline search across all 6 collections
│   │   └── chosen_inline_result.js
│   ├── endpoints/                 # Verified Mini App APIs (POST /api/<name>)
│   │   ├── getBootstrap.js
│   │   ├── getPassage.js
│   │   ├── searchScriptures.js
│   │   ├── toggleBookmark.js
│   │   ├── saveSettings.js
│   │   └── sendToChat.js
│   ├── tasks/                     # Background tasks & cron handlers
│   │   ├── configureBot.js        # Applies Bot API commands, descriptions, avatar photo & settings
│   │   ├── syncIndex.js           # Self-chaining indexer for Gita 701 verses + library data.json
│   │   └── dailyBroadcast.js      # Hourly UTC cron delivery with 429/403 handling
│   └── lib/                       # Shared pure & SDK helpers
├── webapp/                        # Mini App source (HTML/CSS/JS + Desert Sand icon.svg & bot-avatar.jpg)
├── dist/                          # Built Mini App static bundle deployed to tgcloud
├── scripts/build-webapp.mjs       # Builds webapp/ -> dist/
├── tests/bot.test.mjs             # Unit & live API contract tests
├── tgcloud.jsonc                  # Static hosting & UTC cron schedules config
├── DEPLOYMENT.md                  # Step-by-step Telegram Serverless deployment guide
└── LICENSE
```

---

## 🧪 Local Development & Testing

```bash
# Build Mini App static bundle
npm run build

# Run unit + Vedic Scriptures API contract tests
npm test
```

For full deployment instructions on **Telegram Serverless (`tgcloud`)**, see **[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## 🙏 Credits & License

- **Creator:** [Ashlynn Repository](https://t.me/Ashlynn_Repository)
- **Scripture Content & JSON APIs:** [Vedic Scriptures (`vedicscriptures.github.io`)](https://vedicscriptures.github.io/) by [@PtPrashantTripathi](https://github.com/PtPrashantTripathi) and contributors.
- **Hosting & SDK:** [Telegram Serverless (`tgcloud`)](https://core.telegram.org/bots/serverless) & [Telegram Bot API](https://core.telegram.org/bots/api).
- **Author:** [Itz-Ashlynn](https://github.com/Itz-Ashlynn) · Licensed under [MIT](LICENSE).
