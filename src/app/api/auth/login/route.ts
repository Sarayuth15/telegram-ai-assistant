import { NextResponse } from "next/server";
import { z } from "zod";
import { createRateLimiter, getClientKey } from "@/lib/rate-limit";
import {
    login,
    SESSION_COOKIE,
    SESSION_MAX_AGE_SECONDS,
} from "@/services/auth/auth.service";

const requestSchema = z.object({
    username: z.string().trim().min(1).max(100),
    password: z.string().min(1).max(200),
});

const WINDOW_SECONDS = 15 * 60;
const isAllowed = createRateLimiter(10, WINDOW_SECONDS * 1000);

export async function POST(request: Request) {
    if (!isAllowed(getClientKey(request))) {
        return NextResponse.json(
            { error: "Too many attempts. Please try again in 15 minutes." },
            { status: 429, headers: { "Retry-After": String(WINDOW_SECONDS) } },
        );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json(
            { error: "Please enter your username and password." },
            { status: 400 },
        );
    }

    const result = login(parsed.data.username, parsed.data.password);

    if (result.status === "unconfigured") {
        console.error(
            "Login is not configured: set AUTH_USERNAME, AUTH_PASSWORD and AUTH_SECRET.",
        );
        return NextResponse.json(
            { error: "Login is not set up on this website yet." },
            { status: 503 },
        );
    }

    if (result.status === "invalid") {
        return NextResponse.json(
            { error: "Wrong username or password." },
            { status: 401 },
        );
    }

    const response = NextResponse.json({ ok: true });

    response.cookies.set(SESSION_COOKIE, result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
}
