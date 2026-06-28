import { NextResponse } from "next/server";
import { runAlertCheck } from "@/lib/push-check";

export const runtime = "nodejs";
// Never cache the evaluator itself; it reads the (separately cached) snapshots.
export const dynamic = "force-dynamic";

/**
 * Evaluates stored alerts and sends pushes for any that newly fire. Designed to
 * be hit by an external scheduler (Vercel Cron / cron-job.org / UptimeRobot).
 * The same logic also runs via the in-process scheduler in `instrumentation.ts`
 * when `PUSH_CHECK_INTERVAL_SECONDS` > 0 — pick one to avoid double work.
 */
export async function GET() {
  return NextResponse.json(await runAlertCheck());
}
