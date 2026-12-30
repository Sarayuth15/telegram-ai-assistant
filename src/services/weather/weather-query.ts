export type ForecastDay = "tomorrow" | "day after tomorrow";

export interface WeatherQuery {
    city: string;
    day: "today" | ForecastDay;
}

const DAY_AFTER_TOMORROW = /\bday after tomorrow\b/i;
const TOMORROW = /\btomorrow\b/i;

// Removed before looking for the city, so "weather for tomorrow in Paris"
// and "weather in Paris tomorrow" both give "Paris".
const TIME_WORDS =
    /\b(?:for\s+)?(?:(?:the\s+)?day after tomorrow|tomorrow|today|tonight|right now|now|currently)\b(?:['’]s\b)?/gi;

function clean(value: string | undefined): string | undefined {
    const city = value?.replace(/[?.!,\s]+$/, "").trim();
    return city || undefined;
}

function parseDay(input: string): WeatherQuery["day"] {
    if (DAY_AFTER_TOMORROW.test(input)) return "day after tomorrow";
    if (TOMORROW.test(input)) return "tomorrow";
    return "today";
}

/**
 * Extracts the city and day from common weather questions, or returns
 * undefined when the message is not a weather question.
 */
export function parseWeatherQuery(input: string): WeatherQuery | undefined {
    const text = input.replace(TIME_WORDS, " ").replace(/\s+/g, " ").trim();

    const forward = text.match(
        /\bweather\b.*?\b(?:in|at|for)\s+(.+?)\s*[?.!]*$/i,
    );
    const reverse = text.match(/\b(?:in|at|for)\s+(.+?)\s+weather\b/i);
    const city = clean(forward?.[1] ?? reverse?.[1]);

    return city ? { city, day: parseDay(input) } : undefined;
}
