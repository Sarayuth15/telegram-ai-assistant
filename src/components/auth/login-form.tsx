"use client";

import { useState, type FormEvent } from "react";
import { requestLogin } from "@/lib/auth-client";

const INPUT_CLASS =
    "h-12 w-full rounded-2xl border border-line bg-surface px-4 text-base outline-none transition focus:border-sky focus:ring-1 focus:ring-sky";

export function LoginForm() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string>();
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (loading) return;

        setLoading(true);
        setError(undefined);

        const problem = await requestLogin(username, password);

        if (problem) {
            setError(problem);
            setLoading(false);
            return;
        }

        // proxy.ts now sends this page to the chat.
        window.location.reload();
    }

    return (
        // method="post" keeps the password out of the address bar if the form
        // is sent before the page's JavaScript has loaded.
        <form method="post" onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
                <label htmlFor="username" className="mb-1.5 block font-medium">
                    Username
                </label>
                <input
                    id="username"
                    name="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={100}
                    required
                    className={INPUT_CLASS}
                />
            </div>

            <div>
                <label htmlFor="password" className="mb-1.5 block font-medium">
                    Password
                </label>
                <div className="relative">
                    <input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                        autoCapitalize="none"
                        spellCheck={false}
                        maxLength={200}
                        required
                        className={`${INPUT_CLASS} pr-20`}
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword((shown) => !shown)}
                        aria-label={
                            showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute inset-y-1.5 right-1.5 rounded-xl px-3 text-sm text-muted transition-colors hover:text-ink"
                    >
                        {showPassword ? "Hide" : "Show"}
                    </button>
                </div>
            </div>

            {error && (
                <p role="alert" className="text-danger">
                    {error}
                </p>
            )}

            <button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-2xl bg-sun font-semibold text-sun-ink transition hover:brightness-105 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
            >
                {loading ? "Logging in…" : "Log in"}
            </button>
        </form>
    );
}
