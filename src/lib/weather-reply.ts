export type WeatherIconKind =
    | "clear"
    | "partly"
    | "cloud"
    | "fog"
    | "rain"
    | "storm"
    | "snow";

export interface WeatherReply {
    place: string;
    /** "Now", or the forecast day such as "Tomorrow, Thu 31 Dec". */
    when: string;
    condition: string;
    icon: WeatherIconKind;
    /** Current temperature, or the forecast high. */
    temperature: string;
    details: { label: string; value: string }[];
}

export function getWeatherIcon(condition: string): WeatherIconKind {
    if (/thunder/i.test(condition)) return "storm";
    if (/snow/i.test(condition)) return "snow";
    if (/rain|drizzle/i.test(condition)) return "rain";
    if (/fog/i.test(condition)) return "fog";
    if (/partly/i.test(condition)) return "partly";
    if (/clear/i.test(condition)) return "clear";
    return "cloud";
}

function roundDegrees(value: string): string {
    return `${Math.round(Number.parseFloat(value))}°`;
}

function formatDay(value: string): string {
    const match = value.match(/^(.+) \((\d{4}-\d{2}-\d{2})\)$/);
    if (!match?.[1] || !match[2]) return value;

    const date = new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "UTC",
    })
        .format(new Date(`${match[2]}T00:00:00Z`))
        .replace(",", "");

    return `${match[1].charAt(0).toUpperCase()}${match[1].slice(1)}, ${date}`;
}

/**
 * Reads the text produced by weather.service.ts so the web chat can show it
 * as a card. Returns undefined for any other text, which is shown as is.
 */
export function parseWeatherReply(text: string): WeatherReply | undefined {
    const [title = "", ...rows] = text.split("\n");
    const heading = title.match(/^(?:🌤️ Weather in|📅 Forecast for) (.+)$/u);
    const fields = new Map<string, string>();

    for (const row of rows) {
        const separator = row.indexOf(": ");
        if (separator > 0) {
            fields.set(row.slice(0, separator), row.slice(separator + 2));
        }
    }

    const place = heading?.[1];
    const condition = fields.get("Condition");
    const temperature = fields.get("Temperature");

    if (!place || !condition || !temperature) return undefined;

    const base = { place, condition, icon: getWeatherIcon(condition) };
    const range = temperature.match(/^(-?[\d.]+)°C to (-?[\d.]+)°C$/);
    const details = (entries: [string, string | undefined][]) =>
        entries.flatMap(([label, value]) => (value ? [{ label, value }] : []));

    if (range?.[1] && range[2]) {
        return {
            ...base,
            when: formatDay(fields.get("Day") ?? "Forecast"),
            temperature: roundDegrees(range[2]),
            details: details([
                ["Low", roundDegrees(range[1])],
                ["High", roundDegrees(range[2])],
                ["Rain", fields.get("Chance of rain")],
            ]),
        };
    }

    if (!/^-?[\d.]+°C$/.test(temperature)) return undefined;

    const feelsLike = fields.get("Feels like");

    return {
        ...base,
        when: "Now",
        temperature: roundDegrees(temperature),
        details: details([
            ["Feels like", feelsLike && roundDegrees(feelsLike)],
            ["Humidity", fields.get("Humidity")],
            ["Wind", fields.get("Wind")],
        ]),
    };
}
