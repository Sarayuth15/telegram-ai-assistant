import { env } from "@/lib/env";
import type { AIProvider } from "./ai-provider";
import { GeminiProvider } from "./gemini-provider";

/**
 * Used when AI_API_KEY is not set. It never fabricates an AI answer; it
 * only tells the user what is and isn't available.
 */
class UnconfiguredAIProvider implements AIProvider {
    async ask(): Promise<string> {
        return [
            "🤖 AI integration is not configured yet.",
            "",
            "You can still use the weather feature.",
            "Example: What is the weather today in Phnom Penh?",
        ].join("\n");
    }
}

export const aiService: AIProvider = env.AI_API_KEY
    ? new GeminiProvider(env.AI_API_KEY)
    : new UnconfiguredAIProvider();
