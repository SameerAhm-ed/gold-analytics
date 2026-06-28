"use client";

import { useState } from "react";
import { Bell, BellOff, BellRing, Trash2, RotateCcw, Send, Power } from "lucide-react";
import type { Alert, AlertType } from "@/lib/alerts";
import { describeAlert } from "@/lib/alerts";
import type { BiasLabel } from "@/lib/macro";
import { cn, formatUSD } from "@/lib/utils";

interface Props {
  alerts: Alert[];
  permission: NotificationPermission;
  price: number;
  rsi: number | null;
  bias: BiasLabel;
  onAdd: (a: {
    type: AlertType;
    value?: number;
    bias?: BiasLabel;
  }) => void;
  onRemove: (id: string) => void;
  onToggle: (id: string) => void;
  onRearm: (id: string) => void;
  muted: boolean;
  onToggleMute: (next: boolean) => void;
  push: {
    supported: boolean;
    subscribed: boolean;
    busy: boolean;
    onEnable: () => void;
    onDisable: () => void;
    onTest: () => void;
  };
}

const KIND_TABS: { type: AlertType; label: string }[] = [
  { type: "price_above", label: "Above" },
  { type: "price_below", label: "Below" },
  { type: "pct_move", label: "% Move" },
  { type: "rsi_overbought", label: "RSI OB" },
  { type: "rsi_oversold", label: "RSI OS" },
  { type: "macro_bias", label: "Macro" },
];

