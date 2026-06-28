"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { GoldSnapshot, Timeframe } from "@/lib/gold";
import type { MacroSnapshot } from "@/lib/macro";
import type { MacroEvent } from "@/lib/events";
import { useAlertEngine } from "@/lib/use-alert-engine";
import { usePush } from "@/lib/use-push";
import { config, headline } from "@/lib/config";
import { BottomNav, type Tab } from "./bottom-nav";
import { MarketsPanel } from "./markets-panel";
import { MacroPanel } from "./macro-panel";
import { RiskPanel } from "./risk-panel";
import { EventsPanel } from "./events-panel";
import { AlertsPanel } from "./alerts-panel";
import { Toaster, type Toast } from "./toaster";

export function Dashboard({
  initial,
  macroInitial,
  events,
}: {
  initial: GoldSnapshot;
  macroInitial: MacroSnapshot;
  events: MacroEvent[];
}) {
  const [tab, setTab] = useState<Tab>("markets");
  const [snapshot, setSnapshot] = useState<GoldSnapshot>(initial);
  const [macro, setMacro] = useState<MacroSnapshot>(macroInitial);
  const [timeframe, setTimeframe] = useState<Timeframe>(initial.timeframe);
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const cache = useRef<Map<Timeframe, GoldSnapshot>>(
    new Map([[initial.timeframe, initial]]),
  );

  const pushToast = useCallback((message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);

  const engine = useAlertEngine(snapshot, macro, pushToast);
  const push = usePush();

  // Keep the server's alert copy in sync so background pushes use the latest rules.
  const syncAlerts = push.syncAlerts;
  useEffect(() => {
    syncAlerts(engine.alerts);
  }, [engine.alerts, syncAlerts]);

  const selectTimeframe = useCallback(async (tf: Timeframe) => {
    setTimeframe(tf);
    const cached = cache.current.get(tf);
    if (cached) {
      setSnapshot(cached);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/gold?tf=${tf}`);
      const data = (await res.json()) as GoldSnapshot;
      cache.current.set(tf, data);
      setSnapshot(data);
    } finally {
      setLoading(false);
    }
  }, []);

  // Price polling at 120s keeps us under the Twelve Data free tier (~720/day).
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/gold?tf=${timeframe}`, { cache: "no-store" });
        const data = (await res.json()) as GoldSnapshot;
        cache.current.set(timeframe, data);
        setSnapshot(data);
      } catch {
        /* ignore transient errors */
      }
    }, config.pricePollMs);
    return () => clearInterval(id);
  }, [timeframe]);

  // Macro is daily data — refresh every 15 min (server caches 30 min, so this
  // costs at most a couple of provider calls per hour).
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/macro`, { cache: "no-store" });
        setMacro((await res.json()) as MacroSnapshot);
      } catch {
        /* ignore */
      }
    }, config.macroPollMs);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <Toaster toasts={toasts} />

      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">
            {config.appName}
          </p>
          <h1 className="text-lg font-semibold tracking-tight">
            {headline} · <span className="text-muted">{config.symbol}</span>
          </h1>
        </div>
        <span className="size-9 rounded-full bg-gradient-to-b from-gold-bright to-gold-deep shadow-[0_0_24px_-4px_var(--gold)]" />
      </header>

      <AnimatePresence mode="wait">
        <motion.section
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          {tab === "markets" && (
            <MarketsPanel
              snapshot={snapshot}
              timeframe={timeframe}
              onTimeframe={selectTimeframe}
              loading={loading}
            />
          )}
          {tab === "macro" && <MacroPanel macro={macro} loading={false} />}
          {tab === "risk" && <RiskPanel snapshot={snapshot} />}
          {tab === "alerts" && (
            <AlertsPanel
              alerts={engine.alerts}
              permission={engine.permission}
              price={snapshot.price}
              rsi={engine.currentRsi}
              bias={macro.bias.label}
              onAdd={(a) => {
                engine.addAlert(a);
                pushToast("Alert added");
              }}
              onRemove={engine.removeAlert}
              onToggle={engine.toggleAlert}
              onRearm={engine.rearmAlert}
              muted={engine.muted}
              onToggleMute={(next) => {
                engine.setMuted(next);
                pushToast(next ? "All alerts muted" : "Alerts unmuted");
              }}
              push={{
                supported: push.supported,
                subscribed: push.subscribed,
                busy: push.busy,
                onEnable: async () => {
                  const ok = await push.subscribe(engine.alerts);
                  pushToast(
                    ok
                      ? "Push notifications enabled"
                      : "Couldn't enable push — allow notifications in your browser",
                  );
                },
                onDisable: async () => {
                  await push.unsubscribe();
                  pushToast("Push notifications turned off");
                },
                onTest: async () => {
                  const ok = await push.sendTest();
                  pushToast(ok ? "Test notification sent" : "Couldn't send test notification");
                },
              }}
            />
          )}
          {tab === "events" && <EventsPanel events={events} />}
        </motion.section>
      </AnimatePresence>

      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}
