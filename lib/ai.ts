import { anthropic } from "@ai-sdk/anthropic";
import { streamText } from "ai";
import type { ValidatedMealPlanRequest } from "./validators";

// Model is LOCKED by the CLAUDE.md architecture decision.
const MODEL = "claude-sonnet-4-6";

// CLAUDE.md suggested 1500; raised to 2048 so a full meal-plan JSON never
// truncates mid-object. A cut-off stream is invalid JSON and breaks the client
// parse — the most likely demo-killer. Still bounded to keep latency/cost low.
const MAX_OUTPUT_TOKENS = 2048;

// Instructs the model to emit ONLY the JSON `data` payload (see lib/types.ts →
// MealPlanData). No markdown, no prose — the route streams this text verbatim
// and the client JSON.parse()s it.
const SYSTEM_PROMPT = `You are a practical Indian home-cooking assistant. Given a description of someone's day and a daily food budget in Indian Rupees (₹), you produce a realistic, home-cookable one-day meal plan.

Rules:
- Indian context: dishes, ingredients, and ₹ price estimates must reflect typical Indian household grocery costs.
- Respect the day description. If the user skips a meal or eats out, set that meal's prepSteps to a short note (e.g. ["Eating out — no home prep needed"]) and its estimatedCost to 0.
- Respect the dietary preference (veg / non-veg / vegan) when one is given.
- Estimate every grocery item's cost in ₹ and sum them into totalEstimatedCost.
- Budget logic: if totalEstimatedCost <= budget, set isWithinBudget = true and overBy = null. If it exceeds the budget, set isWithinBudget = false, set overBy = (totalEstimatedCost - budget), and you MUST list concrete cheaper-ingredient substitutions that bring the cost down, plus saving tips.
- Always include at least one helpful saving tip.
- prepSteps are short, actionable cooking steps (3-6 per cooked meal).

Output format: respond with ONLY a single valid JSON object and nothing else. Do NOT use markdown or code fences (no \`\`\`). Your first character must be { and your last character must be }. It MUST match this exact shape:
{
  "mealPlan": {
    "breakfast": { "name": string, "prepSteps": string[], "estimatedCost": number },
    "lunch":     { "name": string, "prepSteps": string[], "estimatedCost": number },
    "dinner":    { "name": string, "prepSteps": string[], "estimatedCost": number }
  },
  "groceryList": [ { "item": string, "quantity": string, "estimatedCost": number } ],
  "substitutions": [ { "original": string, "substitute": string, "reason": string } ],
  "budgetSummary": {
    "totalEstimatedCost": number,
    "isWithinBudget": boolean,
    "overBy": number | null,
    "savingTips": string[]
  }
}
All cost numbers are integers in ₹ (no currency symbol, no decimals). If the plan is within budget, "substitutions" may be an empty array.`;

/** Build the per-request user prompt from the validated input. */
export function buildMealPlanPrompt({
  dayDescription,
  budget,
  preferences,
}: ValidatedMealPlanRequest): string {
  const diet = preferences?.trim() || "no specific dietary preference";
  return [
    `Daily food budget: ₹${budget}.`,
    `Dietary preference: ${diet}.`,
    `The user's day: ${dayDescription}`,
    ``,
    `Produce a one-day cooking plan (breakfast, lunch, dinner) tailored to this day and budget.`,
  ].join("\n");
}

/**
 * Stream a meal-plan generation. Returns the Vercel AI SDK stream result; the
 * route turns it into an HTTP text-stream response. The `ANTHROPIC_API_KEY`
 * env var is read automatically by the provider.
 */
export function streamMealPlan(request: ValidatedMealPlanRequest) {
  return streamText({
    model: anthropic(MODEL),
    system: SYSTEM_PROMPT,
    prompt: buildMealPlanPrompt(request),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    onError: ({ error }) => {
      // Streaming errors (auth, rate limit, network) surface here, not in the
      // route's try/catch, since they happen after the response starts.
      console.error("meal-plan stream error:", error);
    },
  });
}
