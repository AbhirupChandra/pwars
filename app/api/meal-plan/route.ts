import { NextResponse, type NextRequest } from "next/server";
import { mealPlanRequestSchema } from "@/lib/validators";
import { streamMealPlan } from "@/lib/ai";

// Allow up to 60s for the streamed generation on serverless (Vercel). A full
// over-budget plan can take ~30s to finish generating; 60s leaves headroom.
export const maxDuration = 60;

// Number of trailing chars held back while streaming so a closing code fence
// (e.g. "\n```") is never emitted — it's stripped at flush instead. Comfortably
// larger than any fence + trailing whitespace.
const TAIL_HOLDBACK = 16;

/**
 * Wrap the model's text stream so the body is always clean JSON, even if the
 * model wraps its output in markdown fences:
 *   - skip everything before the first "{" (drops ```json / prose preambles)
 *   - hold back the last TAIL_HOLDBACK chars and strip a trailing fence/whitespace
 * Meal-plan JSON contains no backticks, so this never corrupts real content.
 */
function toJsonStreamResponse(
  textStream: AsyncIterable<string>,
): Response {
  const encoder = new TextEncoder();
  let seenOpen = false;
  let pre = ""; // buffers leading chunks until the first "{"
  let tail = ""; // holds back the last TAIL_HOLDBACK chars

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of textStream) {
          let content: string;
          if (!seenOpen) {
            pre += chunk;
            const brace = pre.indexOf("{");
            if (brace === -1) continue; // still inside the preamble/fence
            seenOpen = true;
            content = pre.slice(brace);
            pre = "";
          } else {
            content = chunk;
          }

          tail += content;
          if (tail.length > TAIL_HOLDBACK) {
            controller.enqueue(
              encoder.encode(tail.slice(0, tail.length - TAIL_HOLDBACK)),
            );
            tail = tail.slice(tail.length - TAIL_HOLDBACK);
          }
        }
        // Strip any trailing closing fence / whitespace, then flush the remainder.
        const flushed = tail.replace(/[\s`]+$/, "");
        if (flushed) controller.enqueue(encoder.encode(flushed));
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

/**
 * POST /api/meal-plan
 *
 * Validates the request, then streams the meal-plan JSON back as a text stream.
 * On success the streamed body IS the `data` payload (lib/types.ts → MealPlanData):
 * the client accumulates the streamed text and JSON.parse()s it on completion.
 * On failure it returns a non-streamed `{ data: null, error }` envelope.
 */
export async function POST(req: NextRequest): Promise<Response> {
  // 1. Parse the JSON body — reject malformed JSON cleanly (no white screen).
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { data: null, error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  // 2. Validate against the contract before spending an LLM call.
  const parsed = mealPlanRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid request.";
    return NextResponse.json({ data: null, error: message }, { status: 400 });
  }

  // 3. Stream the plan as guaranteed-clean JSON. Setup errors are caught here;
  //    mid-stream errors are logged via streamText's onError (see lib/ai.ts).
  try {
    const result = streamMealPlan(parsed.data);
    return toJsonStreamResponse(result.textStream);
  } catch (err) {
    console.error("meal-plan generation failed:", err);
    return NextResponse.json(
      { data: null, error: "Failed to generate meal plan. Please try again." },
      { status: 500 },
    );
  }
}
