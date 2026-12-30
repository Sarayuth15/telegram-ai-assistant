export interface ChatReply {
    content: string;
    failed: boolean;
}

// Longer than the server's own AI timeout and retry.
const TIMEOUT_MS = 45_000;

function readString(data: unknown, key: string): string | undefined {
    if (typeof data !== "object" || data === null) return undefined;
    const value: unknown = Reflect.get(data, key);
    return typeof value === "string" && value ? value : undefined;
}

/** Sends a message to our own chat API. Never throws; check `failed`. */
export async function requestChatReply(
    message: string,
    signal: AbortSignal,
): Promise<ChatReply> {
    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message }),
            signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
        });
        const data: unknown = await response.json().catch(() => null);
        const reply = readString(data, "reply");

        if (response.ok && reply) return { content: reply, failed: false };

        return {
            content:
                readString(data, "error") ??
                "The assistant couldn't answer. Please try again.",
            failed: true,
        };
    } catch {
        return {
            content:
                "Couldn't reach the assistant. Check your connection and try again.",
            failed: true,
        };
    }
}