export function AlertsPanel({
  alerts,
  permission,
  price,
  rsi,
  bias,
  onAdd,
  onRemove,
  onToggle,
  onRearm,
  muted,
  onToggleMute,
  push,
}: Props) {
  const [type, setType] = useState<AlertType>("price_above");
  const [value, setValue] = useState(String(Math.round(price)));
  const [biasTarget, setBiasTarget] = useState<BiasLabel>("Tailwind");

  const needsValue = type === "price_above" || type === "price_below" || type === "pct_move";
  const isMacro = type === "macro_bias";

  const submit = () => {
    if (needsValue) {
      const v = Number(value);
      if (!v) return;
      onAdd({ type, value: v });
    } else if (isMacro) {
      onAdd({ type, bias: biasTarget });
    } else {
      // RSI presets use built-in defaults (70 / 30)
      onAdd({ type });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Alerts</p>
        <h2 className="text-lg font-semibold tracking-tight">Get pinged when it matters</h2>
      </div>

      {/* Master switch — always visible. Mutes ALL pings (in-app + OS) instantly. */}
      <button
        type="button"
        onClick={() => onToggleMute(!muted)}
        className="glass flex items-center justify-between gap-3 rounded-2xl p-4 text-left"
        aria-pressed={!muted}
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl",
              muted ? "bg-muted/10" : "bg-pos/10",
            )}
          >
            {muted ? (
              <BellOff className="size-5 text-muted" />
            ) : (
              <Bell className="size-5 text-pos" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Alert notifications</p>
            <p className="text-[11px] text-muted">
              {muted ? "Muted — nothing will ping you" : "On — alerts will ping you"}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full transition-colors",
            muted ? "bg-surface-2" : "bg-pos",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 size-5 rounded-full bg-background transition-all",
              muted ? "left-0.5" : "left-[1.375rem]",
            )}
          />
        </span>
      </button>

      {/* Push notifications — state-aware (unsupported / blocked / on / off). */}
      {!push.supported ? (
        <div className="flex items-start gap-3 rounded-2xl bg-surface-2 px-4 py-3">
          <BellOff className="mt-0.5 size-5 shrink-0 text-muted" />
          <p className="text-[12px] leading-relaxed text-muted">
            Background push isn&apos;t supported on this browser. In-app alerts still work while the
            app is open — for closed-app pushes, try Chrome/Edge or install the app.
          </p>
        </div>
      ) : permission === "denied" ? (
        <div className="flex items-start gap-3 rounded-2xl bg-neg/10 px-4 py-3">
          <BellOff className="mt-0.5 size-5 shrink-0 text-neg" />
          <p className="text-[12px] leading-relaxed text-neg/90">
            Notifications are <b>blocked</b> for this site. Open your browser&apos;s site settings →
            Notifications → <b>Allow</b>, then reload — and tap Enable push again.
          </p>
        </div>
      ) : (
        <div className="glass flex flex-col gap-3 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-xl",
                push.subscribed ? "bg-pos/15" : "bg-gold/10",
              )}
            >
              <BellRing className={cn("size-5", push.subscribed ? "text-pos" : "text-gold")} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {push.subscribed ? "Push notifications on" : "Push notifications"}
              </p>
              <p className="text-[11px] text-muted">
                {push.subscribed
                  ? "You'll be pinged even when the app is closed."
                  : "Get pinged on your device even when the app is closed."}
              </p>
            </div>
          </div>
          {push.subscribed ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={push.onTest}
                disabled={push.busy}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-surface-2 py-2.5 text-sm font-semibold text-foreground disabled:opacity-50"
              >
                <Send className="size-4" /> Send test
              </button>
              <button
                type="button"
                onClick={push.onDisable}
                disabled={push.busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-surface-2 px-4 py-2.5 text-sm font-semibold text-muted disabled:opacity-50"
              >
                <Power className="size-4" /> Turn off
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={push.onEnable}
              disabled={push.busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold py-2.5 text-sm font-semibold text-background disabled:opacity-50"
            >
              <BellRing className="size-4" /> {push.busy ? "Enabling…" : "Enable push"}
            </button>
          )}
        </div>
      )}

      {/* Builder */}
      <div className="glass flex flex-col gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-1.5">
          {KIND_TABS.map((k) => (
            <button
              key={k.type}
              type="button"
              onClick={() => setType(k.type)}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                type === k.type ? "bg-gold/20 text-gold" : "bg-surface-2 text-muted",
              )}
            >
              {k.label}
            </button>
          ))}
        </div>

        {needsValue && (
          <label className="flex items-baseline gap-2">
            <span className="text-xs text-muted">{type === "pct_move" ? "Percent" : "Price"}</span>
            <input
              type="number"
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="tabular flex-1 rounded-xl bg-surface-2 px-3 py-2 text-base font-semibold outline-none"
            />
            <span className="text-xs text-muted">{type === "pct_move" ? "%" : "USD/oz"}</span>
          </label>
        )}

        {isMacro && (
          <div className="flex gap-1.5">
            {(["Tailwind", "Headwind"] as BiasLabel[]).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBiasTarget(b)}
                className={cn(
                  "flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                  biasTarget === b
                    ? b === "Tailwind"
                      ? "bg-pos/20 text-pos"
                      : "bg-neg/20 text-neg"
                    : "bg-surface-2 text-muted",
                )}
              >
                {b}
              </button>
            ))}
          </div>
        )}

        {(type === "rsi_overbought" || type === "rsi_oversold") && (
          <p className="text-xs text-muted">
            Fires when RSI(14) crosses {type === "rsi_overbought" ? "≥ 70 (overbought)" : "≤ 30 (oversold)"}.
            {rsi != null && ` Currently ${rsi.toFixed(0)}.`}
          </p>
        )}

        <button
          type="button"
          onClick={submit}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold py-2.5 text-sm font-semibold text-background"
        >
          <Bell className="size-4" />
          Add alert
        </button>
        <p className="tabular text-center text-[11px] text-muted">
          Spot {formatUSD(price)} · RSI {rsi != null ? rsi.toFixed(0) : "—"} · Bias {bias}
        </p>
      </div>

      {/* List */}
      <div className="flex flex-col gap-2.5">
        {alerts.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">
            No alerts yet. They run while the app is open and never use API quota.
          </p>
        )}
        {alerts.map((a) => {
          const triggered = !!a.triggeredAt;
          const snoozed = !triggered && !!a.snoozeUntil && a.snoozeUntil > Date.now();
          const timeStr = (t: number) =>
            new Date(t).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            });
          return (
            <div key={a.id} className="glass flex items-center gap-3 rounded-2xl p-3.5">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-xl",
                  triggered
                    ? "bg-gold/15"
                    : snoozed
                      ? "bg-muted/10"
                      : a.enabled
                        ? "bg-pos/10"
                        : "bg-muted/10",
                )}
              >
                {triggered ? (
                  <BellRing className="size-4 text-gold" />
                ) : snoozed ? (
                  <BellOff className="size-4 text-gold" />
                ) : a.enabled ? (
                  <Bell className="size-4 text-pos" />
                ) : (
                  <BellOff className="size-4 text-muted" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{describeAlert(a)}</p>
                <p className="text-[11px] text-muted">
                  {triggered
                    ? `Triggered ${timeStr(a.triggeredAt!)}`
                    : snoozed
                      ? `Snoozed until ${timeStr(a.snoozeUntil!)}`
                      : a.enabled
                        ? "Armed"
                        : "Off"}
                </p>
              </div>
              {triggered || snoozed ? (
                <button
                  type="button"
                  onClick={() => onRearm(a.id)}
                  className="rounded-lg bg-surface-2 p-2 text-gold"
                  aria-label="Re-arm"
                >
                  <RotateCcw className="size-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggle(a.id)}
                  className={cn(
                    "rounded-lg p-2",
                    a.enabled ? "bg-pos/10 text-pos" : "bg-surface-2 text-muted",
                  )}
                  aria-label="Toggle"
                >
                  {a.enabled ? <Bell className="size-4" /> : <BellOff className="size-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => onRemove(a.id)}
                className="rounded-lg bg-surface-2 p-2 text-muted"
                aria-label="Delete"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
