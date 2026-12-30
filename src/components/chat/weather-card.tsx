import { WeatherIcon } from "@/components/ui/weather-icon";
import type { WeatherReply } from "@/lib/weather-reply";

interface Props {
    weather: WeatherReply;
}

export function WeatherCard({ weather }: Props) {
    return (
        <section
            aria-label={`Weather in ${weather.place}`}
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-line bg-surface"
        >
            <div className="flex items-start justify-between gap-4 px-5 pt-5">
                <div className="min-w-0">
                    <p className="font-semibold">{weather.place}</p>
                    <p className="text-sm text-muted">{weather.when}</p>
                </div>
                <WeatherIcon kind={weather.icon} className="size-16 shrink-0" />
            </div>

            <div className="flex items-baseline gap-3 px-5 pb-5">
                <p className="text-6xl font-light tabular-nums">
                    {weather.temperature}
                </p>
                <p className="text-muted">{weather.condition}</p>
            </div>

            <dl className="flex divide-x divide-line border-t border-line">
                {weather.details.map(({ label, value }) => (
                    <div key={label} className="flex-1 py-3 pr-2 pl-5">
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="font-medium tabular-nums">{value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
