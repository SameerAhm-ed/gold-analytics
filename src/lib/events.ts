// Event Radar — high-impact US macro events that move gold.
//
// Sourced from official calendars (FOMC: federalreserve.gov; CPI: bls.gov;
// NFP/Employment: first Friday rule, bls.gov). FOMC + the confirmed CPI print
// are exact; NFP first-Fridays are rule-derived; later CPI prints are flagged
// approximate. Times are decision/release time in ET, stored as UTC.

export type EventKind = "FOMC" | "CPI" | "NFP";

export interface MacroEvent {
  kind: EventKind;
  title: string;
  /** ISO UTC */
  at: string;
  impact: "high" | "medium";
  note: string;
  /** date not yet officially confirmed */
  approx?: boolean;
}

// Curated for the remainder of 2026. Decision/release times in ET → UTC
// (EDT = UTC-4 through Nov 1, EST = UTC-5 after).
const EVENTS_2026: MacroEvent[] = [
  // FOMC decision days (2nd day, 14:00 ET) — federalreserve.gov
  { kind: "FOMC", title: "FOMC Rate Decision", at: "2026-07-29T18:00:00Z", impact: "high", note: "Statement 14:00 ET + press conference" },
  { kind: "FOMC", title: "FOMC Rate Decision (SEP)", at: "2026-09-16T18:00:00Z", impact: "high", note: "Includes dot plot / projections" },
  { kind: "FOMC", title: "FOMC Rate Decision", at: "2026-10-28T18:00:00Z", impact: "high", note: "Statement 14:00 ET + press conference" },
  { kind: "FOMC", title: "FOMC Rate Decision (SEP)", at: "2026-12-09T19:00:00Z", impact: "high", note: "Includes dot plot / projections" },

  // CPI (8:30 ET) — bls.gov
  { kind: "CPI", title: "CPI Inflation Report", at: "2026-07-14T12:30:00Z", impact: "high", note: "June CPI — confirmed by BLS" },
  { kind: "CPI", title: "CPI Inflation Report", at: "2026-08-12T12:30:00Z", impact: "high", note: "July CPI — date approximate", approx: true },
  { kind: "CPI", title: "CPI Inflation Report", at: "2026-09-11T12:30:00Z", impact: "high", note: "Aug CPI — date approximate", approx: true },
  { kind: "CPI", title: "CPI Inflation Report", at: "2026-10-13T12:30:00Z", impact: "high", note: "Sep CPI — date approximate", approx: true },

  // Employment / Non-Farm Payrolls (first Friday, 8:30 ET) — bls.gov
  { kind: "NFP", title: "Employment Report (NFP)", at: "2026-07-03T12:30:00Z", impact: "high", note: "First Friday payrolls" },
  { kind: "NFP", title: "Employment Report (NFP)", at: "2026-08-07T12:30:00Z", impact: "high", note: "First Friday payrolls" },
  { kind: "NFP", title: "Employment Report (NFP)", at: "2026-09-04T12:30:00Z", impact: "high", note: "First Friday payrolls" },
  { kind: "NFP", title: "Employment Report (NFP)", at: "2026-10-02T12:30:00Z", impact: "high", note: "First Friday payrolls" },
  { kind: "NFP", title: "Employment Report (NFP)", at: "2026-11-06T13:30:00Z", impact: "high", note: "First Friday payrolls" },
  { kind: "NFP", title: "Employment Report (NFP)", at: "2026-12-04T13:30:00Z", impact: "high", note: "First Friday payrolls" },
];

/** Upcoming events (after now), soonest first. */
export function upcomingEvents(limit = 8): MacroEvent[] {
  const now = Date.now();
  return EVENTS_2026.filter((e) => new Date(e.at).getTime() > now)
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
    .slice(0, limit);
}
