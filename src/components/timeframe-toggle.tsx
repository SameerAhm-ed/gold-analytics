"use client";

import { motion } from "framer-motion";
import { TIMEFRAMES, type Timeframe } from "@/lib/gold";
import { cn } from "@/lib/utils";

const LABELS: Record<Timeframe, string> = {
  "1D": "1D",
  "1W": "1W",
  "1M": "1M",
  "1Y": "1Y",
  ALL: "All",
};

export function TimeframeToggle({
  value,
  onChange,
}: {
  value: Timeframe;
  onChange: (tf: Timeframe) => void;
}) {
  return (
    <div className="glass flex items-center gap-1 rounded-2xl p-1">
      {TIMEFRAMES.map((tf) => {
        const active = tf === value;
        return (
          <button
            key={tf}
            type="button"
            onClick={() => onChange(tf)}
            className={cn(
              "relative flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
              active ? "text-background" : "text-muted hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="tf-pill"
                className="absolute inset-0 rounded-xl bg-gradient-to-b from-gold-bright to-gold"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative z-10">{LABELS[tf]}</span>
          </button>
        );
      })}
    </div>
  );
}
