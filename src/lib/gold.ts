// Gold price data layer.
//
// Architecture: the single seam between the UI and the outside world. With
// TWELVE_DATA_API_KEY set it pulls live XAU/USD candles (server-side, so the
// key never reaches the browser). With no key it serves a deterministic,
// realistic simulated feed so the app always renders — the contract returned
// to the UI is identical either way.

import type { Candle } from "@/lib/indicators";
import { fetchGoldCandles } from "@/lib/providers/twelvedata";

export type Timeframe = "1D" | "1W" | "1M" | "1Y" | "ALL";

export const TIMEFRAMES: Timeframe[] = ["1D", "1W", "1M", "1Y", "ALL"];

export interface PricePoint {
  /** Unix epoch ms */
  t: number;
  /** Close price per troy ounce, USD */
  p: number;
}

export interface GoldSnapshot {
  /** Current spot price per troy ounce, USD */
  price: number;
  /** Absolute change over the selected timeframe */
  change: number;
  /** Percentage change over the selected timeframe */
  changePct: number;
  high: number;
  low: number;
  /** Source of the data: a real provider or the simulated feed */
  source: "live" | "simulated";
  /** ISO timestamp the snapshot was generated */
  asOf: string;
  timeframe: Timeframe;
  /** Close-price series for the chart */
  series: PricePoint[];
  /** Full OHLC candles for indicator math */
  candles: Candle[];
}

// A plausible mid-2026 spot anchor for the simulated baseline / fallback.
const BASE_PRICE = 2640;

const TIMEFRAME_CONFIG: Record<
  Timeframe,
  { points: number; stepMs: number; volatility: number }
> = {
  "1D": { points: 96, stepMs: 15 * 60 * 1000, volatility: 0.0009 },
  "1W": { points: 84, stepMs: 2 * 60 * 60 * 1000, volatility: 0.0016 },
  "1M": { points: 90, stepMs: 8 * 60 * 60 * 1000, volatility: 0.0028 },
  "1Y": { points: 120, stepMs: 3 * 24 * 60 * 60 * 1000, volatility: 0.006 },
  ALL: { points: 120, stepMs: 30 * 24 * 60 * 60 * 1000, volatility: 0.012 },
};

// Deterministic PRNG (mulberry32) so a given day renders a stable, realistic
// chart instead of reshuffling on every request.
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function daySeed(timeframe: Timeframe) {
  const day = Math.floor(Date.now() / (24 * 60 * 60 * 1000));
  const tfSeed = timeframe.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return day * 1000 + tfSeed;
}

function simulateCandles(timeframe: Timeframe): Candle[] {
  const { points, stepMs, volatility } = TIMEFRAME_CONFIG[timeframe];
  const rand = mulberry32(daySeed(timeframe));
  const now = Date.now();

  // Random walk of closes, scaled so the final close lands on the anchor price.
  const closes: number[] = [];
  let level = BASE_PRICE * (0.9 + rand() * 0.05);
  for (let i = 0; i < points; i++) {
    const shock = (rand() - 0.5) * 2 * volatility;
    const reversion = (BASE_PRICE - level) * 0.01;
    level = level * (1 + shock) + reversion;
    closes.push(level);
  }
  const scale = BASE_PRICE / closes[closes.length - 1];

  return closes.map((rawClose, i) => {
    const c = Math.round(rawClose * scale * 100) / 100;
    const prevClose =
      i === 0 ? c : Math.round(closes[i - 1] * scale * 100) / 100;
    const o = prevClose;
    const wick = c * volatility * (0.5 + rand());
    const h = Math.round((Math.max(o, c) + wick) * 100) / 100;
    const l = Math.round((Math.min(o, c) - wick) * 100) / 100;
    return { t: now - (points - 1 - i) * stepMs, o, h, l, c };
  });
}

function snapshotFromCandles(
  candles: Candle[],
  timeframe: Timeframe,
  source: GoldSnapshot["source"],
): GoldSnapshot {
  const price = candles[candles.length - 1].c;
  const open = candles[0].c;
  const change = price - open;
  const changePct = (change / open) * 100;
  const highs = candles.map((c) => c.h);
  const lows = candles.map((c) => c.l);
  return {
    price: Math.round(price * 100) / 100,
    change: Math.round(change * 100) / 100,
    changePct: Math.round(changePct * 100) / 100,
    high: Math.max(...highs),
    low: Math.min(...lows),
    source,
    asOf: new Date().toISOString(),
    timeframe,
    series: candles.map((c) => ({ t: c.t, p: c.c })),
    candles,
  };
}

/**
 * Returns a full snapshot for a timeframe. Uses live Twelve Data candles when a
 * key is configured, otherwise the deterministic simulated feed.
 */
export async function getGoldSnapshot(
  timeframe: Timeframe = "1M",
): Promise<GoldSnapshot> {
  const live = await fetchGoldCandles(timeframe);
  if (live && live.length > 2) {
    return snapshotFromCandles(live, timeframe, "live");
  }
  return snapshotFromCandles(simulateCandles(timeframe), timeframe, "simulated");
}
