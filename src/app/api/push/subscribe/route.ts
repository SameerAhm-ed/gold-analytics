import { NextRequest, NextResponse } from "next/server";
import {
  upsertSubscription,
  removeSubscription,
  updateRecordAlerts,
  type PushSub,
} from "@/lib/push-store";
import type { Alert } from "@/lib/alerts";

export const runtime = "nodejs";

// Create/refresh a subscription and the alerts it wants delivered.
export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    subscription?: PushSub;
    alerts?: Alert[];
  };
  if (!body.subscription?.endpoint) {
    return NextResponse.json({ error: "missing subscription" }, { status: 400 });
  }
  upsertSubscription(body.subscription, body.alerts ?? []);
  return NextResponse.json({ ok: true });
}

// Keep the server copy of a subscription's alerts in sync.
export async function PUT(req: NextRequest) {
  const body = (await req.json()) as { endpoint?: string; alerts?: Alert[] };
  if (!body.endpoint) {
    return NextResponse.json({ error: "missing endpoint" }, { status: 400 });
  }
  updateRecordAlerts(body.endpoint, body.alerts ?? []);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const body = (await req.json()) as { endpoint?: string };
  if (!body.endpoint) {
    return NextResponse.json({ error: "missing endpoint" }, { status: 400 });
  }
  removeSubscription(body.endpoint);
  return NextResponse.json({ ok: true });
}
