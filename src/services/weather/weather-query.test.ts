import { describe, expect, it } from "vitest";
import { parseWeatherQuery } from "./weather-query";

describe("parseWeatherQuery", () => {
    it.each([
        ["What is the weather today in Phnom Penh?", "Phnom Penh"],
        ["weather in Tokyo", "Tokyo"],
        ["Weather for London!", "London"],
        ["What's the weather in Paris today?", "Paris"],
        ["what is the weather in Berlin right now", "Berlin"],
        ["in Tokyo weather", "Tokyo"],
    ])("reads %j as current weather", (input, city) => {
        expect(parseWeatherQuery(input)).toEqual({ city, day: "today" });
    });

    it.each([
        ["What is the weather in Phnom Penh tomorrow?", "Phnom Penh"],
        ["weather tomorrow in Phnom Penh", "Phnom Penh"],
        ["weather for tomorrow in Siem Reap", "Siem Reap"],
        ["weather in Siem Reap for tomorrow", "Siem Reap"],
        ["What will tomorrow's weather be in Paris?", "Paris"],
        ["Weather in Paris, TOMORROW!", "Paris"],
        ["in Tokyo tomorrow weather", "Tokyo"],
    ])("reads %j as tomorrow", (input, city) => {
        expect(parseWeatherQuery(input)).toEqual({ city, day: "tomorrow" });
    });

    it.each([
        "weather in Paris the day after tomorrow",
        "weather for the day after tomorrow in Paris",
    ])("does not mistake %j for tomorrow", (input) => {
        expect(parseWeatherQuery(input)).toEqual({
            city: "Paris",
            day: "day after tomorrow",
        });
    });

    it.each([
        "hello",
        "tell me a joke",
        "what's the weather like?",
        "weather for tomorrow",
    ])("returns undefined for %j", (input) => {
        expect(parseWeatherQuery(input)).toBeUndefined();
    });
});
