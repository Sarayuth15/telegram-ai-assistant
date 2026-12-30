import { z } from "zod";
import { AIServiceError, type AIProvider } from "./ai-provider";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// Two attempts must finish well before Telegram gives up on the webhook
// and re-sends the update.
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 500;

// Keeps answers within one Telegram message in most languages.
const MAX_OUTPUT_TOKENS = 1500;

const SYSTEM_INSTRUCTION = [
    "You are a helpful assistant in a Telegram bot and a web chat.",
    "Reply in the same language as the user.",
    "Keep answers short and clear. Use plain text only, without Markdown or HTML.",
    "Each message is independent: you cannot see earlier messages.",
    "You have no live data, including weather, news, prices, and the current date or time. Never invent it; say that you don't have it.",
    "For weather, tell the user to ask with a city, for example: weather in Phnom Penh tomorrow.",
    "If you are not sure about something, say so.",
].join("\n");

const responseSchema = z.object({
    candidates: z
        .array(
            z.object({
                content: z
                    .object({
                        parts: z
                            .array(
                                z.object({
                                    text: z.string().optional(),
                                    thought: z.boolean().optional(),
                                }),
                            )
                            .optional(),
                    })
                    .optional(),
                finishReason: z.string().optional(),
            }),
        )
        .optional(),
    promptFeedback: z
        .object({ blockReason: z.string().optional() })
        .optional(),
});

const BLOCKED_FINISH_REASONS = new Set([
    "SAFETY",
    "RECITATION",
    "BLOCKLIST",
    "PROHIBITED_CONTENT",
    "SPII",
]);

function parseAnswer(body: unknown): string {
    const parsed = responseSchema.safeParse(body);

    if (!parsed.success) {
        throw new AIServiceError(
            "unavailable",
            "Gemini returned unexpected data.",
        );
    }

    const blockReason = parsed.data.promptFeedback?.blockReason;

    if (blockReason) {
        throw new AIServiceError(
            "blocked",
            `Gemini blocked the prompt (${blockReason}).`,
        );
    }

    const candidate = parsed.data.candidates?.[0];
    const finishReason = candidate?.finishReason ?? "none";

    if (BLOCKED_FINISH_REASONS.has(finishReason)) {
        throw new AIServiceError(
            "blocked",
            `Gemini blocked the answer (${finishReason}).`,
        );
    }

    const text = (candidate?.content?.parts ?? [])
        .filter((part) => !part.thought)
        .map((part) => part.text ?? "")
        .join("")
        .trim();

    if (!text) {
        throw new AIServiceError(
            "unavailable",
            `Gemini returned no text (finish reason: ${finishReason}).`,
        );
    }

    return finishReason === "MAX_TOKENS" ? `${text}…` : text;
}

export class GeminiProvider implements AIProvider {
    constructor(private readonly apiKey: string) {}

    async ask(question: string): Promise<string> {
        let response = await this.request(question);

        for (
            let attempt = 1;
            attempt < MAX_ATTEMPTS && response.status >= 500;
            attempt++
        ) {
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
            response = await this.request(question);
        }

        if (response.status === 429) {
            throw new AIServiceError("quota", "Gemini quota reached (HTTP 429).");
        }

        if (!response.ok) {
            // 400 and 403 usually mean the API key is invalid or restricted.
            throw new AIServiceError(
                "unavailable",
                `Gemini request failed (HTTP ${response.status}).`,
            );
        }

        let body: unknown;

        try {
            body = await response.json();
        } catch {
            throw new AIServiceError(
                "unavailable",
                "Gemini response could not be read.",
            );
        }

        return parseAnswer(body);
    }

    private async request(question: string): Promise<Response> {
        try {
            return await fetch(GEMINI_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    // A header, not "?key=", so the key never appears in URLs.
                    "x-goog-api-key": this.apiKey,
                },
                body: JSON.stringify({
                    systemInstruction: {
                        parts: [{ text: SYSTEM_INSTRUCTION }],
                    },
                    contents: [{ role: "user", parts: [{ text: question }] }],
                    generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
                }),
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
                cache: "no-store",
            });
        } catch {
            throw new AIServiceError(
                "unavailable",
                "Gemini could not be reached or timed out.",
            );
        }
    }
}
