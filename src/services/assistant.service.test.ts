import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/ai/ai.service", () => ({
    aiService: { ask: vi.fn(async () => "AI answer") },
}));
vi.mock("@/services/weather/weather.service", async (importOriginal) => ({
    ...(await importOriginal<
        typeof import("@/services/weather/weather.service")
    >()),
    getWeather: vi.fn(),
    getForecast: vi.fn(),
}));

import { AI_LIMIT_PER_MINUTE } from "@/services/ai/ai-limit";
import { AIServiceError } from "@/services/ai/ai-provider";
import { aiService } from "@/services/ai/ai.service";
import {
    getForecast,
    getWeather,
    WeatherServiceError,
} from "@/services/weather/weather.service";
import { getAssistantReply } from "./assistant.service";

afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
});

describe("getAssistantReply", () => {
    it("rejects empty and oversized input", async () => {
        expect(await getAssistantReply("   ", "input")).toBe(
            "Please enter a message.",
        );
        expect(await getAssistantReply("x".repeat(4001), "input")).toContain(
            "too long",
        );
    });

    it("routes current weather questions to the weather service", async () => {
        vi.mocked(getWeather).mockResolvedValueOnce("sunny");

        expect(await getAssistantReply("weather in Rome?", "w")).toBe("sunny");
        expect(getWeather).toHaveBeenCalledWith("Rome");
        expect(getForecast).not.toHaveBeenCalled();
    });

    it("uses the forecast, not current weather, for tomorrow", async () => {
        vi.mocked(getForecast).mockResolvedValueOnce("rain");

        expect(await getAssistantReply("weather in Rome tomorrow?", "w")).toBe(
            "rain",
        );
        expect(getForecast).toHaveBeenCalledWith("Rome", "tomorrow");
        expect(getWeather).not.toHaveBeenCalled();
    });

    it("returns a friendly message when the weather service fails", async () => {
        vi.mocked(getWeather).mockRejectedValueOnce(
            new WeatherServiceError("Weather location lookup failed."),
        );

        expect(await getAssistantReply("weather in Rome", "w")).toContain(
            "couldn't get the weather",
        );
    });

    it.each(["Hello there", "hi", "Hey!", "Hello 👋"])(
        "greets the user for %j without using the AI",
        async (input) => {
            expect(await getAssistantReply(input, "greet")).toContain("Hello!");
            expect(aiService.ask).not.toHaveBeenCalled();
        },
    );

    it("sends a question that starts with a greeting to the AI", async () => {
        const question = "Hi, can you explain gravity?";

        expect(await getAssistantReply(question, "q")).toBe("AI answer");
        expect(aiService.ask).toHaveBeenCalledWith(question);
    });

    it("limits AI questions per user but not weather", async () => {
        vi.mocked(getWeather).mockResolvedValue("sunny");

        for (let i = 0; i < AI_LIMIT_PER_MINUTE; i++) {
            expect(await getAssistantReply("Why?", "busy")).toBe("AI answer");
        }

        expect(await getAssistantReply("Why?", "busy")).toContain("too quickly");
        expect(aiService.ask).toHaveBeenCalledTimes(AI_LIMIT_PER_MINUTE);
        expect(await getAssistantReply("weather in Rome", "busy")).toBe("sunny");
        expect(await getAssistantReply("Why?", "other")).toBe("AI answer");
    });

    it.each([
        ["quota", "free usage limit"],
        ["blocked", "can't answer that question"],
        ["unavailable", "not available right now"],
    ] as const)("explains a %s AI error", async (reason, expected) => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        vi.mocked(aiService.ask).mockRejectedValueOnce(
            new AIServiceError(reason, "internal detail"),
        );

        const reply = await getAssistantReply("Why?", `error-${reason}`);

        expect(reply).toContain(expected);
        expect(reply).not.toContain("internal detail");
        expect(log).toHaveBeenCalledOnce();
    });
});
