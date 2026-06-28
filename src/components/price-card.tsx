"use client";

import { useEffect } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { GoldSnapshot } from "@/lib/gold";
import { cn, formatPct } from "@/lib/utils";

function AnimatedPrice({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const spring = useSpring(mv, { stiffness: 90, damping: 18, mass: 0.6 });
  const text = useTransform(spring, (v) =>
    v.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  );

  useEffect(() => {
    if (reduce) {
      mv.jump(value);
    } else {
      mv.set(value);
    }
  }, [value, mv, reduce]);

  return <motion.span className="tabular">{text}</motion.span>;
}

export function PriceCard({ snapshot }: { snapshot: GoldSnapshot }) {
  const up = snapshot.change >= 0;

  return (
    <section className="glass relative overflow-hidden rounded-3xl p-6">
      <div className="absolute -right-10 -top-10 size-40 rounded-full bg-gold/10 blur-3xl" />

      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
          Spot · per troy oz
        </p>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
            snapshot.source === "live"
              ? "bg-pos/10 text-pos"
              : "bg-gold/10 text-gold",
          )}
        >
          {snapshot.source === "live" ? "Live" : "Simulated"}
        </span>
      </div>

      <div className="mt-3 flex items-end gap-1">
        <span className="pb-1 text-2xl font-medium text-muted">$</span>
        <span className="gold-text text-[clamp(2.25rem,12vw,3rem)] font-semibold leading-none tracking-tight">
          <AnimatedPrice value={snapshot.price} />
        </span>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold",
            up ? "bg-pos/10 text-pos" : "bg-neg/10 text-neg",
          )}
        >
          {up ? (
            <ArrowUpRight className="size-4" />
          ) : (
            <ArrowDownRight className="size-4" />
          )}
          <span className="tabular">{formatPct(snapshot.changePct)}</span>
        </span>
        <span className="tabular text-sm text-muted">
          {up ? "+" : ""}
          {snapshot.change.toFixed(2)} · {snapshot.timeframe}
        </span>
      </div>
    </section>
  );
}
