import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
    env: {
        AUTH_USERNAME: "alice",
        AUTH_PASSWORD: "password",
        AUTH_SECRET: "s".repeat(32),
    },
}));
vi.mock("@/services/assistant.service", () => ({
    MAX_MESSAGE_LENGTH: 4000,
    getAssistantReply: vi.fn(async () => "reply"),
}));
vi.mock("@/services/weather/weather.service", () => ({
    getWeather: vi.fn(async () => "sunny"),
}));

import { POST as chat } from "@/app/api/chat/route";
import { POST as logIn } from "@/app/api/auth/login/route";
import { GET as weather } from "@/app/api/weather/route";
import { getAssistantReply } from "@/services/assistant.service";
import { getWeather } from "@/services/weather/weather.service";
import { proxy } from "./proxy";

function request(
    path: string,
    { cookie, body, ip }: { cookie?: string; body?: unknown; ip?: string } = {},
): NextRequest {
    const headers = new Headers();
    if (cookie) headers.set("cookie", cookie);
    if (ip) headers.set("x-forwarded-for", ip);

    return new NextRequest(`http://localhost${path}`, {
        method: body === undefined ? "GET" : "POST",
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}

async function getSessionCookie(): Promise<string> {
    const response = await logIn(
        request("/api/auth/login", {
            body: { username: "alice", password: "password" },
            ip: "session",
        }),
    );
    return response.headers.get("set-cookie")?.split(";")[0] ?? "";
}

describe("login route", () => {
    it("sets a cookie that scripts cannot read", async () => {
        const response = await logIn(
            request("/api/auth/login", {
                body: { username: " alice ", password: "password" },
                ip: "cookie",
            }),
        );

        expect(response.status).toBe(200);
        expect(response.headers.get("set-cookie")).toMatch(/HttpOnly/i);
        expect(response.headers.get("set-cookie")).toMatch(/SameSite=lax/i);
    });

    it("rejects wrong or missing details without a cookie", async () => {
        const wrong = await logIn(
            request("/api/auth/login", {
                body: { username: "alice", password: "nope" },
                ip: "wrong",
            }),
        );
        const missing = await logIn(
            request("/api/auth/login", { body: {}, ip: "wrong" }),
        );

        expect(wrong.status).toBe(401);
        expect(wrong.headers.get("set-cookie")).toBeNull();
        expect(missing.status).toBe(400);
    });

    it("stops repeated guessing, even with the right password", async () => {
        const attempt = (password: string) =>
            logIn(
                request("/api/auth/login", {
                    body: { username: "alice", password },
                    ip: "guesser",
                }),
            );

        for (let i = 0; i < 10; i++) {
            expect((await attempt(`guess ${i}`)).status).toBe(401);
        }

        expect((await attempt("password")).status).toBe(429);
    });
});

describe("page protection", () => {
    it("sends visitors to the login page", () => {
        const response = proxy(request("/"));

        expect(response.headers.get("location")).toBe("http://localhost/login");
        expect(proxy(request("/login")).headers.get("location")).toBeNull();
    });

    it("lets a logged-in user in and skips the login page", async () => {
        const cookie = await getSessionCookie();

        expect(
            proxy(request("/", { cookie })).headers.get("location"),
        ).toBeNull();
        expect(
            proxy(request("/login", { cookie })).headers.get("location"),
        ).toBe("http://localhost/");
    });
});

describe("API protection", () => {
    it("rejects chat and weather requests without a valid session", async () => {
        const cookie = "session=9999999999999.forged";

        for (const options of [{}, { cookie }]) {
            const chatResponse = await chat(
                request("/api/chat", { ...options, body: { message: "Hi" } }),
            );
            const weatherResponse = await weather(
                request("/api/weather?city=Paris", options),
            );

            expect(chatResponse.status).toBe(401);
            expect(weatherResponse.status).toBe(401);
        }

        expect(getAssistantReply).not.toHaveBeenCalled();
        expect(getWeather).not.toHaveBeenCalled();
    });

    it("answers a logged-in user", async () => {
        const cookie = await getSessionCookie();
        const response = await chat(
            request("/api/chat", { cookie, body: { message: "Hi" } }),
        );

        expect(await response.json()).toEqual({ reply: "reply" });
    });
});
