import { WeatherIcon } from "@/components/ui/weather-icon";

interface Props {
    onPick: (message: string) => void;
}

const WEATHER_SUGGESTIONS = [
    "Weather in Phnom Penh tomorrow",
    "Weather in Siem Reap",
];

const QUESTION_SUGGESTIONS = [
    "Explain gravity in simple words",
    "Translate “thank you very much” into Khmer",
];

function Sunrise() {
    return (
        <svg
            viewBox="0 0 240 128"
            aria-hidden="true"
            className="mx-auto w-40 sm:w-64"
            strokeLinecap="round"
        >
            <defs>
                <linearGradient id="sunrise-disc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="var(--sun)" />
                    <stop offset="0.55" stopColor="var(--ember)" />
                </linearGradient>
                <clipPath id="sunrise-sky">
                    <rect width="240" height="92" />
                </clipPath>
            </defs>
            <g clipPath="url(#sunrise-sky)" fill="none" stroke="var(--sun)">
                <circle cx="120" cy="92" r="70" opacity="0.4" />
                <circle cx="120" cy="92" r="88" opacity="0.2" />
                <circle
                    cx="120"
                    cy="92"
                    r="52"
                    fill="url(#sunrise-disc)"
                    stroke="none"
                    className="sun-disc animate-sunrise"
                />
            </g>
            <g stroke="var(--ember)" strokeWidth="4">
                <path d="M20 96h200" />
                <path d="M66 107h108" opacity="0.6" />
                <path d="M88 118h64" opacity="0.35" />
            </g>
        </svg>
    );
}

export function Welcome({ onPick }: Props) {
    return (
        <div className="my-auto py-6 text-center">
            <Sunrise />
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-balance sm:mt-6 sm:text-4xl">
                What would you like to know?
            </h2>
            <p className="mx-auto mt-2 max-w-md text-muted text-pretty">
                Ask in English or Khmer, or check the weather in any city.
            </p>

            <ul className="mt-6 grid gap-2.5 text-left sm:mt-8 sm:grid-cols-2">
                {[...WEATHER_SUGGESTIONS, ...QUESTION_SUGGESTIONS].map(
                    (suggestion) => (
                        <li key={suggestion}>
                            <button
                                type="button"
                                onClick={() => onPick(suggestion)}
                                className="flex h-full w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left leading-6 transition hover:-translate-y-0.5 hover:border-sun"
                            >
                                {WEATHER_SUGGESTIONS.includes(suggestion) ? (
                                    <WeatherIcon
                                        kind="partly"
                                        className="size-7 shrink-0"
                                    />
                                ) : (
                                    <svg
                                        viewBox="0 0 24 24"
                                        aria-hidden="true"
                                        className="size-7 shrink-0 p-0.5 text-ember"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M4 5h16v11H11l-4 4v-4H4ZM8 9h8M8 12h5" />
                                    </svg>
                                )}
                                {suggestion}
                            </button>
                        </li>
                    ),
                )}
            </ul>
        </div>
    );
}
