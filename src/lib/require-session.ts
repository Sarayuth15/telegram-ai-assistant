import { NextResponse, type NextRequest } from "next/server";
import { isValidSession, SESSION_COOKIE } from "@/services/auth/auth.service";

/** Returns a 401 response to send when the visitor is not logged in. */
export function rejectWithoutSession(
    request: NextRequest,
): NextResponse | undefined {
    if (isValidSession(request.cookies.get(SESSION_COOKIE)?.value)) {
        return undefined;
    }

    return NextResponse.json(
        { error: "Your session has ended. Refresh the page to log in again." },
        { status: 401 },
    );
}
