# 🚀 Deployment Guide — Telegram Serverless (`tgcloud`)

This bot runs natively on **[Telegram Serverless](https://core.telegram.org/bots/serverless)** using `@tgcloud/cli` (`v0.3.0+`) — no VPS, containers, or external database needed.

---

## 1. Prerequisites

- **Node.js 18+** (`node -v`)
- A Telegram bot created via **[@BotFather](https://t.me/BotFather)** with **Serverless** enabled:
  1. Open `@BotFather` → select your bot → **Serverless** → turn it **On**.
  2. Copy your **CLI Access Token** (`app<id>:<secret>`) from **Serverless → CLI Access → Access token**.
  *(Keep this token secret — never commit it to Git or `.tgcloud/`.)*

---

## 2. Install & Authenticate

```bash
git clone https://github.com/Itz-Ashlynn/BhagavadGitaBot.git
cd BhagavadGitaBot
npm install

# Interactive login (stores credentials in git-ignored .tgcloud/credentials):
npx tgcloud login
```

Or for CI/CD / non-interactive terminals, export `TGCLOUD_TOKEN`:

```bash
# Bash / macOS / Linux
export TGCLOUD_TOKEN="app<id>:<secret>"

# PowerShell (Windows)
$env:TGCLOUD_TOKEN = "app<id>:<secret>"
```

---

## 3. Build, Deploy & Migrate Database

Deploying code and applying SQLite schema migrations are separate safe steps in `tgcloud`:

```bash
# 1. Build Mini App static assets (webapp/ -> dist/) and push all modules, static files & schedules
npm run deploy

# 2. Review and apply database tables (users, bookmarks, reading_history, gita_verses, library_index)
npx tgcloud migrate --safe

# 3. Verify webhook matches deployed handlers (message, callback_query, inline_query, chosen_inline_result)
npx tgcloud webhook sync
```

After pushing, the CLI prints your Mini App URL (`https://app<id>.tgcloud.ai/`).

---

## 4. Configure Bot API Profile & Seed Search Index

Run the two setup tasks remotely on the Telegram Serverless platform:

```bash
# 1. Configure Bot API commands (default/private/group), description, short description,
#    inline mode, callback_query_mode, and the Mini App menu button:
npx tgcloud run tasks/configureBot '{}'

# 2. Seed SQLite search index (2,004 library pages + all 701 Bhagavad Gita verses via chained background tasks):
npx tgcloud run tasks/syncIndex '{ stage: "library", offset: 0 }'
```

Check background task progress and schedules anytime:

```bash
npx tgcloud tasks
```

---

## 5. Testing & Auditing

### Run Local Unit & API Contract Tests

```bash
npm test
```

### Run Live Handlers & Endpoints via `tgcloud run`

```bash
# Audit Bot API configuration and SQLite index counts
npx tgcloud run tasks/configureBot '{ auditOnly: true }'

# Simulate a message update
npx tgcloud run handlers/message '{ chat: { id: 1, type: "private" }, from: { id: 1, first_name: "Arjuna" }, text: "/gita 2 47" }'

# Simulate an inline query
npx tgcloud run handlers/inline_query '{ id: "iq1", from: { id: 1, first_name: "Arjuna" }, query: "karma", offset: "" }'

# Simulate a Mini App endpoint call
npx tgcloud run endpoints/getPassage '{ collection: "bhagavad-gita", ref: "2/47" }' --ctx '{ initData: { user: { id: 1, first_name: "Arjuna" } } }'

# Preview Daily Slok message to a specific chat_id
npx tgcloud run tasks/dailyBroadcast '{ previewChatId: 123456789 }'
```

### Inspect Project Sync & Webhook Health

```bash
npx tgcloud status
npx tgcloud webhook
npx tgcloud tasks
```

---

## 6. Updating & Redeploying

Whenever you modify code under `tgcloud/` or `webapp/`:

```bash
npm test
npm run deploy
npx tgcloud migrate --safe   # Only needed when tgcloud/schema.js changes
```

For schema deletions, remember `tgcloud` never drops tables/columns automatically on delete — mark them `.deprecated('reason')` in `tgcloud/schema.js`, push, and confirm during `npx tgcloud migrate`.
