import { describe, expect, it } from "vitest";
import {
    AI_LIMIT_PER_DAY,
    AI_LIMIT_PER_MINUTE,
    createAILimiter,
} from "./ai-limit";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

describe("createAILimiter", () => {
    it("limits bursts per user and recovers after a minute", () => {
        const check = createAILimiter();

        for (let i = 0; i < AI_LIMIT_PER_MINUTE; i++) {
            expect(check("a", 0)).toBe("allowed");
        }

        expect(check("a", 1)).toBe("minute");
        expect(check("b", 1)).toBe("allowed");
        expect(check("a", MINUTE)).toBe("allowed");
    });

    it("limits the daily total, not counting rejected bursts", () => {
        const check = createAILimiter();

        for (let i = 0; i < AI_LIMIT_PER_MINUTE; i++) check("a", 0);
        for (let i = 0; i < 100; i++) expect(check("a", 1)).toBe("minute");

        for (let i = AI_LIMIT_PER_MINUTE; i < AI_LIMIT_PER_DAY; i++) {
            expect(check("a", i * MINUTE)).toBe("allowed");
        }

        expect(check("a", AI_LIMIT_PER_DAY * MINUTE)).toBe("day");
        expect(check("a", DAY)).toBe("allowed");
    });
});
