import { beforeEach, describe, expect, it, vi } from "vitest";

const { env } = vi.hoisted(() => ({
    env: {} as Record<string, string | undefined>,
}));
vi.mock("@/lib/env", () => ({ env }));

import {
    isValidSession,
    login,
    SESSION_MAX_AGE_SECONDS,
} from "./auth.service";

const NOW = 1_800_000_000_000;

function getToken(): string {
    const result = login("alice", "p$$ss word", NOW);
    if (result.status !== "ok") throw new Error("login failed");
    return result.token;
}

beforeEach(() => {
    env.AUTH_USERNAME = "alice";
    env.AUTH_PASSWORD = "p$$ss word";
    env.AUTH_SECRET = "s".repeat(32);
});

describe("login", () => {
    it("accepts only the exact username and password", () => {
        expect(login("alice", "p$$ss word").status).toBe("ok");
        expect(login("alice", "wrong").status).toBe("invalid");
        expect(login("bob", "p$$ss word").status).toBe("invalid");
        expect(login("alice", "P$$SS WORD").status).toBe("invalid");
        expect(login("", "").status).toBe("invalid");
    });

    it.each(["AUTH_USERNAME", "AUTH_PASSWORD", "AUTH_SECRET"])(
        "stays locked when %s is missing",
        (name) => {
            const token = getToken();
            env[name] = undefined;

            expect(login("alice", "p$$ss word").status).toBe("unconfigured");
            expect(login("", "").status).toBe("unconfigured");
            expect(isValidSession(token, NOW)).toBe(false);
        },
    );
});

describe("isValidSession", () => {
    it("accepts a session until it expires", () => {
        const token = getToken();
        const end = NOW + SESSION_MAX_AGE_SECONDS * 1000;

        expect(isValidSession(token, NOW)).toBe(true);
        expect(isValidSession(token, end - 1)).toBe(true);
        expect(isValidSession(token, end)).toBe(false);
    });

    it("rejects a session whose expiry was changed", () => {
        const [expiresAt, signature] = getToken().split(".");

        expect(
            isValidSession(`${Number(expiresAt) + 1}.${signature}`, NOW),
        ).toBe(false);
    });

    it.each([undefined, "", ".", "abc", "9999999999999.", "9999999999999.x"])(
        "rejects %j",
        (token) => {
            expect(isValidSession(token, NOW)).toBe(false);
        },
    );

    it.each(["AUTH_USERNAME", "AUTH_PASSWORD", "AUTH_SECRET"])(
        "ends sessions when %s changes",
        (name) => {
            const token = getToken();
            env[name] = "x".repeat(40);

            expect(isValidSession(token, NOW)).toBe(false);
        },
    );
});
