export type ChatRole = "user" | "assistant";

export interface ChatMessage {
    id: string;
    role: ChatRole;
    content: string;
    /** True when the request failed and `content` explains why. */
    failed?: boolean;
}

export interface ChatRequest {
    message: string;
}
