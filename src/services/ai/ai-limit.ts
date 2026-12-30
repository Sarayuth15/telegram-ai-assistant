import { createRateLimiter } from "@/lib/rate-limit";

export const AI_LIMIT_PER_MINUTE = 5;
export const AI_LIMIT_PER_DAY = 30;

export type AILimitResult = "allowed" | "minute" | "day";

/**
 * Limits AI questions per user so that one chat cannot use up the shared
 * free quota. In-memory, so best-effort on serverless (see rate-limit.ts).
 */
export function createAILimiter() {
    const minute = createRateLimiter(AI_LIMIT_PER_MINUTE, 60_000);
    const day = createRateLimiter(AI_LIMIT_PER_DAY, 24 * 60 * 60_000);

    return function check(userKey: string, now = Date.now()): AILimitResult {
        // Minute first: a burst that is rejected must not use the daily limit.
        if (!minute(userKey, now)) return "minute";
        if (!day(userKey, now)) return "day";
        return "allowed";
    };
}
