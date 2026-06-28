"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { GoldSnapshot } from "@/lib/gold";
import type { MacroSnapshot } from "@/lib/macro";
import { rsi } from "@/lib/indicators";
import {
  type Alert,
  type AlertContext,
  alertBody,
  evaluateAlert,
  isArmed,
  loadAlerts,
  newAlert,
  saveAlerts,
} from "@/lib/alerts";

export const SNOOZE_MINUTES = 60;

async function fireNotification(title: string, body: string, alertId: string) {
  if (typeof window === "undefined" || typeof Notification === "undefined") return;
  if (Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg) {
      await reg.showNotification(title, {
        body,
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        // Per-alert tag so distinct alerts don't collapse into one notification.
        tag: `aurum-${alertId}`,
        data: { url: "/", alertId },
        actions: [
          { action: "view", title: "View chart" },
          { action: "snooze", title: "Snooze 1h" },
        ],
      } as NotificationOptions);
    } else {
      new Notification(title, { body, icon: "/icons/icon-192.png" });
    }
  } catch {
    /* notification failures are non-fatal */
  }
}

export function useAlertEngine(
  snapshot: GoldSnapshot,
  macro: MacroSnapshot | null,
  onToast: (msg: string) => void,
) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [muted, setMutedState] = useState(false);

  useEffect(() => {
    setAlerts(loadAlerts());
    if (typeof Notification !== "undefined") setPermission(Notification.permission);
    try {
      setMutedState(window.localStorage.getItem("aurum.muted") === "1");
    } catch {
      /* storage unavailable */
    }
  }, []);

  // Master switch: silence ALL alert pings (in-app + OS) without deleting alerts
  // or unsubscribing from push.
  const setMuted = useCallback((value: boolean) => {
    setMutedState(value);
    try {
      window.localStorage.setItem("aurum.muted", value ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  }, []);

  const persist = useCallback((next: Alert[]) => {
    setAlerts(next);
    saveAlerts(next);
  }, []);

  const currentRsi = useMemo(() => {
    const arr = rsi(snapshot.candles.map((c) => c.c), 14);
    return arr[arr.length - 1];
  }, [snapshot]);

  // Evaluate on every data tick AND whenever the alert set changes, so a newly
  // added alert that's already true fires immediately. Pure check against
  // already-polled data — no API calls here. One-shot: a fired alert disables
  // until re-armed (so this self-terminates and never loops).
  useEffect(() => {
    if (muted || !alerts.length) return;
    const ctx: AlertContext = {
      price: snapshot.price,
      changePct: snapshot.changePct,
      rsi: currentRsi,
      bias: macro?.bias.label ?? "Neutral",
    };
    let changed = false;
    const next = alerts.map((a) => {
      if (!isArmed(a)) return a;
      if (evaluateAlert(a, ctx)) {
        changed = true;
        const text = alertBody(a, ctx);
        fireNotification("Aurum alert", text, a.id);
        onToast(text);
        return { ...a, triggeredAt: Date.now(), enabled: false };
      }
      return a;
    });
    if (changed) persist(next);
  }, [alerts, snapshot, macro, currentRsi, onToast, persist, muted]);

  const addAlert = useCallback(
    (partial: Parameters<typeof newAlert>[0]) => {
      const a = newAlert(partial);
      persist([a, ...loadAlerts()]);
      return a;
    },
    [persist],
  );

  const removeAlert = useCallback(
    (id: string) => persist(loadAlerts().filter((a) => a.id !== id)),
    [persist],
  );

  const toggleAlert = useCallback(
    (id: string) =>
      persist(
        loadAlerts().map((a) =>
          a.id === id ? { ...a, enabled: !a.enabled, triggeredAt: null } : a,
        ),
      ),
    [persist],
  );

  const rearmAlert = useCallback(
    (id: string) =>
      persist(
        loadAlerts().map((a) =>
          a.id === id
            ? { ...a, enabled: true, triggeredAt: null, snoozeUntil: null }
            : a,
        ),
      ),
    [persist],
  );

  // Re-arm an alert but keep it muted for `minutes` (used by the "Snooze" action).
  const snoozeAlert = useCallback(
    (id: string, minutes = SNOOZE_MINUTES) =>
      persist(
        loadAlerts().map((a) =>
          a.id === id
            ? {
                ...a,
                enabled: true,
                triggeredAt: null,
                snoozeUntil: Date.now() + minutes * 60_000,
              }
            : a,
        ),
      ),
    [persist],
  );

  // The service worker posts here when a "Snooze" action is tapped on a
  // notification (works for both foreground and background notifications while
  // the app is open).
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const handler = (e: MessageEvent) => {
      const data = e.data as { type?: string; alertId?: string; minutes?: number };
      if (data?.type === "aurum-snooze" && data.alertId) {
        snoozeAlert(data.alertId, data.minutes ?? SNOOZE_MINUTES);
        onToast(`Snoozed for ${data.minutes && data.minutes < 60 ? `${data.minutes}m` : "1h"}`);
      }
    };
    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, [snoozeAlert, onToast]);

  return {
    alerts,
    permission,
    currentRsi,
    muted,
    setMuted,
    addAlert,
    removeAlert,
    toggleAlert,
    rearmAlert,
    snoozeAlert,
  };
}
