"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";

interface Props {
    loading: boolean;
    onSend: (message: string) => void;
}

export function ChatInput({ loading, onSend }: Props) {
    const [message, setMessage] = useState("");
    const formRef = useRef<HTMLFormElement>(null);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const value = message.trim();

        if (!value || loading) return;

        setMessage("");
        onSend(value);
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        // Enter sends; Shift+Enter adds a line. Ignore Enter while an input
        // method is still composing a character.
        if (
            event.key !== "Enter" ||
            event.shiftKey ||
            event.nativeEvent.isComposing
        ) {
            return;
        }

        event.preventDefault();
        formRef.current?.requestSubmit();
    }

    return (
        <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="flex items-end gap-2 rounded-3xl border border-line bg-surface p-2 shadow-lg shadow-black/5 transition focus-within:border-sky focus-within:ring-1 focus-within:ring-sky"
        >
            <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything"
                maxLength={4000}
                rows={1}
                aria-label="Your message"
                className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-base leading-6 outline-none placeholder:text-muted"
            />

            <button
                type="submit"
                disabled={loading || !message.trim()}
                aria-label="Send message"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-sun text-sun-ink transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
            >
                <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
                </svg>
            </button>
        </form>
    );
}
