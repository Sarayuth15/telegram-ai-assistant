import { afterEach, describe, expect, it, vi } from "vitest";
import { getForecast, getWeather } from "@/services/weather/weather.service";
import { getWeatherIcon, parseWeatherReply } from "./weather-reply";

function stubWeather(body: unknown) {
    vi.stubGlobal(
        "fetch",
        vi
            .fn()
            .mockResolvedValueOnce(
                Response.json({
                    results: [
                        {
                            name: "Phnom Penh",
                            country: "Cambodia",
                            latitude: 11.5,
                            longitude: 104.9,
                        },
                    ],
                }),
            )
            .mockResolvedValueOnce(Response.json(body)),
    );
}

afterEach(() => {
    vi.unstubAllGlobals();
});

// These use the real service output, so a change to its text fails here
// instead of silently turning weather cards back into plain text.
describe("parseWeatherReply", () => {
    it("reads current weather", async () => {
        stubWeather({
            current: {
                temperature_2m: 30.6,
                relative_humidity_2m: 52,
                apparent_temperature: 32.4,
                wind_speed_10m: 8.8,
                weather_code: 2,
            },
        });

        expect(parseWeatherReply(await getWeather("Phnom Penh"))).toEqual({
            place: "Phnom Penh, Cambodia",
            when: "Now",
            condition: "Partly cloudy",
            icon: "partly",
            temperature: "31°",
            details: [
                { label: "Feels like", value: "32°" },
                { label: "Humidity", value: "52%" },
                { label: "Wind", value: "8.8 km/h" },
            ],
        });
    });

    it("reads a forecast, with or without a rain chance", async () => {
        const daily = {
            time: ["2026-12-30", "2026-12-31"],
            weather_code: [0, 61],
            temperature_2m_max: [30, 31.7],
            temperature_2m_min: [20, -2.6],
            precipitation_probability_max: [0, 80],
        };
        stubWeather({ daily });

        const forecast = parseWeatherReply(
            await getForecast("Phnom Penh", "tomorrow"),
        );

        expect(forecast).toMatchObject({
            when: "Tomorrow, Thu 31 Dec",
            icon: "rain",
            temperature: "32°",
            details: [
                { label: "Low", value: "-3°" },
                { label: "High", value: "32°" },
                { label: "Rain", value: "80%" },
            ],
        });

        stubWeather({
            daily: { ...daily, precipitation_probability_max: [0, null] },
        });

        expect(
            parseWeatherReply(await getForecast("Phnom Penh", "tomorrow"))
                ?.details,
        ).toHaveLength(2);
    });

    it.each([
        "Gravity pulls things together.",
        "",
        "🌤️ Weather in Paris",
        'I couldn\'t find the city "Nowhere". Please try another city.',
        "🌤️ Weather in Paris\nCondition: Fog\nTemperature: warm",
    ])("leaves other text alone: %j", (text) => {
        expect(parseWeatherReply(text)).toBeUndefined();
    });
});

describe("getWeatherIcon", () => {
    it.each([
        ["Clear sky", "clear"],
        ["Mainly clear", "clear"],
        ["Overcast", "cloud"],
        ["Depositing rime fog", "fog"],
        ["Light drizzle", "rain"],
        ["Thunderstorm with slight hail", "storm"],
        ["Heavy snow showers", "snow"],
        ["Unknown conditions", "cloud"],
    ])("maps %s to %s", (condition, icon) => {
        expect(getWeatherIcon(condition)).toBe(icon);
    });
});
