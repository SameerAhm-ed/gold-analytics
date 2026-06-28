import { NextRequest, NextResponse } from "next/server";
import { snoozeRecordAlert } from "@/lib/push-store";

export const runtime = "nodejs";

// Snooze a single alert server-side (called by the SW when the "Snooze" action
// is tapped on a background push notification).
export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    endpoint?: string;
    alertId?: string;
    minutes?: number;
  };
  if (!body.endpoint || !body.alertId) {
    return NextResponse.json({ error: "missing endpoint or alertId" }, { status: 400 });
  }
  snoozeRecordAlert(body.endpoint, body.alertId, body.minutes ?? 60);
  return NextResponse.json({ ok: true });
}
