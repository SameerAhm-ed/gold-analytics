"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from "recharts";
import type { GoldSnapshot } from "@/lib/gold";
import { cn, formatUSD } from "@/lib/utils";

interface TooltipPayload {
  active?: boolean;
  payload?: { payload: { t: number; p: number } }[];
}

function ChartTooltip({ active, payload }: TooltipPayload) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const date = new Date(point.t);
  return (
    <div className="glass rounded-xl px-3 py-2 shadow-xl">
      <p className="tabular text-sm font-semibold text-foreground">
        {formatUSD(point.p)}
      </p>
      <p className="text-[10px] text-muted">
        {date.toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}
      </p>
    </div>
  );
}

export function PriceChart({
  snapshot,
  loading,
}: {
  snapshot: GoldSnapshot;
  loading: boolean;
}) {
  const up = snapshot.change >= 0;
  const stroke = up ? "var(--gold)" : "var(--neg)";
  const lo = snapshot.low - (snapshot.high - snapshot.low) * 0.08;
  const hi = snapshot.high + (snapshot.high - snapshot.low) * 0.08;

  return (
    <div
      className={cn(
        "relative h-[220px] w-full transition-opacity duration-300",
        loading && "opacity-40",
      )}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={snapshot.series}
          margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
        >
          <defs>
            <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.35} />
              <stop offset="100%" stopColor={stroke} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis domain={[lo, hi]} hide />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="p"
            stroke={stroke}
            strokeWidth={2}
            fill="url(#goldFill)"
            isAnimationActive
            animationDuration={600}
            dot={false}
            activeDot={{
              r: 4,
              fill: stroke,
              stroke: "var(--background)",
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>

      {loading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="size-6 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
        </div>
      )}
    </div>
  );
}
