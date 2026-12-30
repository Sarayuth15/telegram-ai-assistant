import { describe, expect, it, vi } from "vitest";

vi.mock("@/services/assistant.service", () => ({
    getAssistantReply: vi.fn(
        async (text: string, userKey: string) => `${userKey}:${text}`,
    ),
}));

import { getTelegramReply, parseCommand } from "./commands";
import { truncateForTelegram } from "./telegram.service";

describe("parseCommand", () => {
    it("parses plain and bot-addressed commands", () => {
        expect(parseCommand("/start")).toBe("start");
        expect(parseCommand("/Help@MyBot")).toBe("help");
        expect(parseCommand("/start now")).toBe("start");
    });

    it("ignores non-commands", () => {
        expect(parseCommand("hello /start")).toBeUndefined();
    });
});

const context = { chatId: 42 };

describe("getTelegramReply", () => {
    it("answers built-in commands", async () => {
        expect(await getTelegramReply("/start", context)).toContain("Welcome");
        expect(await getTelegramReply("/help@MyBot", context)).toContain(
            "/help",
        );
    });

    it("reports the chat ID for /myid", async () => {
        expect(await getTelegramReply("/myid", context)).toContain("42");
    });

    it("rejects unknown commands without calling the assistant", async () => {
        expect(await getTelegramReply("/nope", context)).toContain(
            "Unknown command",
        );
    });

    it("delegates other text to the assistant, keyed by chat", async () => {
        expect(await getTelegramReply("hi", context)).toBe("telegram:42:hi");
    });
});

describe("truncateForTelegram", () => {
    it("keeps short text and truncates long text to 4096 chars", () => {
        expect(truncateForTelegram("ok")).toBe("ok");
        expect(truncateForTelegram("x".repeat(5000))).toHaveLength(4096);
    });
});
