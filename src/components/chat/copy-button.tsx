"use client";

import { useState } from "react";

interface Props {
    text: string;
}

const LABELS = { idle: "Copy", copied: "Copied", failed: "Couldn't copy" };

export function CopyButton({ text }: Props) {
    const [state, setState] = useState<keyof typeof LABELS>("idle");

    async function copy() {
        try {
            await navigator.clipboard.writeText(text);
            setState("copied");
        } catch {
            // Blocked by the browser, or the page is not on HTTPS.
            setState("failed");
        }
        setTimeout(() => setState("idle"), 2000);
    }

    return (
        <button
            type="button"
            onClick={copy}
            className="-ml-2 rounded-lg px-2 py-1 text-sm text-muted transition-colors hover:bg-surface hover:text-ink"
        >
            {LABELS[state]}
        </button>
    );
}
