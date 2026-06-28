// Server-side store of push subscriptions and the alerts each one wants.
//
// Persistence: a JSON file under `.data/` so it survives restarts on a
// long-running Node server (e.g. local, a VPS, or a container). On serverless
// platforms with an ephemeral filesystem (Vercel), swap this for a KV/Redis
// store — the interface below is the only thing the rest of the app depends on.

import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { Alert } from "@/lib/alerts";

export interface PushSub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushRecord {
  subscription: PushSub;
  alerts: Alert[];
  updatedAt: number;
}

const DIR = join(process.cwd(), ".data");
const FILE = join(DIR, "push.json");

function readAll(): Record<string, PushRecord> {
  try {
    if (!existsSync(FILE)) return {};
    return JSON.parse(readFileSync(FILE, "utf8")) as Record<string, PushRecord>;
  } catch {
    return {};
  }
}

function writeAll(data: Record<string, PushRecord>) {
  try {
    mkdirSync(DIR, { recursive: true });
    writeFileSync(FILE, JSON.stringify(data), "utf8");
  } catch {
    /* non-fatal — store is best-effort */
  }
}

export function upsertSubscription(subscription: PushSub, alerts: Alert[]) {
  const data = readAll();
  data[subscription.endpoint] = { subscription, alerts, updatedAt: Date.now() };
  writeAll(data);
}

export function removeSubscription(endpoint: string) {
  const data = readAll();
  delete data[endpoint];
  writeAll(data);
}

export function allRecords(): PushRecord[] {
  return Object.values(readAll());
}

export function updateRecordAlerts(endpoint: string, alerts: Alert[]) {
  const data = readAll();
  if (data[endpoint]) {
    data[endpoint].alerts = alerts;
    data[endpoint].updatedAt = Date.now();
    writeAll(data);
  }
}

/** Re-arm a single alert but keep it muted for `minutes` (the Snooze action). */
export function snoozeRecordAlert(endpoint: string, alertId: string, minutes: number) {
  const data = readAll();
  const rec = data[endpoint];
  if (!rec) return;
  rec.alerts = rec.alerts.map((a) =>
    a.id === alertId
      ? { ...a, enabled: true, triggeredAt: null, snoozeUntil: Date.now() + minutes * 60_000 }
      : a,
  );
  rec.updatedAt = Date.now();
  writeAll(data);
}
