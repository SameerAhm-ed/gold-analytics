// Next.js instrumentation — runs once when the server starts.
//
// We use it to run an OPTIONAL in-process scheduler that evaluates alerts and
// sends push notifications on an interval — so background push works with NO
// external cron on any always-on Node host (VPS, container, Render, Railway,
// `next start`, or `next dev`).
//
// Controlled by PUSH_CHECK_INTERVAL_SECONDS (default 120; set 0 to disable, e.g.
// when you rely on an external cron / Vercel Cron instead). It is a no-op on the
// Edge runtime and harmless on serverless (where timers don't persist — use the
// /api/push/check cron there instead).

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const seconds = Number(process.env.PUSH_CHECK_INTERVAL_SECONDS ?? 120);
  if (!Number.isFinite(seconds) || seconds <= 0) return; // disabled

  // Guard against double-scheduling (e.g. HMR re-runs in dev).
  const g = globalThis as typeof globalThis & {
    __aurumPushTimer?: ReturnType<typeof setInterval>;
  };
  if (g.__aurumPushTimer) return;

  // Relative import keeps resolution bulletproof at instrumentation load time.
  const { runAlertCheck } = await import("./lib/push-check");

  g.__aurumPushTimer = setInterval(async () => {
    try {
      const { sent } = await runAlertCheck();
      if (sent > 0) console.log(`[aurum] push scheduler sent ${sent} notification(s)`);
    } catch (err) {
      console.error("[aurum] push scheduler error:", err);
    }
  }, seconds * 1000);

  // Don't keep the process alive solely for this timer.
  g.__aurumPushTimer.unref?.();
  console.log(`[aurum] in-process push scheduler started (every ${seconds}s)`);
}
