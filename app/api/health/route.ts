import { NextResponse } from "next/server";

/** GET /api/health → { status: "ok" }. Liveness check for infra/monitoring. */
export function GET(): Response {
  return NextResponse.json({ status: "ok" });
}
