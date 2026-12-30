const TIMEOUT_MS = 15_000;

function readError(data: unknown): string | undefined {
    if (typeof data !== "object" || data === null) return undefined;
    const error: unknown = Reflect.get(data, "error");
    return typeof error === "string" && error ? error : undefined;
}

/** Returns an error message to show, or undefined when logged in. */
export async function requestLogin(
    username: string,
    password: string,
): Promise<string | undefined> {
    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });

        if (response.ok) return undefined;

        return (
            readError(await response.json().catch(() => null)) ??
            "Couldn't log in. Please try again."
        );
    } catch {
        return "Couldn't reach the website. Check your connection and try again.";
    }
}

export async function requestLogout(): Promise<void> {
    await fetch("/api/auth/logout", {
        method: "POST",
        signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch(() => undefined);
}
