import { getAssistantReply } from "@/services/assistant.service";

const START_REPLY =
    "Hello! 👋 Welcome to your assistant.\n\n" +
    "Ask me a question, ask about the weather, or use /help.";

const HELP_REPLY =
    "Available commands:\n" +
    "/start - Start the bot\n" +
    "/help - Show help\n\n" +
    "Examples:\n" +
    "What is the weather today in Phnom Penh?\n" +
    "Weather in Siem Reap tomorrow\n" +
    "Explain photosynthesis in simple words\n\n" +
    "AI answers come from Google Gemini and can be wrong. " +
    "Please don't send private information.";

/** Returns the lowercase command name (without "/" or "@bot"), if any. */
export function parseCommand(text: string): string | undefined {
    const match = text.match(/^\/([a-z0-9_]+)(?:@\w+)?(?:\s|$)/i);
    return match?.[1]?.toLowerCase();
}

export interface TelegramReplyContext {
    chatId: number;
}

export async function getTelegramReply(
    text: string,
    context: TelegramReplyContext,
): Promise<string> {
    const command = parseCommand(text);

    if (command === "start") return START_REPLY;
    if (command === "help") return HELP_REPLY;
    if (command === "myid") {
        return `Your chat ID is: ${context.chatId}`;
    }
    if (command) return "Unknown command. Use /help to see what I can do.";

    return getAssistantReply(text, `telegram:${context.chatId}`);
}
