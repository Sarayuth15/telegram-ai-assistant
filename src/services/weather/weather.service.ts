import { z } from "zod";
import type { ForecastDay } from "./weather-query";

export class WeatherServiceError extends Error {
    constructor(message: string, options?: ErrorOptions) {
        super(message, options);
        this.name = "WeatherServiceError";
    }
}

const geocodingSchema = z.object({
    results: z
        .array(
            z.object({
                name: z.string(),
                country: z.string().optional(),
                latitude: z.number(),
                longitude: z.number(),
            }),
        )
        .optional(),
});

const forecastSchema = z.object({
    current: z
        .object({
            temperature_2m: z.number(),
            relative_humidity_2m: z.number(),
            apparent_temperature: z.number(),
            wind_speed_10m: z.number(),
            weather_code: z.number(),
        })
        .optional(),
});

const dailySchema = z.object({
    daily: z.object({
        time: z.array(z.string()),
        weather_code: z.array(z.number().nullable()),
        temperature_2m_max: z.array(z.number().nullable()),
        temperature_2m_min: z.array(z.number().nullable()),
        precipitation_probability_max: z.array(z.number().nullable()),
    }),
});

const DAY_OFFSETS: Record<ForecastDay, number> = {
    tomorrow: 1,
    "day after tomorrow": 2,
};

// WMO weather interpretation codes used by Open-Meteo.
const weatherDescriptions: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Light freezing drizzle",
    57: "Dense freezing drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Slight snow fall",
    73: "Moderate snow fall",
    75: "Heavy snow fall",
    77: "Snow grains",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Slight snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
};

const MAX_ATTEMPTS = 2;

function isTransient(status: number): boolean {
    return status === 429 || status >= 500;
}

async function fetchJson(
    url: URL,
    failureMessage: string,
): Promise<unknown> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            const response = await fetch(url, {
                signal: AbortSignal.timeout(8000),
                cache: "no-store",
            });

            if (response.ok) {
                return await response.json();
            }

            lastError = new Error(`HTTP ${response.status}`);

            // Client errors will not succeed on retry.
            if (!isTransient(response.status)) break;
        } catch (error) {
            // Network failure, timeout, or invalid JSON.
            lastError = error;
        }
    }

    throw new WeatherServiceError(failureMessage, { cause: lastError });
}

interface Location {
    name: string;
    country?: string;
    latitude: number;
    longitude: number;
}

/** Returns undefined when no city matches. */
async function findLocation(name: string): Promise<Location | undefined> {
    if (!name || name.length > 100) {
        throw new WeatherServiceError("Please provide a valid city name.");
    }

    const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
    geoUrl.searchParams.set("name", name);
    geoUrl.searchParams.set("count", "1");
    geoUrl.searchParams.set("language", "en");
    geoUrl.searchParams.set("format", "json");

    const geo = geocodingSchema.safeParse(
        await fetchJson(geoUrl, "Weather location lookup failed."),
    );

    if (!geo.success) {
        throw new WeatherServiceError(
            "Weather location lookup returned unexpected data.",
        );
    }

    return geo.data.results?.[0];
}

function cityNotFound(name: string): string {
    return `I couldn't find the city "${name}". Please try another city.`;
}

function createForecastUrl(location: Location): URL {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(location.latitude));
    url.searchParams.set("longitude", String(location.longitude));
    return url;
}

function formatPlace(location: Location): string {
    return location.country
        ? `${location.name}, ${location.country}`
        : location.name;
}

export async function getForecast(
    city: string,
    day: ForecastDay,
): Promise<string> {
    const name = city.trim();
    const location = await findLocation(name);

    if (!location) return cityNotFound(name);

    const index = DAY_OFFSETS[day];
    const url = createForecastUrl(location);
    url.searchParams.set(
        "daily",
        [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min",
            "precipitation_probability_max",
        ].join(","),
    );
    // Day 0 is "today" in the city's own time zone.
    url.searchParams.set("timezone", "auto");
    url.searchParams.set("forecast_days", String(index + 1));

    const forecast = dailySchema.safeParse(
        await fetchJson(url, "Could not retrieve the forecast."),
    );

    if (!forecast.success) {
        throw new WeatherServiceError("Forecast data is unavailable.");
    }

    const { daily } = forecast.data;
    const date = daily.time[index];
    const code = daily.weather_code[index];
    const max = daily.temperature_2m_max[index];
    const min = daily.temperature_2m_min[index];
    const rainChance = daily.precipitation_probability_max[index];

    if (date === undefined || code == null || max == null || min == null) {
        throw new WeatherServiceError("Forecast data is unavailable.");
    }

    return [
        `📅 Forecast for ${formatPlace(location)}`,
        `Day: ${day} (${date})`,
        `Condition: ${weatherDescriptions[code] ?? "Unknown conditions"}`,
        `Temperature: ${min}°C to ${max}°C`,
        ...(rainChance == null ? [] : [`Chance of rain: ${rainChance}%`]),
    ].join("\n");
}

export async function getWeather(city: string): Promise<string> {
    const name = city.trim();
    const location = await findLocation(name);

    if (!location) return cityNotFound(name);

    const forecastUrl = createForecastUrl(location);
    forecastUrl.searchParams.set(
        "current",
        [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "wind_speed_10m",
            "weather_code",
        ].join(","),
    );

    const forecast = forecastSchema.safeParse(
        await fetchJson(forecastUrl, "Could not retrieve current weather."),
    );

    if (!forecast.success || !forecast.data.current) {
        throw new WeatherServiceError("Current weather data is unavailable.");
    }

    const current = forecast.data.current;
    const description =
        weatherDescriptions[current.weather_code] ?? "Unknown conditions";

    return [
        `🌤️ Weather in ${formatPlace(location)}`,
        `Condition: ${description}`,
        `Temperature: ${current.temperature_2m}°C`,
        `Feels like: ${current.apparent_temperature}°C`,
        `Humidity: ${current.relative_humidity_2m}%`,
        `Wind: ${current.wind_speed_10m} km/h`,
    ].join("\n");
}
