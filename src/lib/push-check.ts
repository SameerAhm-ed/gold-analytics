// Shared alert evaluator — used by both the /api/push/check route (for external
// schedulers) and the in-process scheduler (instrumentation.ts). Evaluates every
// stored subscription's alerts against current market data and sends a push for
// any that newly fire. Reads gold + macro from their cached helpers, so running
// it frequently does NOT burn extra API quota.

import { getGoldSnapshot } from "@/lib/gold";
import { getMacroSnapshot } from "@/lib/macro";
import { rsi } from "@/lib/indicators";
import { evaluateAlert, alertBody, isArmed, type AlertContext } from "@/lib/alerts";
import { sendPush } from "@/lib/push-server";
import {
  allRecords,
  removeSubscription,
  updateRecordAlerts,
} from "@/lib/push-store";

export async function runAlertCheck(): Promise<{ checked: number; sent: number }> {
  const records = allRecords();
  if (!records.length) return { checked: 0, sent: 0 };

  const [snapshot, macro] = await Promise.all([
    getGoldSnapshot("1M"),
    getMacroSnapshot(),
  ]);
  const rsiArr = rsi(snapshot.candles.map((c) => c.c), 14);
  const ctx: AlertContext = {
    price: snapshot.price,
    changePct: snapshot.changePct,
    rsi: rsiArr[rsiArr.length - 1],
    bias: macro.bias.label,
  };

  let sent = 0;
  for (const rec of records) {
    let changed = false;
    const nextAlerts = rec.alerts.map((a) => {
      if (!isArmed(a)) return a;
      if (evaluateAlert(a, ctx)) {
        changed = true;
        return { ...a, triggeredAt: Date.now(), enabled: false };
      }
      return a;
    });

    if (changed) {
      const fired = nextAlerts.filter(
        (a, i) => a.triggeredAt && !rec.alerts[i].triggeredAt,
      );
      for (const a of fired) {
        const result = await sendPush(rec.subscription, {
          title: "Aurum alert",
          body: alertBody(a, ctx),
          url: "/",
          alertId: a.id,
          endpoint: rec.subscription.endpoint,
        });
        if (result === "gone") {
          removeSubscription(rec.subscription.endpoint);
          break;
        }
        if (result === "ok") sent++;
      }
      updateRecordAlerts(rec.subscription.endpoint, nextAlerts);
    }
  }

  return { checked: records.length, sent };
}
