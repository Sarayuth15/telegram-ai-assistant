# Telegram AI Assistant

A Next.js web chat and Telegram bot. Supports greetings, live weather and forecasts
(Open-Meteo), and AI answers (Google Gemini). Without `AI_API_KEY`, general questions
get an honest "not configured" reply and everything else still works.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in values
npm run dev
```

### Environment variables (server-side only)

| Variable | Purpose |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather; needed to send replies |
| `TELEGRAM_WEBHOOK_SECRET` | Shared secret checked on every webhook request; endpoint returns 503 if unset |
| `TELEGRAM_OWNER_CHAT_ID` | Numeric chat ID that receives the scheduled Monday greeting (send `/myid` to the bot) |
| `CRON_SECRET` | Min. 16 chars. Authenticates Vercel Cron calls; cron endpoint returns 503 if unset |
| `AI_API_KEY` | Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey); AI answers are off if unset |
| `AUTH_USERNAME` | Username for the website login |
| `AUTH_PASSWORD` | Password for the website login. In `.env` files write each `$` as `\$`; in Vercel type it normally |
| `AUTH_SECRET` | Min. 32 random characters. Signs the login cookie |

## Website login

The web chat, `/api/chat` and `/api/weather` need a login. There is one account, set with
`AUTH_USERNAME`, `AUTH_PASSWORD` and `AUTH_SECRET`. **If any of them is missing, nobody can log in**
and the website stays locked. The Telegram bot and the scheduled greeting are not affected.

Create a secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

- Sessions last 7 days. Changing the username, password or secret logs everyone out.
- Login attempts are limited to 10 per 15 minutes per IP. The counter is in memory (see
  [API](#api)), so use a long, unique password.

## Telegram webhook

Deploy over HTTPS, then register the webhook (the secret must match `TELEGRAM_WEBHOOK_SECRET`):

```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -d "url=https://<your-domain>/api/telegram/webhook" \
  -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
```

## API

- `POST /api/auth/login` `{ "username": string, "password": string }` → sets the session cookie
- `POST /api/auth/logout` → clears the session cookie
- `POST /api/chat` `{ "message": string }` → `{ reply }` (login required)
- `GET /api/weather?city=...` → `{ weather }` (login required)
- `POST /api/telegram/webhook` (Telegram only)
- `GET /api/cron/morning-greeting` (Vercel Cron only; requires `Authorization: Bearer <CRON_SECRET>`)

Chat and weather endpoints are limited per IP using an in-memory limiter, which is
per instance; use a shared store for strict limits on multi-instance deployments.
AI questions have an additional limit, see [AI provider](#ai-provider).

## Scheduled Monday greeting

Sends "Good morning Sarayuth, have a nice day!" every **Monday at 6:18 AM Cambodia time**
(Asia/Phnom_Penh, UTC+7) to `TELEGRAM_OWNER_CHAT_ID`.

- **Mechanism:** Vercel Cron Jobs, configured in `vercel.json`, calling `/api/cron/morning-greeting`.
- **Schedule:** Vercel cron expressions are always **UTC**. 06:18 in UTC+7 is 23:18 UTC on the
  previous day, so the expression is `18 23 * * 0` (Sunday 23:18 UTC = Monday 06:18 Phnom Penh).
  Cambodia has no daylight saving, so this never shifts.
- **Safety check:** the route only sends when it is Monday in Asia/Phnom_Penh; otherwise it
  logs "skipped".
- **Logs:** each run logs `[cron:morning-greeting] sent|skipped|failed` with a timestamp
  (Vercel → project → Logs, filter by `/api/cron/morning-greeting`). Failures return 502/503
  and are not retried by Vercel.

### Plan limitation (important)

On the **Hobby** plan Vercel runs cron jobs at most once per day and may fire them anywhere
within the scheduled **hour** (e.g. 06:18–07:17 Phnom Penh), so exact-minute delivery is not
guaranteed. Exact-minute scheduling requires the **Pro** plan. Cron jobs only run on
**production** deployments.

### Setup

1. Send `/myid` to the bot and copy the number it replies with.
2. In Vercel → Settings → Environment Variables (Production), add `TELEGRAM_OWNER_CHAT_ID`
   and `CRON_SECRET` (alongside the existing bot token and webhook secret).
3. Redeploy to production (environment changes apply only to new deployments). Check
   Settings → Cron Jobs shows `/api/cron/morning-greeting` with `18 23 * * 0`.

### Testing

```bash
# Manual send, bypassing the Monday check (use your real CRON_SECRET)
curl -H "Authorization: Bearer <CRON_SECRET>"   "https://<your-domain>/api/cron/morning-greeting?force=true"
# Without ?force=true on a non-Monday it returns {"ok":true,"status":"skipped",...}
```

You can also use "Run" next to the job in Vercel → Settings → Cron Jobs (this does not
bypass the Monday check).

## AI provider

General questions are answered by Google Gemini (`gemini-3.5-flash-lite`, set in
`src/services/ai/gemini-provider.ts`) through the `AIProvider` interface.

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Set `AI_API_KEY` in `.env.local`, and in Vercel → Settings → Environment Variables.
3. Restart the dev server, or redeploy on Vercel.

- **Limits:** 5 AI questions per minute and 30 per 24 hours, per Telegram chat or web client
  IP (`src/services/ai/ai-limit.ts`). Weather and commands do not count. The counters are in
  memory, so they reset when a server instance restarts and are not shared between instances.
  Google's own quota for your project still applies; see
  [your limits](https://aistudio.google.com/rate-limit).
- **Privacy:** on the free tier, Google uses submitted content to improve its products. Users are
  told in `/help` and on the web page not to send private information.
- **No memory or live data:** each question is answered on its own, without earlier messages.

## Weather

Ask for a city, optionally with a day: `weather in Phnom Penh`, `weather in Phnom Penh tomorrow`,
`weather in Phnom Penh the day after tomorrow`. Days follow the city's own time zone.

## Scripts

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
