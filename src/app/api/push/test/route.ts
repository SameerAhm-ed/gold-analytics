import { NextRequest, NextResponse } from "next/server";
import { sendPush } from "@/lib/push-server";
import type { PushSub } from "@/lib/push-store";

export const runtime = "nodejs";

// Sends a single test push to verify the subscription works end-to-end.
export async function POST(req: NextRequest) {
  const body = (await req.json()) as { subscription?: PushSub };
  if (!body.subscription?.endpoint) {
    return NextResponse.json({ error: "missing subscription" }, { status: 400 });
  }
  const result = await sendPush(body.subscription, {
    title: "Aurum",
    body: "Push notifications are working. You'll be pinged when an alert fires.",
    url: "/",
  });
  return NextResponse.json({ result });
}
