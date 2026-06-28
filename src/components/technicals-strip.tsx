"use client";

import { useMemo } from "react";
import type { GoldSnapshot } from "@/lib/gold";
import { atr, rsi, sma, supportResistance } from "@/lib/indicators";
import { cn, formatUSD } from "@/lib/utils";

function rsiTone(v: number) {
  if (v >= 70) return { label: "Overbought", cls: "text-neg" };
  if (v <= 30) return { label: "Oversold", cls: "text-pos" };
  return { label: "Neutral", cls: "text-muted" };
}

export function TechnicalsStrip({ snapshot }: { snapshot: GoldSnapshot }) {
  const t = useMemo(() => {
    const closes = snapshot.candles.map((c) => c.c);
    const rsiArr = rsi(closes, 14);
    const atrArr = atr(snapshot.candles, 14);
    const sma50 = sma(closes, 50);
    const sma200 = sma(closes, 200);
    const last = closes[closes.length - 1];
    return {
      rsi: rsiArr[rsiArr.length - 1],
      atr: atrArr[atrArr.length - 1],
      sma50: sma50[sma50.length - 1],
      sma200: sma200[sma200.length - 1],
      last,
      levels: supportResistance(snapshot.candles),
    };
  }, [snapshot]);

  const maTrend =
    t.sma50 != null && t.sma200 != null
      ? t.sma50 > t.sma200
        ? { label: "Bullish (50>200)", cls: "text-pos" }
        : { label: "Bearish (50<200)", cls: "text-neg" }
      : t.sma50 != null
        ? t.last > t.sma50
          ? { label: "Above 50MA", cls: "text-pos" }
          : { label: "Below 50MA", cls: "text-neg" }
        : null;

  return (
    <section className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-3">
        <div className="glass rounded-2xl px-3 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">RSI(14)</p>
          {t.rsi != null ? (
            <>
              <p className="tabular text-base font-semibold">{t.rsi.toFixed(0)}</p>
              <p className={cn("text-[11px] font-medium", rsiTone(t.rsi).cls)}>
                {rsiTone(t.rsi).label}
              </p>
            </>
          ) : (
            <p className="text-base text-muted">—</p>
          )}
        </div>
        <div className="glass rounded-2xl px-3 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">ATR(14)</p>
          <p className="tabular text-base font-semibold">
            {t.atr != null ? formatUSD(t.atr) : "—"}
          </p>
          <p className="text-[11px] text-muted">volatility</p>
        </div>
        <div className="glass rounded-2xl px-3 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">Trend</p>
          {maTrend ? (
            <p className={cn("text-sm font-semibold leading-tight", maTrend.cls)}>
              {maTrend.label}
            </p>
          ) : (
            <p className="text-base text-muted">—</p>
          )}
        </div>
      </div>

      {t.levels.length > 0 && (
        <div className="glass rounded-2xl px-4 py-3">
          <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
            Key levels
          </p>
          <div className="flex flex-col gap-1.5">
            {t.levels.map((lv) => (
              <div key={`${lv.kind}-${lv.price}`} className="flex items-center justify-between">
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                    lv.kind === "resistance" ? "bg-neg/10 text-neg" : "bg-pos/10 text-pos",
                  )}
                >
                  {lv.kind}
                </span>
                <span className="tabular text-sm font-semibold">{formatUSD(lv.price)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
