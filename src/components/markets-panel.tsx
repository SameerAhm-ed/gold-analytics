"use client";

import type { GoldSnapshot, Timeframe } from "@/lib/gold";
import { PriceCard } from "./price-card";
import { PriceChart } from "./price-chart";
import { TimeframeToggle } from "./timeframe-toggle";
import { StatTiles } from "./stat-tiles";
import { TechnicalsStrip } from "./technicals-strip";

export function MarketsPanel({
  snapshot,
  timeframe,
  onTimeframe,
  loading,
}: {
  snapshot: GoldSnapshot;
  timeframe: Timeframe;
  onTimeframe: (tf: Timeframe) => void;
  loading: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      <PriceCard snapshot={snapshot} />
      <div className="flex flex-col gap-3">
        <PriceChart snapshot={snapshot} loading={loading} />
        <TimeframeToggle value={timeframe} onChange={onTimeframe} />
      </div>
      <TechnicalsStrip snapshot={snapshot} />
      <StatTiles snapshot={snapshot} />
    </div>
  );
}
