interface Props {
    className?: string;
}

/** The large animated sunrise on the welcome and login screens. */
export function Sunrise({ className = "w-40 sm:w-64" }: Props) {
    return (
        <svg
            viewBox="0 0 240 128"
            aria-hidden="true"
            className={`mx-auto ${className}`}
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
