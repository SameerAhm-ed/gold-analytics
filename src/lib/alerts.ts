// Alert engine — client-side only. Alerts live in localStorage and are
// evaluated against data the app already polls, so they add ZERO API calls.
// Triggering fires a browser/PWA notification + an in-app toast.

import type { BiasLabel } from "@/lib/macro";

export type AlertType =
  | "price_above"
  | "price_below"
  | "pct_move"
  | "rsi_overbought"
  | "rsi_oversold"
  | "macro_bias";

export interface Alert {
  id: string;
  type: AlertType;
  /** threshold for price_above / price_below / pct_move */
  value?: number;
  /** target bias for macro_bias */
  bias?: BiasLabel;
  enabled: boolean;
  /** epoch ms when it last fired (one-shot until re-armed) */
  triggeredAt: number | null;
  /** epoch ms until which the alert is muted (set by "Snooze") */
  snoozeUntil?: number | null;
  createdAt: number;
}

export interface AlertContext {
  price: number;
  changePct: number;
  rsi: number | null;
  bias: BiasLabel;
}

const KEY = "aurum.alerts";

export function loadAlerts(): Alert[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Alert[]) : [];
  } catch {
    return [];
  }
}

export function saveAlerts(alerts: Alert[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(alerts));
  } catch {
    /* storage full / unavailable — non-fatal */
  }
}

export function newAlert(partial: Omit<Alert, "id" | "createdAt" | "triggeredAt" | "enabled">): Alert {
  return {
    id: Math.random().toString(36).slice(2, 10),
    enabled: true,
    triggeredAt: null,
    createdAt: Date.now(),
    ...partial,
  };
}

/** Whether an alert is currently live (enabled, not already fired, not snoozed). */
export function isArmed(a: Alert, now = Date.now()): boolean {
  return (
    a.enabled &&
    !a.triggeredAt &&
    (!a.snoozeUntil || a.snoozeUntil <= now)
  );
}

/** True when the alert's condition is currently met. */
export function evaluateAlert(a: Alert, ctx: AlertContext): boolean {
  switch (a.type) {
    case "price_above":
      return a.value != null && ctx.price >= a.value;
    case "price_below":
      return a.value != null && ctx.price <= a.value;
    case "pct_move":
      return a.value != null && Math.abs(ctx.changePct) >= a.value;
    case "rsi_overbought":
      return ctx.rsi != null && ctx.rsi >= (a.value ?? 70);
    case "rsi_oversold":
      return ctx.rsi != null && ctx.rsi <= (a.value ?? 30);
    case "macro_bias":
      return a.bias != null && ctx.bias === a.bias;
    default:
      return false;
  }
}

export function describeAlert(a: Alert): string {
  switch (a.type) {
    case "price_above":
      return `Gold rises above $${a.value?.toLocaleString()}`;
    case "price_below":
      return `Gold falls below $${a.value?.toLocaleString()}`;
    case "pct_move":
      return `Move of ±${a.value}% on ${"the timeframe"}`;
    case "rsi_overbought":
      return `RSI overbought (≥ ${a.value ?? 70})`;
    case "rsi_oversold":
      return `RSI oversold (≤ ${a.value ?? 30})`;
    case "macro_bias":
      return `Macro bias turns ${a.bias}`;
    default:
      return "Alert";
  }
}

/**
 * Rich notification body: the alert description plus the current price, the
 * timeframe % change, and (for RSI alerts) the RSI reading — so the ping tells
 * you what happened AND where the market is right now.
 */
export function alertBody(a: Alert, ctx: AlertContext): string {
  const price = ctx.price.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
  const pct = `${ctx.changePct >= 0 ? "+" : ""}${ctx.changePct.toFixed(2)}%`;
  const rsiBit =
    (a.type === "rsi_overbought" || a.type === "rsi_oversold") && ctx.rsi != null
      ? ` · RSI ${ctx.rsi.toFixed(0)}`
      : "";
  return `${describeAlert(a)} — now ${price} (${pct})${rsiBit}`;
}

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
  price_above: "Price above",
  price_below: "Price below",
  pct_move: "% move",
  rsi_overbought: "RSI overbought",
  rsi_oversold: "RSI oversold",
  macro_bias: "Macro bias",
};
