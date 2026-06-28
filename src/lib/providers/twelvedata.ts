// Twelve Data provider — live gold (XAU/USD) candles for a timeframe.
// Server-side only. Returns null on any failure so callers can fall back.

import type { Candle } from "@/lib/indicators";
import type { Timeframe } from "@/lib/gold";
import { config } from "@/lib/config";

const INTERVAL: Record<Timeframe, { interval: string; outputsize: number }> = {
  "1D": { interval: "15min", outputsize: 96 },
  "1W": { interval: "1h", outputsize: 120 },
  "1M": { interval: "4h", outputsize: 120 },
  "1Y": { interval: "1day", outputsize: 252 },
  ALL: { interval: "1week", outputsize: 300 },
};

interface TDValue {
  datetime: string;
  open: string;
  high: string;
  low: string;
  close: string;
}

export async function fetchGoldCandles(
  timeframe: Timeframe,
): Promise<Candle[] | null> {
  const key = process.env.TWELVE_DATA_API_KEY;
  if (!key) return null;

  const { interval, outputsize } = INTERVAL[timeframe];
  const url =
    `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(config.symbol)}` +
    `&interval=${interval}&outputsize=${outputsize}&apikey=${key}`;

  try {
    // 120s cache → at most ~720 provider calls/day, under the free 800/day cap.
    const res = await fetch(url, { next: { revalidate: 120 } });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: string;
      values?: TDValue[];
    };
    if (data.status !== "ok" || !data.values?.length) return null;

    // Twelve Data returns newest-first; reverse to oldest-first.
    return data.values
      .map((v) => ({
        t: new Date(v.datetime).getTime(),
        o: parseFloat(v.open),
        h: parseFloat(v.high),
        l: parseFloat(v.low),
        c: parseFloat(v.close),
      }))
      .reverse();
  } catch {
    return null;
  }
}
