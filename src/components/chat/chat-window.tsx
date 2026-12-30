"use client";

import { useEffect, useRef, useState } from "react";
import { ChatInput } from "@/components/ui/chat-input";
import { SunMark } from "@/components/ui/sun-mark";
import { requestLogout } from "@/lib/auth-client";
import { requestChatReply } from "@/lib/chat-client";
import type { ChatMessage } from "@/types/chat";
import { MessageBubble } from "./message-bubble";
import { Welcome } from "./welcome";

// Not crypto.randomUUID(): it is missing when the page is opened over plain
// HTTP, such as from a phone on the same network.
let lastId = 0;

function createMessage(
    role: ChatMessage["role"],
    content: string,
    failed = false,
): ChatMessage {
    lastId += 1;
    return { id: String(lastId), role, content, failed };
}

export function ChatWindow() {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [loading, setLoading] = useState(false);
    const requestRef = useRef<AbortController>(null);
    const latestRef = useRef<HTMLLIElement>(null);

    // Show the newest item from its start, so long answers are read from the top.
    useEffect(() => {
        latestRef.current?.scrollIntoView({ block: "start" });
    }, [messages.length, loading]);

    async function requestReply(question: string) {
        const controller = new AbortController();
        requestRef.current = controller;
        setLoading(true);

        const reply = await requestChatReply(question, controller.signal);

        // "New chat" was pressed while waiting.
        if (controller.signal.aborted) return;

        const message = createMessage("assistant", reply.content, reply.failed);
        setMessages((previous) => [...previous, message]);
        setLoading(false);
    }

    function sendMessage(question: string) {
        if (loading) return;

        const message = createMessage("user", question);
        setMessages((previous) => [...previous, message]);
        void requestReply(question);
    }

    function retry() {
        const question = messages.findLast(({ role }) => role === "user");

        if (loading || !question) return;

        setMessages((previous) => previous.slice(0, -1));
        void requestReply(question.content);
    }

    function startNewChat() {
        requestRef.current?.abort();
        setMessages([]);
        setLoading(false);
    }

    async function logOut() {
        requestRef.current?.abort();
        await requestLogout();
        // proxy.ts now sends this page to the login. A reload also clears the
        // conversation from memory, which client-side navigation would keep.
        window.location.reload();
    }

    return (
        <main className="horizon flex h-dvh flex-col">
            <header className="border-b border-line">
                <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
                    <SunMark className="size-9 shrink-0" />
                    <h1 className="min-w-0 flex-1 truncate font-semibold">
                        Telegram AI Assistant
                    </h1>
                    {messages.length > 0 && (
                        <button
                            type="button"
                            onClick={startNewChat}
                            className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium transition-colors hover:border-sky"
                        >
                            New chat
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={logOut}
                        aria-label="Log out"
                        title="Log out"
                        className="grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                            className="size-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />
                        </svg>
                    </button>
                </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto motion-safe:scroll-smooth">
                <div className="mx-auto flex min-h-full max-w-3xl flex-col px-4">
                    {messages.length === 0 ? (
                        <Welcome onPick={sendMessage} />
                    ) : (
                        <ol
                            role="log"
                            aria-label="Conversation"
                            className="space-y-6 py-6"
                        >
                            {messages.map((message, index) => {
                                const isLatest =
                                    !loading && index === messages.length - 1;

                                return (
                                    <li
                                        key={message.id}
                                        ref={isLatest ? latestRef : undefined}
                                        className="scroll-mt-20"
                                    >
                                        <MessageBubble
                                            message={message}
                                            onRetry={
                                                isLatest && message.failed
                                                    ? retry
                                                    : undefined
                                            }
                                        />
                                    </li>
                                );
                            })}
                            {loading && (
                                <li
                                    ref={latestRef}
                                    className="flex animate-enter items-center gap-3 text-muted"
                                >
                                    <SunMark busy className="size-8 shrink-0" />
                                    Thinking…
                                </li>
                            )}
                        </ol>
                    )}
                </div>
            </div>

            <footer className="mx-auto w-full max-w-3xl px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <ChatInput loading={loading} onSend={sendMessage} />
                <p className="mt-2 text-center text-xs text-muted text-balance">
                    AI answers come from Google Gemini and can be wrong. Please
                    don&apos;t share private information.
                </p>
            </footer>
        </main>
    );
}
