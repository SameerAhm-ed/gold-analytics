// Server-side Web Push sender (VAPID). Pure JS — no native deps.
import webpush from "web-push";
import type { PushSub } from "@/lib/push-store";

let configured = false;

export function isPushConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY,
  );
}

function ensureConfigured() {
  if (configured) return;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";
  if (!pub || !priv) throw new Error("VAPID keys not configured");
  webpush.setVapidDetails(subject, pub, priv);
  configured = true;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  /** alert id + subscription endpoint, so the SW snooze action can target it */
  alertId?: string;
  endpoint?: string;
}

/**
 * Sends one push. Returns "ok", or "gone" when the subscription is expired/
 * invalid (404/410) so the caller can prune it.
 */
export async function sendPush(
  subscription: PushSub,
  payload: PushPayload,
): Promise<"ok" | "gone" | "error"> {
  ensureConfigured();
  try {
    await webpush.sendNotification(
      subscription as unknown as webpush.PushSubscription,
      JSON.stringify(payload),
    );
    return "ok";
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    return "error";
  }
}
