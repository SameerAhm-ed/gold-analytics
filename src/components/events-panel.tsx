"use client";

import { useEffect, useState } from "react";
import { Landmark, Receipt, Briefcase } from "lucide-react";
import type { EventKind, MacroEvent } from "@/lib/events";
import { cn } from "@/lib/utils";

const ICON: Record<EventKind, typeof Landmark> = {
  FOMC: Landmark,
  CPI: Receipt,
  NFP: Briefcase,
};

function countdown(at: string): string {
  const ms = new Date(at).getTime() - Date.now();
  if (ms <= 0) return "now";
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function EventRow({ event }: { event: MacroEvent }) {
  const Icon = ICON[event.kind];
  const date = new Date(event.at);
  return (
    <div className="glass flex items-center gap-3 rounded-2xl p-3.5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold/10">
        <Icon className="size-5 text-gold" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold">{event.title}</p>
          {event.approx && (
            <span className="rounded-full bg-muted/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-muted">
              approx
            </span>
          )}
        </div>
        <p className="truncate text-[11px] text-muted">
          {date.toLocaleString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}{" "}
          · {event.note}
        </p>
      </div>
      <span
        className={cn(
          "tabular shrink-0 rounded-lg px-2 py-1 text-xs font-semibold",
          "bg-surface-2 text-gold",
        )}
      >
        {countdown(event.at)}
      </span>
    </div>
  );
}

export function EventsPanel({ events }: { events: MacroEvent[] }) {
  // Re-render every minute so countdowns tick.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Event Radar</p>
        <h2 className="text-lg font-semibold tracking-tight">High-impact gold catalysts</h2>
      </div>
      <p className="rounded-2xl bg-gold/5 px-4 py-3 text-[12px] leading-relaxed text-muted">
        These prints routinely spike gold. Tighten risk or stand aside into them —
        thin liquidity + surprise data = violent moves.
      </p>
      <div className="flex flex-col gap-2.5">
        {events.length ? (
          events.map((e) => <EventRow key={`${e.kind}-${e.at}`} event={e} />)
        ) : (
          <p className="py-8 text-center text-sm text-muted">No upcoming events scheduled.</p>
        )}
      </div>
    </div>
  );
}
