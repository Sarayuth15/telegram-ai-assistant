export interface AIProvider {
    ask(question: string): Promise<string>;
}

export type AIErrorReason = "quota" | "blocked" | "unavailable";

/** `message` is for server logs; it must never contain the API key. */
export class AIServiceError extends Error {
    constructor(
        readonly reason: AIErrorReason,
        message: string,
    ) {
        super(message);
        this.name = "AIServiceError";
    }
}
