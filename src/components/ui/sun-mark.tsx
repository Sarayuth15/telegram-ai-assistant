interface Props {
    className?: string;
    /** Makes the sun rise and set, used while waiting for a reply. */
    busy?: boolean;
}

/** The assistant's small avatar: a sun over a horizon line. */
export function SunMark({ className = "size-8", busy = false }: Props) {
    return (
        <svg viewBox="0 3 32 32" aria-hidden="true" className={className}>
            {/* A nested svg clips its content, hiding the sun below the horizon. */}
            <svg width="32" height="20">
                <circle
                    cx="16"
                    cy="20"
                    r="10"
                    className={`sun-disc fill-sun ${busy ? "animate-bob" : ""}`}
                />
            </svg>
            <path
                d="M3 22.5h26M9 26.5h14"
                className="stroke-ember"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
        </svg>
    );
}
