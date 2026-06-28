"use client";

import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { MacroSnapshot, Trend } from "@/lib/macro";
import type { FredObs } from "@/lib/providers/fred";
import { cn } from "@/lib/utils";

function Sparkline({ data, color }: { data: FredObs[]; color: string }) {
  if (data.length < 2) return null;
  const vals = data.map((d) => d.v);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;
  const w = 100;
  const h = 28;
  const pts = vals
    .map((v, i) => {
      const x = (i / (vals.length - 1)) * w;
      const y = h - ((v - min) / range) * h;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-7 w-full" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} />
    </svg>
  );
}

function TrendBadge({ trend, good }: { trend: Trend; good: boolean }) {
  const Icon = trend === "rising" ? ArrowUp : trend === "falling" ? ArrowDown : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        trend === "flat"
          ? "bg-muted/10 text-muted"
          : good
            ? "bg-pos/10 text-pos"
            : "bg-neg/10 text-neg",
      )}
    >
      <Icon className="size-3" />
      {trend}
    </span>
  );
}

function DriverCard({
  label,
  unit,
  driver,
  goodWhenFalling,
}: {
  label: string;
  unit: string;
  driver: MacroSnapshot["realYield"];
  goodWhenFalling: boolean;
}) {
  // For gold, falling yields/dollar are "good" (supportive).
  const good =
    driver.trend === "falling" ? goodWhenFalling : driver.trend === "rising" ? !goodWhenFalling : false;
  const stroke = good ? "var(--pos)" : driver.trend === "flat" ? "var(--muted)" : "var(--neg)";
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
          {label}
        </p>
        <TrendBadge trend={driver.trend} good={good} />
      </div>
      <p className="tabular mt-1 text-xl font-semibold">
        {driver.value}
        <span className="ml-1 text-xs font-normal text-muted">{unit}</span>
      </p>
      <div className="mt-2">
        <Sparkline data={driver.series} color={stroke} />
      </div>
      <p className="tabular mt-1 text-[11px] text-muted">
        {driver.change >= 0 ? "+" : ""}
        {driver.change} vs ~2w ago
      </p>
    </div>
  );
}

function biasStyle(label: MacroSnapshot["bias"]["label"]) {
  switch (label) {
    case "Tailwind":
      return { text: "text-pos", ring: "ring-pos/30", bg: "bg-pos/10", Icon: TrendingUp };
    case "Headwind":
      return { text: "text-neg", ring: "ring-neg/30", bg: "bg-neg/10", Icon: TrendingDown };
    default:
      return { text: "text-muted", ring: "ring-border", bg: "bg-muted/10", Icon: Minus };
  }
}

function correlationLabel(c: number | null): string {
  if (c === null) return "n/a";
  if (c <= -0.6) return "Strong inverse (normal)";
  if (c <= -0.3) return "Moderate inverse";
  if (c < 0.3) return "Decoupled — watch out";
  return "Positive — unusual";
}

export function MacroPanel({
  macro,
  loading,
}: {
  macro: MacroSnapshot | null;
  loading: boolean;
}) {
  if (!macro) {
    return (
      <div className="flex h-64 items-center justify-center">
        <span className="size-6 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
      </div>
    );
  }

  const b = biasStyle(macro.bias.label);

  return (
    <div className={cn("flex flex-col gap-4 transition-opacity", loading && "opacity-50")}>
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">
          Macro Cockpit
        </p>
        <h2 className="text-lg font-semibold tracking-tight">
          The dollar &amp; real yields driving gold
        </h2>
      </div>

      {/* Bias gauge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className={cn("glass rounded-3xl p-6 ring-1", b.ring)}
      >
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
            Macro bias for gold
          </p>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
              macro.source === "live" ? "bg-pos/10 text-pos" : "bg-gold/10 text-gold",
            )}
          >
            {macro.source === "live" ? "Live" : "Simulated"}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <span className={cn("flex size-12 items-center justify-center rounded-2xl", b.bg)}>
            <b.Icon className={cn("size-7", b.text)} />
          </span>
          <div>
            <p className={cn("text-2xl font-semibold", b.text)}>{macro.bias.label}</p>
            <p className="text-xs text-muted">Score {macro.bias.score > 0 ? "+" : ""}{macro.bias.score} of ±2</p>
          </div>
        </div>
        <ul className="mt-4 space-y-1.5">
          {macro.bias.reasons.map((r) => (
            <li key={r} className="flex items-start gap-2 text-sm text-foreground/90">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold" />
              {r}
            </li>
          ))}
        </ul>
      </motion.div>

      {/* Drivers */}
      <div className="grid grid-cols-2 gap-3">
        <DriverCard label="10Y Real Yield" unit="%" driver={macro.realYield} goodWhenFalling />
        <DriverCard label="Dollar Index" unit="" driver={macro.dollar} goodWhenFalling />
      </div>

      {/* Correlation meter */}
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
            Gold vs Real Yield · 30d correlation
          </p>
          <span className="tabular text-sm font-semibold text-foreground">
            {macro.correlation ?? "n/a"}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pos to-gold"
            style={{
              width: `${macro.correlation === null ? 0 : Math.min(100, Math.abs(macro.correlation) * 100)}%`,
            }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-muted">{correlationLabel(macro.correlation)}</p>
      </div>
    </div>
  );
}
