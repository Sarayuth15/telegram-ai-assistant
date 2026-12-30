import { afterEach, describe, expect, it, vi } from "vitest";
import {
    getForecast,
    getWeather,
    WeatherServiceError,
} from "./weather.service";

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status });
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("getWeather", () => {
    it("formats current weather for a found city", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(
                jsonResponse({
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
            .mockResolvedValueOnce(
                jsonResponse({
                    current: {
                        temperature_2m: 31,
                        relative_humidity_2m: 70,
                        apparent_temperature: 36,
                        wind_speed_10m: 8,
                        weather_code: 2,
                    },
                }),
            );
        vi.stubGlobal("fetch", fetchMock);

        const result = await getWeather("Phnom Penh");

        expect(result).toContain("Weather in Phnom Penh, Cambodia");
        expect(result).toContain("Partly cloudy");
        expect(result).toContain("31°C");
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("reports an unknown city without throwing", async () => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({})));

        expect(await getWeather("Nowhereville")).toContain("couldn't find");
    });

    it("wraps network failures in WeatherServiceError", async () => {
        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("boom")));

        await expect(getWeather("Paris")).rejects.toBeInstanceOf(
            WeatherServiceError,
        );
    });

    it("rejects upstream HTTP errors and malformed payloads", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(jsonResponse({}, 500)),
        );
        await expect(getWeather("Paris")).rejects.toBeInstanceOf(
            WeatherServiceError,
        );

        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(jsonResponse({ results: "bad" })),
        );
        await expect(getWeather("Paris")).rejects.toBeInstanceOf(
            WeatherServiceError,
        );
    });

    it("retries once after a transient upstream failure", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(jsonResponse({}, 503))
            .mockResolvedValueOnce(jsonResponse({}));
        vi.stubGlobal("fetch", fetchMock);

        expect(await getWeather("Paris")).toContain("couldn't find");
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("does not retry client errors", async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, 400));
        vi.stubGlobal("fetch", fetchMock);

        await expect(getWeather("Paris")).rejects.toBeInstanceOf(
            WeatherServiceError,
        );
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("rejects empty or oversized city names", async () => {
        await expect(getWeather("  ")).rejects.toBeInstanceOf(
            WeatherServiceError,
        );
        await expect(getWeather("x".repeat(101))).rejects.toBeInstanceOf(
            WeatherServiceError,
        );
    });
});

describe("getForecast", () => {
    const location = jsonBody({
        results: [
            {
                name: "Phnom Penh",
                country: "Cambodia",
                latitude: 11.5,
                longitude: 104.9,
            },
        ],
    });

    const daily = {
        time: ["2026-12-30", "2026-12-31", "2027-01-01"],
        weather_code: [0, 61, 3],
        temperature_2m_max: [30, 31, 32],
        temperature_2m_min: [20, 21, 22],
        precipitation_probability_max: [0, 80, null],
    };

    function jsonBody(body: unknown): string {
        return JSON.stringify(body);
    }

    function stubForecast(body: unknown) {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(new Response(location))
            .mockResolvedValueOnce(jsonResponse(body));
        vi.stubGlobal("fetch", fetchMock);
        return fetchMock;
    }

    it("reports tomorrow's values, not today's", async () => {
        const fetchMock = stubForecast({ daily });

        const result = await getForecast("Phnom Penh", "tomorrow");

        expect(result).toContain("Forecast for Phnom Penh, Cambodia");
        expect(result).toContain("tomorrow (2026-12-31)");
        expect(result).toContain("Slight rain");
        expect(result).toContain("21°C to 31°C");
        expect(result).toContain("Chance of rain: 80%");

        const url = new URL(String(fetchMock.mock.calls[1]?.[0]));
        expect(url.searchParams.get("timezone")).toBe("auto");
        expect(url.searchParams.get("forecast_days")).toBe("2");
    });

    it("supports the day after tomorrow and a missing rain chance", async () => {
        stubForecast({ daily });

        const result = await getForecast("Phnom Penh", "day after tomorrow");

        expect(result).toContain("(2027-01-01)");
        expect(result).toContain("22°C to 32°C");
        expect(result).not.toContain("Chance of rain");
    });

    it("rejects a response without the requested day", async () => {
        stubForecast({
            daily: {
                time: ["2026-12-30"],
                weather_code: [0],
                temperature_2m_max: [30],
                temperature_2m_min: [20],
                precipitation_probability_max: [0],
            },
        });

        await expect(
            getForecast("Phnom Penh", "tomorrow"),
        ).rejects.toBeInstanceOf(WeatherServiceError);
    });

    it("reports an unknown city without throwing", async () => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({})));

        expect(await getForecast("Nowhereville", "tomorrow")).toContain(
            "couldn't find",
        );
    });
});
