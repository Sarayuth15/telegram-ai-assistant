# Project Context

The application provides a web chat UI and Telegram bot.

Current features:
- Greeting responses
- Weather lookup by city (Open-Meteo, with timeout and one retry): current, tomorrow, day after tomorrow
- AI answers for general questions (Google Gemini, src/services/ai/gemini-provider.ts; needs AI_API_KEY)
- AI limit per Telegram chat or web client IP: 5 per minute, 30 per day (in-memory)
- Telegram /start and /help (webhook at /api/telegram/webhook, secret-verified)
- Scheduled Monday 6:18 AM (Asia/Phnom_Penh) greeting via Vercel Cron (/api/cron/morning-greeting, vercel.json, UTC 18 23 * * 0)
- Telegram /myid command (returns chat ID for TELEGRAM_OWNER_CHAT_ID)
- Web chat UI: full-screen, light/dark by system setting, weather replies shown as cards (src/lib/weather-reply.ts reads the text from weather.service.ts)
- Next.js chat API (/api/chat) and weather API (/api/weather), both rate limited per IP (in-memory)

- Website login with one account (AUTH_USERNAME, AUTH_PASSWORD, AUTH_SECRET): src/proxy.ts protects pages, rejectWithoutSession protects /api/chat and /api/weather

Not yet implemented:
- Persistent conversation history
- Database
- User accounts (there is one shared website login)
- Forecast for a specific date or weekday
- Production monitoring
- Shared (multi-instance) rate limiting

Weather queries must use the weather service.
General questions must use the AI provider abstraction.
Never fabricate weather information or AI responses.
