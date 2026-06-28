// FRED (St. Louis Fed) provider — daily macro series that drive gold.
// Server-side only. Free, effectively unlimited. Returns null on failure.

export interface FredObs {
  t: number;
  v: number;
}

// Series IDs:
//  DFII10    = 10-Yr Treasury Inflation-Indexed (real) yield, % — gold's main driver
//  DTWEXBGS  = Nominal Broad US Dollar Index — the dollar side of the trade
export type FredSeries = "DFII10" | "DTWEXBGS";

export async function fetchFredSeries(
  series: FredSeries,
  observations = 90,
): Promise<FredObs[] | null> {
  const key = process.env.FRED_API_KEY;
  if (!key) return null;

  const url =
    `https://api.stlouisfed.org/fred/series/observations` +
    `?series_id=${series}&api_key=${key}&file_type=json` +
    `&sort_order=desc&limit=${observations}`;

  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      observations?: { date: string; value: string }[];
    };
    if (!data.observations?.length) return null;

    return data.observations
      .filter((o) => o.value !== "." && o.value !== "")
      .map((o) => ({ t: new Date(o.date).getTime(), v: parseFloat(o.value) }))
      .reverse(); // oldest-first
  } catch {
    return null;
  }
}
