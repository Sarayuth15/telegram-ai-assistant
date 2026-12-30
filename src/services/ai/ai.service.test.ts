import { afterEach, describe, expect, it, vi } from "vitest";
import { GeminiProvider } from "./gemini-provider";

afterEach(() => {
    vi.doUnmock("@/lib/env");
    vi.resetModules();
});

describe("aiService", () => {
    it("does not fabricate answers when no API key is set", async () => {
        vi.doMock("@/lib/env", () => ({ env: {} }));
        const { aiService } = await import("./ai.service");

        expect(await aiService.ask("Explain gravity")).toContain(
            "not configured",
        );
    });

    it("uses Gemini when an API key is set", async () => {
        vi.doMock("@/lib/env", () => ({ env: { AI_API_KEY: "key" } }));
        vi.doMock("./gemini-provider", () => ({ GeminiProvider }));
        const { aiService } = await import("./ai.service");

        expect(aiService).toBeInstanceOf(GeminiProvider);
    });
});
