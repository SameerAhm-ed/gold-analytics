"use client";

import { motion } from "framer-motion";
import { CandlestickChart, Compass, Calculator, CalendarClock, Bell } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tab = "markets" | "macro" | "risk" | "alerts" | "events";

export const NAV_ITEMS: { id: Tab; label: string; icon: typeof Compass }[] = [
  { id: "markets", label: "Markets", icon: CandlestickChart },
  { id: "macro", label: "Macro", icon: Compass },
  { id: "risk", label: "Risk", icon: Calculator },
  { id: "alerts", label: "Alerts", icon: Bell },
  { id: "events", label: "Events", icon: CalendarClock },
];

export function BottomNav({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
}) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md px-5 pt-2 [padding-bottom:max(1.25rem,env(safe-area-inset-bottom))]">
      <div className="glass flex items-center justify-around rounded-2xl px-2 py-2 shadow-2xl">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = id === active;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className="relative flex flex-1 flex-col items-center gap-1 px-1 py-1.5"
            >
              {isActive && (
                <motion.span
                  layoutId="nav-glow"
                  className="absolute inset-0 rounded-xl bg-gold/10"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <Icon
                className={cn(
                  "relative z-10 size-5 transition-colors",
                  isActive ? "text-gold" : "text-muted",
                )}
              />
              <span
                className={cn(
                  "relative z-10 text-[10px] font-medium transition-colors",
                  isActive ? "text-gold" : "text-muted",
                )}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
