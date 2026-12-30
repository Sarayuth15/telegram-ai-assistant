import type { WeatherIconKind } from "@/lib/weather-reply";

interface Props {
    kind: WeatherIconKind;
    className?: string;
}

const CLOUD =
    "M15 37a8 8 0 0 1-.6-16 11.5 11.5 0 0 1 22.3-1.8A9 9 0 0 1 36 37Z";

const BELOW_CLOUD: Partial<Record<WeatherIconKind, React.ReactNode>> = {
    rain: <path d="m17 41-2 5M26 41l-2 5M35 41l-2 5" className="stroke-sky" />,
    storm: (
        <path d="m27 32-6 8h6l-3 7" className="stroke-ember" fill="none" />
    ),
    snow: (
        <path d="M16 43h.01M25 46h.01M34 43h.01" className="stroke-sky" strokeWidth="4" />
    ),
    fog: <path d="M12 42h26M17 47h16" className="stroke-muted" />,
};

export function WeatherIcon({ kind, className = "size-16" }: Props) {
    return (
        <svg
            viewBox="0 0 50 50"
            aria-hidden="true"
            className={className}
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {kind === "clear" && (
                <>
                    <circle cx="25" cy="25" r="10" className="fill-sun" />
                    <path
                        d="M25 5v4M25 41v4M5 25h4M41 25h4M10.9 10.9l2.8 2.8M36.3 36.3l2.8 2.8M10.9 39.1l2.8-2.8M36.3 13.7l2.8-2.8"
                        className="stroke-sun"
                    />
                </>
            )}
            {kind === "partly" && (
                <circle cx="34" cy="16" r="9" className="fill-sun" />
            )}
            {kind !== "clear" && (
                <path d={CLOUD} className="fill-canvas stroke-muted" />
            )}
            {BELOW_CLOUD[kind]}
        </svg>
    );
}
