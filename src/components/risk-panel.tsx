"use client";

import { useMemo, useState } from "react";
import { Wand2 } from "lucide-react";
import type { GoldSnapshot } from "@/lib/gold";
import { atr } from "@/lib/indicators";
import { atrStop, positionSize, rewardRisk } from "@/lib/risk";
import { cn, formatUSD } from "@/lib/utils";

function Field({
  label,
  value,
  onChange,
  step = "any",
  suffix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
  suffix?: string;
}) {
  return (
    <label className="glass flex flex-col gap-1 rounded-2xl px-4 py-3">
      <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
        {label}
      </span>
      <span className="flex items-baseline gap-1">
        <input
          type="number"
          inputMode="decimal"
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="tabular w-full bg-transparent text-lg font-semibold text-foreground outline-none"
        />
        {suffix && <span className="text-xs text-muted">{suffix}</span>}
      </span>
    </label>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-muted">{label}</span>
      <span className={cn("tabular text-sm font-semibold", accent ? "text-gold" : "text-foreground")}>
        {value}
      </span>
    </div>
  );
}

export function RiskPanel({ snapshot }: { snapshot: GoldSnapshot }) {
  const currentAtr = useMemo(() => {
    const series = atr(snapshot.candles, 14);
    return series[series.length - 1] ?? snapshot.high - snapshot.low;
  }, [snapshot]);

  const [account, setAccount] = useState("10000");
  const [riskPct, setRiskPct] = useState("1");
  const [entry, setEntry] = useState(String(snapshot.price));
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [atrMult, setAtrMult] = useState(1.5);
  const [stop, setStop] = useState(
    String(
      Math.round(atrStop(snapshot.price, currentAtr ?? 0, 1.5, "long") * 100) / 100,
    ),
  );
  const [target, setTarget] = useState("");

  const applyAtrStop = () => {
    const s = atrStop(Number(entry) || snapshot.price, currentAtr ?? 0, atrMult, direction);
    setStop(String(Math.round(s * 100) / 100));
  };

  const result = positionSize({
    account: Number(account),
    riskPct: Number(riskPct),
    entry: Number(entry),
    stop: Number(stop),
  });
  const rr = target ? rewardRisk(Number(entry), Number(stop), Number(target)) : null;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Risk Desk</p>
        <h2 className="text-lg font-semibold tracking-tight">Size the trade, place the stop</h2>
      </div>

      {/* Direction toggle */}
      <div className="glass flex items-center gap-1 rounded-2xl p-1">
        {(["long", "short"] as const).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDirection(d)}
            className={cn(
              "flex-1 rounded-xl px-3 py-2 text-sm font-semibold capitalize transition-colors",
              direction === d
                ? d === "long"
                  ? "bg-pos/20 text-pos"
                  : "bg-neg/20 text-neg"
                : "text-muted",
            )}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Account" value={account} onChange={setAccount} suffix="USD" />
        <Field label="Risk per trade" value={riskPct} onChange={setRiskPct} suffix="%" />
        <Field label="Entry" value={entry} onChange={setEntry} suffix="USD/oz" />
        <Field label="Stop" value={stop} onChange={setStop} suffix="USD/oz" />
      </div>

      {/* ATR stop helper */}
      <div className="glass flex items-center justify-between rounded-2xl px-4 py-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
            ATR(14) volatility
          </p>
          <p className="tabular text-sm font-semibold">
            {currentAtr ? formatUSD(currentAtr) : "n/a"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {[1, 1.5, 2].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setAtrMult(m)}
              className={cn(
                "rounded-lg px-2 py-1 text-xs font-semibold transition-colors",
                atrMult === m ? "bg-gold/20 text-gold" : "text-muted",
              )}
            >
              {m}×
            </button>
          ))}
          <button
            type="button"
            onClick={applyAtrStop}
            className="inline-flex items-center gap-1 rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-background"
          >
            <Wand2 className="size-3.5" />
            Set stop
          </button>
        </div>
      </div>

      <Field label="Target (optional, for R:R)" value={target} onChange={setTarget} suffix="USD/oz" />

      {/* Results */}
      <div className="glass rounded-2xl px-4 py-2">
        {result.valid ? (
          <>
            <Stat label="Risk amount" value={formatUSD(result.riskAmount)} />
            <Stat label="Stop distance" value={`${result.stopDistance.toFixed(2)} /oz`} />
            <div className="my-1 h-px bg-border" />
            <Stat label="Position size" value={`${result.ounces.toFixed(2)} oz`} accent />
            <Stat label="In standard lots (100oz)" value={result.lots.toFixed(2)} accent />
            <Stat label="Notional exposure" value={formatUSD(result.notional)} />
            {rr !== null && (
              <Stat
                label="Reward : Risk"
                value={`${rr.toFixed(2)} : 1`}
                accent={rr >= 1.5}
              />
            )}
          </>
        ) : (
          <p className="py-4 text-center text-sm text-muted">
            Enter account, risk %, entry and a stop different from entry.
          </p>
        )}
      </div>
      <p className="px-1 text-[11px] leading-relaxed text-muted">
        Educational position-sizing only — not trade execution or financial advice.
        Gold standard lot = 100 oz, so a $1/oz move ≈ $100 per lot.
      </p>
    </div>
  );
}
