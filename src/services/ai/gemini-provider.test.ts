import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GeminiProvider } from "./gemini-provider";

const KEY = "test-secret-key";

function answer(text: string, finishReason = "STOP"): Response {
    return Response.json({
        candidates: [{ content: { parts: [{ text }] }, finishReason }],
    });
}

function stubFetch(...responses: Response[]) {
    const fetchMock = vi.fn();
    for (const response of responses) fetchMock.mockResolvedValueOnce(response);
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

async function ask(): Promise<string> {
    const result = new GeminiProvider(KEY).ask("Why is the sky blue?");
    // Avoid an unhandled rejection while timers run; callers still see it.
    result.catch(() => undefined);
    await vi.runAllTimersAsync();
    return result;
}

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("GeminiProvider", () => {
    it("sends the question and returns the answer", async () => {
        const fetchMock = stubFetch(answer(" Because of scattering. "));

        expect(await ask()).toBe("Because of scattering.");

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).not.toContain(KEY);
        expect(new Headers(init.headers).get("x-goog-api-key")).toBe(KEY);
        expect(JSON.parse(String(init.body))).toMatchObject({
            contents: [
                { role: "user", parts: [{ text: "Why is the sky blue?" }] },
            ],
        });
    });

    it("joins text parts and leaves out thoughts", async () => {
        stubFetch(
            Response.json({
                candidates: [
                    {
                        content: {
                            parts: [
                                { text: "thinking", thought: true },
                                { text: "Hello " },
                                { text: "world" },
                            ],
                        },
                        finishReason: "STOP",
                    },
                ],
            }),
        );

        expect(await ask()).toBe("Hello world");
    });

    it("marks an answer that was cut off", async () => {
        stubFetch(answer("A long story", "MAX_TOKENS"));

        expect(await ask()).toBe("A long story…");
    });

    it("reports quota errors without retrying", async () => {
        const fetchMock = stubFetch(new Response("{}", { status: 429 }));

        await expect(ask()).rejects.toMatchObject({ reason: "quota" });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("does not retry an invalid API key", async () => {
        const fetchMock = stubFetch(new Response("{}", { status: 400 }));

        await expect(ask()).rejects.toMatchObject({ reason: "unavailable" });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("retries once after a server error", async () => {
        const fetchMock = stubFetch(
            new Response("{}", { status: 503 }),
            answer("Recovered"),
        );

        expect(await ask()).toBe("Recovered");
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("gives up after a second server error", async () => {
        const fetchMock = stubFetch(
            new Response("{}", { status: 503 }),
            new Response("{}", { status: 503 }),
        );

        await expect(ask()).rejects.toMatchObject({ reason: "unavailable" });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it.each([
        ["prompt", { promptFeedback: { blockReason: "SAFETY" } }],
        ["answer", { candidates: [{ finishReason: "SAFETY" }] }],
    ])("reports a blocked %s", async (_name, body) => {
        stubFetch(Response.json(body));

        await expect(ask()).rejects.toMatchObject({ reason: "blocked" });
    });

    it.each([
        ["empty", Response.json({})],
        ["malformed", Response.json({ candidates: "bad" })],
        ["non-JSON", new Response("<html>")],
    ])("rejects an %s response", async (_name, response) => {
        stubFetch(response);

        await expect(ask()).rejects.toMatchObject({ reason: "unavailable" });
    });

    it("hides network error details", async () => {
        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(KEY)));

        await expect(ask()).rejects.toMatchObject({
            reason: "unavailable",
            message: expect.not.stringContaining(KEY),
        });
    });
});
