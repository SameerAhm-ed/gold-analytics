// Macro engine — the "Holy Trinity" of gold trading: price vs the US dollar
// vs 10-year real yields. Pulls daily macro series from FRED (free) and derives
// a plain-English Macro Bias (Tailwind / Headwind / Neutral) plus the rolling
// gold-vs-real-yield correlation traders watch (~ -0.8 when normal).

import { fetchFredSeries, type FredObs } from "@/lib/providers/fred";
import { getGoldSnapshot } from "@/lib/gold";
import { correlation } from "@/lib/indicators";

export type Trend = "rising" | "falling" | "flat";
export type BiasLabel = "Tailwind" | "Headwind" | "Neutral";

export interface MacroDriver {
  value: number;
  /** change vs ~2 weeks ago, in the series' native units */
  change: number;
  trend: Trend;
  series: FredObs[];
}

export interface MacroSnapshot {
  source: "live" | "simulated";
  asOf: string;
  /** 10-year real yield, % */
  realYield: MacroDriver;
  /** Broad US dollar index */
  dollar: MacroDriver;
  /** rolling gold vs real-yield correlation (negative is normal) */
  correlation: number | null;
  bias: {
    label: BiasLabel;
    score: number; // -2..2
    reasons: string[];
  };
}

const LOOKBACK = 10; // ~2 trading weeks on daily data

function trendOf(series: number[], threshold: number): {
  change: number;
  trend: Trend;
} {
  if (series.length < 2) return { change: 0, trend: "flat" };
  const current = series[series.length - 1];
  const past = series[Math.max(0, series.length - 1 - LOOKBACK)];
  const change = current - past;
  const trend: Trend =
    change > threshold ? "rising" : change < -threshold ? "falling" : "flat";
  return { change, trend };
}

// Deterministic-ish simulated macro consistent with the simulated gold feed,
// so the cockpit still tells a coherent story without keys.
function simulateMacro(goldCloses: number[]): {
  realYield: FredObs[];
  dollar: FredObs[];
} {
  const n = Math.min(30, goldCloses.length) || 30;
  const closes = goldCloses.slice(-n);
  const mean = closes.reduce((a, b) => a + b, 0) / (closes.length || 1);
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const realYield: FredObs[] = [];
  const dollar: FredObs[] = [];
  for (let i = 0; i < n; i++) {
    const g = closes[i] ?? mean;
    const dev = mean ? (g - mean) / mean : 0; // gold above/below its mean
    // Anti-correlate yields & dollar with gold, with light deterministic noise
    // so the correlation meter reads a realistic ~-0.8 instead of a fake -1.0.
    const yNoise = Math.sin(i * 1.7) * 0.05;
    const dNoise = Math.cos(i * 1.3) * 0.7;
    realYield.push({ t: now - (n - 1 - i) * day, v: 2.0 - dev * 8 + yNoise });
    dollar.push({ t: now - (n - 1 - i) * day, v: 104 - dev * 12 + dNoise });
  }
  return { realYield, dollar };
}

function deriveBias(
  yieldTrend: Trend,
  dollarTrend: Trend,
): MacroSnapshot["bias"] {
  const reasons: string[] = [];
  let score = 0;

  // Falling real yields & a falling dollar are tailwinds for gold.
  if (yieldTrend === "falling") {
    score += 1;
    reasons.push("Real yields falling — supportive for gold");
  } else if (yieldTrend === "rising") {
    score -= 1;
    reasons.push("Real yields rising — a headwind for gold");
  } else {
    reasons.push("Real yields flat — neutral");
  }

  if (dollarTrend === "falling") {
    score += 1;
    reasons.push("Dollar weakening — supportive for gold");
  } else if (dollarTrend === "rising") {
    score -= 1;
    reasons.push("Dollar strengthening — a headwind for gold");
  } else {
    reasons.push("Dollar flat — neutral");
  }

  const label: BiasLabel =
    score > 0 ? "Tailwind" : score < 0 ? "Headwind" : "Neutral";
  return { label, score, reasons };
}

export async function getMacroSnapshot(): Promise<MacroSnapshot> {
  // Daily gold closes for the correlation meter.
  const gold = await getGoldSnapshot("1Y");
  const goldCloses = gold.candles.map((c) => c.c);

  let realYieldObs = await fetchFredSeries("DFII10", 60);
  let dollarObs = await fetchFredSeries("DTWEXBGS", 60);
  const live = !!realYieldObs && !!dollarObs;

  if (!realYieldObs || !dollarObs) {
    const sim = simulateMacro(goldCloses);
    realYieldObs = sim.realYield;
    dollarObs = sim.dollar;
  }

  const yieldVals = realYieldObs.map((o) => o.v);
  const dollarVals = dollarObs.map((o) => o.v);
  const yt = trendOf(yieldVals, 0.03); // 3bp
  const dt = trendOf(dollarVals, 0.25); // ~0.25 index pts

  // Align lengths for correlation (take the most recent overlapping window).
  const n = Math.min(30, goldCloses.length, yieldVals.length);
  const corr =
    n >= 5
      ? correlation(goldCloses.slice(-n), yieldVals.slice(-n))
      : null;

  return {
    source: live ? "live" : "simulated",
    asOf: new Date().toISOString(),
    realYield: {
      value: Math.round(yieldVals[yieldVals.length - 1] * 100) / 100,
      change: Math.round(yt.change * 100) / 100,
      trend: yt.trend,
      series: realYieldObs.slice(-30),
    },
    dollar: {
      value: Math.round(dollarVals[dollarVals.length - 1] * 100) / 100,
      change: Math.round(dt.change * 100) / 100,
      trend: dt.trend,
      series: dollarObs.slice(-30),
    },
    correlation: corr === null ? null : Math.round(corr * 100) / 100,
    bias: deriveBias(yt.trend, dt.trend),
  };
}
