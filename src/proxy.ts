import { NextResponse, type NextRequest } from "next/server";
import { isValidSession, SESSION_COOKIE } from "@/services/auth/auth.service";

/** Sends visitors who are not logged in to the login page. */
export function proxy(request: NextRequest) {
    const loggedIn = isValidSession(request.cookies.get(SESSION_COOKIE)?.value);
    const onLoginPage = request.nextUrl.pathname === "/login";

    if (loggedIn === onLoginPage) {
        return NextResponse.redirect(
            new URL(loggedIn ? "/" : "/login", request.url),
        );
    }

    return NextResponse.next();
}

export const config = {
    // Every page is protected by default. API routes are left out because each
    // one checks access itself: a session, or the Telegram or cron secret.
    matcher: ["/((?!api/|_next/|favicon.ico$).*)"],
};
