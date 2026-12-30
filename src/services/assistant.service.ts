import {
    AI_LIMIT_PER_DAY,
    createAILimiter,
} from "@/services/ai/ai-limit";
import { AIServiceError, type AIErrorReason } from "@/services/ai/ai-provider";
import { aiService } from "@/services/ai/ai.service";
import { parseWeatherQuery } from "@/services/weather/weather-query";
import {
    getForecast,
    getWeather,
    WeatherServiceError,
} from "@/services/weather/weather.service";

export const MAX_MESSAGE_LENGTH = 4000;

const AI_ERROR_REPLIES: Record<AIErrorReason, string> = {
    quota: "The AI has reached its free usage limit for now. Please try again later. Weather still works.",
    blocked: "Sorry, I can't answer that question. Please try asking it another way.",
    unavailable: "Sorry, the AI is not available right now. Please try again later.",
};

const checkAILimit = createAILimiter();

async function askAI(question: string, userKey: string): Promise<string> {
    const limit = checkAILimit(userKey);

    if (limit === "minute") {
        return "You're asking questions too quickly. Please wait a minute and try again.";
    }

    if (limit === "day") {
        return `You've reached the limit of ${AI_LIMIT_PER_DAY} AI questions per day. Please try again later. Weather still works.`;
    }

    try {
        return await aiService.ask(question);
    } catch (error) {
        if (error instanceof AIServiceError) {
            console.error("AI request failed:", error.message);
            return AI_ERROR_REPLIES[error.reason];
        }
        throw error;
    }
}

/**
 * @param userKey Identifies who is asking (e.g. a Telegram chat or client IP)
 * so AI usage can be limited per user.
 */
export async function getAssistantReply(
    message: string,
    userKey: string,
): Promise<string> {
    const input = message.trim();

    if (!input) {
        return "Please enter a message.";
    }

    if (input.length > MAX_MESSAGE_LENGTH) {
        return `Your message is too long. Please keep it under ${MAX_MESSAGE_LENGTH} characters.`;
    }

    const weather = parseWeatherQuery(input);

    if (weather) {
        try {
            return weather.day === "today"
                ? await getWeather(weather.city)
                : await getForecast(weather.city, weather.day);
        } catch (error) {
            if (error instanceof WeatherServiceError) {
                return `Sorry, I couldn't get the weather right now. ${error.message} Please try again later.`;
            }
            throw error;
        }
    }

    // Only a bare greeting: "Hi, can you explain X?" is a question for the AI.
    if (/^(?:hi|hello|hey)(?:\s+there)?[\s!.,👋]*$/iu.test(input)) {
        return "Hello! 👋 I'm your Telegram AI Assistant. Ask me a question, or ask about the weather in any city.";
    }

    return askAI(input, userKey);
}
