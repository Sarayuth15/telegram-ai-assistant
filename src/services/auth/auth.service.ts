import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/auth";
import { env } from "@/lib/env";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

interface LoginConfig {
    username: string;
    password: string;
    secret: string;
}

export type LoginResult =
    | { status: "ok"; token: string }
    | { status: "invalid" }
    | { status: "unconfigured" };

/** Undefined unless every setting is present: nobody can log in then. */
function getConfig(): LoginConfig | undefined {
    const { AUTH_USERNAME, AUTH_PASSWORD, AUTH_SECRET } = env;

    if (!AUTH_USERNAME || !AUTH_PASSWORD || !AUTH_SECRET) return undefined;

    return {
        username: AUTH_USERNAME,
        password: AUTH_PASSWORD,
        secret: AUTH_SECRET,
    };
}

// The login details are part of the signed data, so changing the username
// or password ends every existing session.
function sign(expiresAt: number, config: LoginConfig): string {
    return createHmac("sha256", config.secret)
        .update(JSON.stringify([expiresAt, config.username, config.password]))
        .digest("base64url");
}

export function login(
    username: string,
    password: string,
    now = Date.now(),
): LoginResult {
    const config = getConfig();

    if (!config) return { status: "unconfigured" };

    // Check both, so the timing does not reveal which one was wrong.
    const usernameMatches = safeEqual(username, config.username);
    const passwordMatches = safeEqual(password, config.password);

    if (!usernameMatches || !passwordMatches) return { status: "invalid" };

    const expiresAt = now + SESSION_MAX_AGE_SECONDS * 1000;

    return { status: "ok", token: `${expiresAt}.${sign(expiresAt, config)}` };
}

export function isValidSession(
    token: string | undefined,
    now = Date.now(),
): boolean {
    const config = getConfig();
    const match = token?.match(/^(\d{1,15})\.([\w-]+)$/);

    if (!config || !match?.[1] || !match[2]) return false;

    const expiresAt = Number(match[1]);

    return expiresAt > now && safeEqual(match[2], sign(expiresAt, config));
}
