// Technical indicators — pure functions over a price series.
// No external data; everything here is math a trader can verify by hand.

export interface Candle {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
}

/** Simple moving average of the last `period` closes. null until enough data. */
export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : null);
  }
  return out;
}

/**
 * Relative Strength Index (Wilder's smoothing). Returns 0-100, null until
 * `period` changes are available. >70 overbought, <30 oversold by convention.
 */
export function rsi(closes: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) avgGain += diff;
    else avgLoss -= diff;
  }
  avgGain /= period;
  avgLoss /= period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

/**
 * Average True Range (Wilder). Volatility in price units — the basis for
 * volatility-based stops and position sizing. null until `period` candles.
 */
export function atr(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length <= period) return out;

  const trs: number[] = [0];
  for (let i = 1; i < candles.length; i++) {
    const { h, l } = candles[i];
    const prevClose = candles[i - 1].c;
    trs.push(
      Math.max(h - l, Math.abs(h - prevClose), Math.abs(l - prevClose)),
    );
  }

  let prev = trs.slice(1, period + 1).reduce((a, b) => a + b, 0) / period;
  out[period] = prev;
  for (let i = period + 1; i < candles.length; i++) {
    prev = (prev * (period - 1) + trs[i]) / period;
    out[i] = prev;
  }
  return out;
}

export interface Level {
  price: number;
  kind: "support" | "resistance";
  /** how many times the series pivoted near this level */
  touches: number;
}

/**
 * Naive swing-based support/resistance: find local pivots (a high/low that is
 * the extreme of a +/- `lookback` window), then cluster nearby pivots so we
 * report a handful of meaningful levels rather than dozens.
 */
export function supportResistance(
  candles: Candle[],
  lookback = 5,
  maxLevels = 4,
): Level[] {
  const pivotsHigh: number[] = [];
  const pivotsLow: number[] = [];
  for (let i = lookback; i < candles.length - lookback; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - lookback; j <= i + lookback; j++) {
      if (candles[j].h > candles[i].h) isHigh = false;
      if (candles[j].l < candles[i].l) isLow = false;
    }
    if (isHigh) pivotsHigh.push(candles[i].h);
    if (isLow) pivotsLow.push(candles[i].l);
  }

  const last = candles[candles.length - 1]?.c ?? 0;
  const tol = last * 0.004; // cluster pivots within ~0.4%

  const cluster = (
    pivots: number[],
    kind: Level["kind"],
  ): Level[] => {
    const sorted = [...pivots].sort((a, b) => a - b);
    const groups: number[][] = [];
    for (const p of sorted) {
      const g = groups[groups.length - 1];
      if (g && Math.abs(p - g[g.length - 1]) <= tol) g.push(p);
      else groups.push([p]);
    }
    return groups.map((g) => ({
      price: g.reduce((a, b) => a + b, 0) / g.length,
      kind,
      touches: g.length,
    }));
  };

  const levels = [
    ...cluster(pivotsLow, "support"),
    ...cluster(pivotsHigh, "resistance"),
  ];

  // Keep the strongest levels nearest the current price.
  return levels
    .sort(
      (a, b) =>
        b.touches - a.touches ||
        Math.abs(a.price - last) - Math.abs(b.price - last),
    )
    .slice(0, maxLevels)
    .sort((a, b) => b.price - a.price);
}

/** Pearson correlation of two equal-length series. null if undefined. */
export function correlation(a: number[], b: number[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n < 2) return null;
  const xa = a.slice(-n);
  const xb = b.slice(-n);
  const ma = xa.reduce((s, v) => s + v, 0) / n;
  const mb = xb.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    const va = xa[i] - ma;
    const vb = xb[i] - mb;
    num += va * vb;
    da += va * va;
    db += vb * vb;
  }
  const den = Math.sqrt(da * db);
  return den === 0 ? null : num / den;
}
