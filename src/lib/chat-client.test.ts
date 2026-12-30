import { afterEach, describe, expect, it, vi } from "vitest";
import { requestChatReply } from "./chat-client";

function ask(fetchMock: typeof fetch) {
    vi.stubGlobal("fetch", fetchMock);
    return requestChatReply("Hi", new AbortController().signal);
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("requestChatReply", () => {
    it("returns the reply", async () => {
        const fetchMock = vi.fn(async () => Response.json({ reply: "Hello" }));

        expect(await ask(fetchMock)).toEqual({
            content: "Hello",
            failed: false,
        });
        expect(fetchMock).toHaveBeenCalledWith(
            "/api/chat",
            expect.objectContaining({ body: '{"message":"Hi"}' }),
        );
    });

    it("shows the server's error message", async () => {
        const reply = await ask(async () =>
            Response.json({ error: "Too many requests." }, { status: 429 }),
        );

        expect(reply).toEqual({ content: "Too many requests.", failed: true });
    });

    it.each([
        ["a non-JSON error page", new Response("<html>", { status: 500 })],
        ["a reply of the wrong type", Response.json({ reply: 42 })],
    ])("fails safely on %s", async (_name, response) => {
        const reply = await ask(async () => response);

        expect(reply.failed).toBe(true);
        expect(reply.content).toContain("couldn't answer");
    });

    it("explains a network failure", async () => {
        const reply = await ask(async () => {
            throw new TypeError("Failed to fetch");
        });

        expect(reply.failed).toBe(true);
        expect(reply.content).toContain("Couldn't reach the assistant");
    });
});
