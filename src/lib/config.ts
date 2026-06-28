// Central app configuration — the single place to brand and tune the product.
//
// Every value is env-overridable with a sensible default, so anyone can clone
// this, set their own keys + a few NEXT_PUBLIC_* vars, and run their own
// instance (e.g. rebrand it, or point it at a different metal) without touching
// code. NEXT_PUBLIC_* vars are available on both server and client.

function str(v: string | undefined, fallback: string) {
  const t = v?.trim();
  return t && t.length ? t : fallback;
}

function num(v: string | undefined, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const config = {
  /** Product name shown in the header, title bar and PWA manifest. */
  appName: str(process.env.NEXT_PUBLIC_APP_NAME, "Aurum"),
  /** Asset display name, e.g. "Gold", "Silver". */
  assetName: str(process.env.NEXT_PUBLIC_ASSET_NAME, "Gold"),
  /** Twelve Data symbol used for live candles + shown in the header. */
  symbol: str(process.env.NEXT_PUBLIC_ASSET_SYMBOL, "XAU/USD"),
  /** How often the client refreshes the live price (seconds). */
  pricePollMs: num(process.env.NEXT_PUBLIC_PRICE_POLL_SECONDS, 120) * 1000,
  /** How often the client refreshes macro data (seconds). */
  macroPollMs: num(process.env.NEXT_PUBLIC_MACRO_POLL_SECONDS, 900) * 1000,
} as const;

/** Header tagline, e.g. "Gold Trader's Edge". */
export const headline = `${config.assetName} Trader's Edge`;
