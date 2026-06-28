// Risk Desk math — position sizing and volatility-based stops.
// Gold (XAU/USD) is quoted per troy ounce; 1 standard lot = 100 oz, so $1
// move in price = $100 per lot. We expose results in both ounces and lots.

export const OZ_PER_LOT = 100;

export interface PositionInput {
  /** Account equity in USD */
  account: number;
  /** Risk per trade as a percent of account (pros use 0.5-2%) */
  riskPct: number;
  /** Planned entry price (USD/oz) */
  entry: number;
  /** Planned stop price (USD/oz) */
  stop: number;
}

export interface PositionResult {
  /** Dollars at risk if stopped out */
  riskAmount: number;
  /** Stop distance in price units (USD/oz) */
  stopDistance: number;
  /** Position size in troy ounces */
  ounces: number;
  /** Position size in standard lots (100 oz) */
  lots: number;
  /** Notional exposure in USD */
  notional: number;
  /** Direction implied by entry vs stop */
  direction: "long" | "short";
  valid: boolean;
}

export function positionSize(input: PositionInput): PositionResult {
  const { account, riskPct, entry, stop } = input;
  const riskAmount = (account * riskPct) / 100;
  const stopDistance = Math.abs(entry - stop);
  const direction: PositionResult["direction"] =
    entry >= stop ? "long" : "short";
  const valid =
    account > 0 && riskPct > 0 && entry > 0 && stop > 0 && stopDistance > 0;

  const ounces = valid ? riskAmount / stopDistance : 0;
  return {
    riskAmount,
    stopDistance,
    ounces,
    lots: ounces / OZ_PER_LOT,
    notional: ounces * entry,
    direction,
    valid,
  };
}

/**
 * Suggest a stop from volatility: entry -/+ (ATR * multiple). Long stops sit
 * below entry, short stops above. 1.5-2x ATR is a common gold setting.
 */
export function atrStop(
  entry: number,
  atrValue: number,
  multiple: number,
  direction: "long" | "short",
): number {
  const offset = atrValue * multiple;
  return direction === "long" ? entry - offset : entry + offset;
}

/** Reward:risk given entry, stop and target. */
export function rewardRisk(
  entry: number,
  stop: number,
  target: number,
): number | null {
  const risk = Math.abs(entry - stop);
  const reward = Math.abs(target - entry);
  return risk === 0 ? null : reward / risk;
}
