"use client";

import { useState } from "react";
import { MealPlanForm } from "@/components/MealPlanForm";
import { LoadingState } from "@/components/LoadingState";
import { MealPlanResult } from "@/components/MealPlanResult";
import { GroceryList } from "@/components/GroceryList";
import { BudgetSummary } from "@/components/BudgetSummary";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { buildMockMealPlan } from "@/lib/mock";
import type {
  MealPlanData,
  MealPlanRequest,
  MealPlanResponse,
} from "@/lib/types";

// Flip to false once AGENT-API's POST /api/meal-plan is live.
const USE_MOCK = false;

type Status = "idle" | "loading" | "success" | "error";

export default function Home() {
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<MealPlanData | null>(null);
  const [budget, setBudget] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(values: MealPlanRequest) {
    setStatus("loading");
    setErrorMessage(null);
    setResult(null);
    setBudget(values.budget);

    try {
      const data = USE_MOCK
        ? await fetchMockMealPlan(values)
        : await fetchMealPlanStream(values);
      setResult(data);
      setStatus("success");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong while generating your plan.",
      );
      setStatus("error");
    }
  }

  const isLoading = status === "loading";

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:py-14">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">CookPlan AI</h1>
        <p className="text-muted-foreground">
          Describe your day and budget. Get a Breakfast / Lunch / Dinner plan,
          a grocery list, and a budget check in seconds.
        </p>
      </header>

      <Card className="mb-10">
        <CardContent className="pt-6">
          <MealPlanForm onSubmit={handleSubmit} isLoading={isLoading} />
        </CardContent>
      </Card>

      {/* Results region — announced to screen readers as it updates. */}
      <div aria-live="polite" aria-atomic="false">
        {isLoading && <LoadingState />}

        {status === "error" && (
          <ErrorState
            message={errorMessage}
            onRetry={() => setStatus("idle")}
          />
        )}

        {status === "success" && result && (
          <div className="space-y-6">
            <MealPlanResult mealPlan={result.mealPlan} />
            <div className="grid gap-6 lg:grid-cols-2">
              <GroceryList items={result.groceryList} />
              <BudgetSummary
                budgetSummary={result.budgetSummary}
                substitutions={result.substitutions}
                budget={budget}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

/** Inline, graceful error state — keeps the form usable so the user can retry. */
function ErrorState({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <Card className="border-destructive/40">
      <CardContent className="space-y-3 pt-6">
        <h2 className="text-base font-semibold text-destructive">
          We couldn&apos;t build your plan
        </h2>
        <p className="text-sm text-muted-foreground">
          {message ?? "Something went wrong. Please try again."}
        </p>
        <Button variant="outline" onClick={onRetry}>
          Dismiss
        </Button>
      </CardContent>
    </Card>
  );
}

/** Mock path: simulate streaming latency so the loading skeleton is visible. */
function fetchMockMealPlan(values: MealPlanRequest): Promise<MealPlanData> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(buildMockMealPlan(values)), 900);
  });
}

/**
 * Real path: POST to /api/meal-plan and read the streamed body to completion.
 *
 * AGENT-API streams the naked MealPlanData payload on success (toTextStreamResponse)
 * and returns a { data, error } envelope only on failure — so this parser tolerates
 * both shapes. The loading skeleton stays up while the stream is in flight.
 */
async function fetchMealPlanStream(
  values: MealPlanRequest,
): Promise<MealPlanData> {
  const res = await fetch("/api/meal-plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });

  // Read the (possibly streamed) body to completion regardless of status code.
  const raw = res.body ? await readStreamToString(res.body) : await res.text();

  if (raw.trim() === "") {
    throw new Error(
      `The meal plan service returned an empty response (${res.status}).`,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJsonObject(raw));
  } catch {
    if (!res.ok) {
      throw new Error(`The meal plan service is unavailable (${res.status}).`);
    }
    throw new Error("We received a malformed response from the server.");
  }

  // Success: a bare MealPlanData payload streamed straight from the model.
  if (isMealPlanData(parsed)) {
    return parsed;
  }

  // Otherwise it's the { data, error } envelope (validation / server errors).
  const envelope = parsed as Partial<MealPlanResponse>;
  if (envelope.data && isMealPlanData(envelope.data)) {
    return envelope.data;
  }
  throw new Error(
    envelope.error ?? `The server did not return a meal plan (${res.status}).`,
  );
}

/** Drain a ReadableStream of UTF-8 bytes into a single string. */
async function readStreamToString(
  body: ReadableStream<Uint8Array>,
): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    raw += decoder.decode(value, { stream: true });
  }
  return raw + decoder.decode();
}

/**
 * Pull the JSON object out of the model's text. The model is inconsistent — it
 * sometimes wraps the JSON in a ```json fence (occasionally without closing it),
 * sometimes returns it raw. Slicing from the first "{" to the last "}" survives
 * all of those: fenced, one-sided fence, or prose-wrapped.
 */
function extractJsonObject(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return text.trim();
  return text.slice(start, end + 1);
}

/** Structural guard: does this look like a MealPlanData payload? */
function isMealPlanData(value: unknown): value is MealPlanData {
  return (
    typeof value === "object" &&
    value !== null &&
    "mealPlan" in value &&
    "budgetSummary" in value &&
    "groceryList" in value
  );
}
