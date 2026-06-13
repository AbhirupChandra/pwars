import { z } from "zod";

/**
 * Zod schema for POST /api/meal-plan request bodies. Validated server-side
 * before any LLM call (never trust the client). Mirrors the LOCKED contract:
 *   { dayDescription: string (1-500 chars), budget: number (> 0), preferences?: string }
 *
 * The 500-char cap on dayDescription doubles as a cheap rate/abuse guard so we
 * never hand an oversized prompt to the (paid) LLM.
 */
export const mealPlanRequestSchema = z.object({
  dayDescription: z
    .string()
    .trim()
    .min(1, "dayDescription is required")
    .max(500, "dayDescription must be 500 characters or fewer"),
  budget: z.number().positive("budget must be a positive number"),
  preferences: z.string().trim().max(100).optional(),
});

/** The request shape after validation/coercion — passed to the AI layer. */
export type ValidatedMealPlanRequest = z.infer<typeof mealPlanRequestSchema>;
