import { SunMark } from "@/components/ui/sun-mark";
import { parseWeatherReply } from "@/lib/weather-reply";
import type { ChatMessage } from "@/types/chat";
import { CopyButton } from "./copy-button";
import { WeatherCard } from "./weather-card";

interface Props {
    message: ChatMessage;
    /** Given only when this message is a failure that can be retried. */
    onRetry?: () => void;
}

export function MessageBubble({ message, onRetry }: Props) {
    if (message.role === "user") {
        return (
            <div className="flex animate-enter justify-end">
                <p className="max-w-[85%] rounded-3xl rounded-br-lg bg-sun px-4 py-2.5 leading-7 wrap-anywhere whitespace-pre-wrap text-sun-ink">
                    {message.content}
                </p>
            </div>
        );
    }

    const weather = message.failed
        ? undefined
        : parseWeatherReply(message.content);

    return (
        <div className="flex animate-enter gap-3">
            <SunMark className="-mt-0.5 size-8 shrink-0" />
            <div className="min-w-0 flex-1">
                {weather ? (
                    <WeatherCard weather={weather} />
                ) : (
                    <>
                        <p
                            className={`leading-7 wrap-anywhere whitespace-pre-wrap ${message.failed ? "text-danger" : ""}`}
                        >
                            {message.content}
                        </p>
                        <div className="mt-1">
                            {!message.failed && (
                                <CopyButton text={message.content} />
                            )}
                            {onRetry && (
                                <button
                                    type="button"
                                    onClick={onRetry}
                                    className="mt-1 rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-medium transition-colors hover:border-sky"
                                >
                                    Try again
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
