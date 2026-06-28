<div align="center">

# 🥇 Aurum — Gold Trader's Edge

**A premium, mobile-first decision-support PWA for gold traders.**
Live price + technicals, a macro cockpit that reads the dollar & real yields,
a risk/position-size desk, an economic-event radar, and configurable price &
macro alerts delivered as real push notifications — even when the app is closed.

_Not a broker. Not an exchange. It never touches your money — it helps you make better decisions._

`Next.js 16` · `React 19` · `TypeScript` · `Tailwind v4` · `Framer Motion` · `Recharts` · `Web Push (PWA)`

</div>

---

## Table of contents

- [Screenshots](#screenshots)
- [What it is & who it's for](#what-it-is--who-its-for)
- [Feature tour](#feature-tour)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Configuration (every env var)](#configuration-every-env-var)
- [Getting the free API keys](#getting-the-free-api-keys)
- [Using the app — every tab explained](#using-the-app--every-tab-explained)
- [Install as an app (PWA)](#install-as-an-app-pwa)
- [Alerts & push notifications — how they work](#alerts--push-notifications--how-they-work)
- [Staying inside the free API limits](#staying-inside-the-free-api-limits)
- [Deploying to production](#deploying-to-production)
- [Architecture & project structure](#architecture--project-structure)
- [Make it yours (rebrand / other metals)](#make-it-yours-rebrand--other-metals)
- [Disclaimer](#disclaimer)

---

## Screenshots

<table>
  <tr>
    <td align="center" width="33%"><b>📈 Markets</b><br/><sub>Live price · chart · technicals</sub><br/><img src="docs/screenshots/markets.png" alt="Markets tab" width="240"/></td>
    <td align="center" width="33%"><b>🧭 Macro Cockpit</b><br/><sub>Dollar &amp; real-yield bias</sub><br/><img src="docs/screenshots/macro.png" alt="Macro Cockpit tab" width="240"/></td>
    <td align="center" width="33%"><b>🧮 Risk Desk</b><br/><sub>Position size &amp; ATR stops</sub><br/><img src="docs/screenshots/risk.png" alt="Risk Desk tab" width="240"/></td>
  </tr>
  <tr>
    <td align="center"><b>🔔 Alerts + Push</b><br/><sub>Notify even when closed</sub><br/><img src="docs/screenshots/alerts.png" alt="Alerts tab" width="240"/></td>
    <td align="center"><b>📅 Event Radar</b><br/><sub>FOMC · CPI · NFP countdowns</sub><br/><img src="docs/screenshots/events.png" alt="Event Radar tab" width="240"/></td>
    <td align="center"><sub>Dark, obsidian + gold theme.<br/>Mobile-first, installable PWA.<br/>Live data shown.</sub></td>
  </tr>
</table>

> Regenerate anytime with `npm run dev` running, then `node scripts/screenshots.mjs`.

---

## What it is & who it's for

Most "gold price" apps are a number and a chart. **Aurum** is built around the
questions an actual gold trader asks every morning:

- _Where is price, and what do the technicals say?_ → **Markets**
- _Is the macro backdrop helping or hurting gold right now?_ → **Macro Cockpit**
- _If I take this trade, how big should it be and where's my stop?_ → **Risk Desk**
- _When's the next event that could blow up my position?_ → **Event Radar**
- _Tell me the moment price/RSI/macro hits my level._ → **Alerts + Push**

It runs entirely on **free data** (or a built-in realistic simulation with no
keys at all), is **mobile-first and installable** as a PWA, and is **fully
configurable via environment variables** so anyone can clone it, brand it, and
run their own instance.

**Great for:** day/swing gold traders, a finance-product portfolio piece, or a
starting point for any precious-metals dashboard.

---

## Feature tour

| Area | What you get |
|------|--------------|
| **Markets** | Live spot price with animated ticker, interactive area chart (1D/1W/1M/1Y/All), and a technicals strip: **RSI(14)**, **ATR(14)**, **50/200 MA trend**, and auto-detected **support/resistance** levels. |
| **Macro Cockpit** | The "holy trinity" of gold: price vs the **US dollar index** vs **10-year real yields** (live from FRED). Distills them into a plain-English **Macro Bias** (Tailwind / Headwind / Neutral) with reasons, plus the rolling **gold↔real-yield correlation** meter. |
| **Risk Desk** | A position-size + stop calculator. Enter account, risk %, entry & stop → get size in **ounces and lots**, notional exposure, and **reward:risk**. One-tap **ATR-based stop** suggestion (1×/1.5×/2×). Pure math, no execution. |
| **Alerts** | Create alerts on **price above/below**, **% move**, **RSI overbought/oversold**, or **macro bias flips**. They evaluate against data already on screen — **zero extra API calls**. |
| **Event Radar** | Countdown to high-impact catalysts — **FOMC**, **CPI**, **NFP** — that routinely spike gold, with impact notes. |
| **Push notifications** | Real **Web Push (VAPID)** — get pinged on your device **even when the app is closed**. |
| **PWA** | Installable, offline-capable (caches the app shell + last-known prices), app-like bottom nav, safe-area aware, works on every screen size. |

---

## Tech stack

- **Framework:** Next.js 16 (App Router, Route Handlers, Turbopack) + React 19
- **Language:** TypeScript (strict)
- **Styling:** Tailwind CSS v4, custom obsidian + gold theme
- **Motion:** Framer Motion
- **Charts:** Recharts
- **Icons:** lucide-react
- **Push:** Web Push API + `web-push` (VAPID), service worker
- **Data:** [Twelve Data](https://twelvedata.com) (price) · [FRED](https://fred.stlouisfed.org) (macro)

No database required for the core app. (Push subscriptions use a small file
store by default — see [Deploying](#deploying-to-production).)

---

## Quick start

> **Prerequisites:** Node.js **20+** and npm.

```bash
# 1. Install dependencies
npm install

# 2. (Optional) add API keys for live data
cp .env.example .env.local
#   …then edit .env.local. With NO keys, the app runs on a realistic simulated feed.

# 3. Run the dev server
npm run dev
#   → open http://localhost:3000

# 4. Production build
npm run build && npm run start
```

That's it. The app works immediately with zero configuration — keys just upgrade
it from "simulated" to "live".

---

## Configuration (every env var)

All variables are **optional** and live in `.env.local` (copy from `.env.example`).
`NEXT_PUBLIC_*` values are available to the browser; the rest are server-only.

| Variable | Default | Purpose |
|----------|---------|---------|
| `TWELVE_DATA_API_KEY` | — | Live gold candles. Without it → simulated price feed. |
| `FRED_API_KEY` | — | Live real yields + dollar index. Without it → simulated macro. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | — | Web Push public key (browser subscribes with it). |
| `VAPID_PRIVATE_KEY` | — | Web Push private key (server signs pushes). Server-only. |
| `VAPID_SUBJECT` | `mailto:admin@example.com` | Contact URI required by the push spec. |
| `PUSH_CHECK_INTERVAL_SECONDS` | `120` | In-process background-push scheduler interval. `0` disables it (use an external cron instead). |
| `NEXT_PUBLIC_APP_NAME` | `Aurum` | Product name (header, title, PWA). |
| `NEXT_PUBLIC_ASSET_NAME` | `Gold` | Asset display name. |
| `NEXT_PUBLIC_ASSET_SYMBOL` | `XAU/USD` | Twelve Data symbol (try `XAG/USD`, `XPT/USD`). |
| `NEXT_PUBLIC_PRICE_POLL_SECONDS` | `120` | Client price-refresh interval. |
| `NEXT_PUBLIC_MACRO_POLL_SECONDS` | `900` | Client macro-refresh interval. |

**Generate VAPID keys** (one-time):

```bash
node -e "console.log(require('web-push').generateVAPIDKeys())"
```

Paste the `publicKey` into `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `privateKey` into `VAPID_PRIVATE_KEY`.

---

## Getting the free API keys

Both are free and take ~2 minutes:

1. **Twelve Data** — sign up at <https://twelvedata.com/>, copy the API key from
   your dashboard. Free tier: **800 requests/day, 8/min** (plenty for one user —
   see [API limits](#staying-inside-the-free-api-limits)).
2. **FRED** — request a key at
   <https://fredaccount.stlouisfed.org/apikeys>. Effectively unlimited.

Add them to `.env.local` and restart the dev server. The price card's badge
flips from **Simulated** to **Live**.

---

## Using the app — every tab explained

The app is a single screen with a bottom navigation bar: **Markets · Macro · Risk · Alerts · Events**.

### 📈 Markets
- **Price card:** current spot (animated), the timeframe change %, and a Live/Simulated badge.
- **Chart:** tap the timeframe pills (**1D / 1W / 1M / 1Y / All**) to redraw; the line turns **green when up, red when down**. Tap/drag the chart for a value+time tooltip.
- **Technicals strip:**
  - **RSI(14)** — momentum; ≥70 overbought, ≤30 oversold.
  - **ATR(14)** — average true range, i.e. typical volatility in $/oz.
  - **Trend** — 50 vs 200 MA (or price vs 50 MA on shorter ranges).
  - **Key levels** — auto-detected support (green) and resistance (red).

### 🧭 Macro Cockpit
- **Macro Bias gauge:** the headline read — **Tailwind / Headwind / Neutral** for gold, with a ±2 score and the reasons behind it.
- **Driver cards:** **10Y Real Yield** and **Dollar Index**, each with a sparkline, trend badge, and 2-week change. (Falling yields/dollar = supportive for gold.)
- **Correlation meter:** rolling gold↔real-yield correlation (a strong inverse ~ −0.8 is "normal"; near zero or positive is a "watch out").

### 🧮 Risk Desk
1. Pick **Long/Short**.
2. Enter **Account**, **Risk per trade %**, **Entry**, **Stop** (or tap **Set stop** to derive one from ATR × 1/1.5/2).
3. Optionally add a **Target** for reward:risk.
4. Read the result: **position size in ounces and lots**, dollar risk, stop distance, notional exposure, and **R:R**.

> A gold standard lot = 100 oz, so a $1/oz move ≈ $100 per lot.

### 🔔 Alerts
- **Alert notifications** master switch at the top — flip it off to **mute every ping** (in-app + OS) instantly, without deleting alerts or unsubscribing. Always visible.
- The push card is **state-aware**: it shows *Enable push*, *Push on / Turn off*, an *unsupported* note, or — if you've blocked notifications — clear **how-to-unblock guidance** instead of a dead button.
- Tap **Enable push** to receive OS notifications (even when the app is closed). Every action gives **toast feedback** ("Push notifications enabled", "All alerts muted", "Alert added", "Test notification sent", etc.).
- Build an alert: choose **Above / Below / % Move / RSI OB / RSI OS / Macro**, set the value, **Add alert**. An alert that's already true fires **immediately**.
- Each alert shows **Armed / Triggered / Snoozed**; toggle, re-arm, or delete it. **Send test** fires a sample push.
- **Notification content** is specific — e.g. `Gold rises above $4,100 — now $4,112 (+0.31%)` (RSI alerts also include the RSI reading).
- **Action buttons** on each notification: **View chart** (opens the app) and **Snooze 1h** (re-arms after an hour).

### 📅 Event Radar
- A live countdown to the next **FOMC / CPI / NFP** releases with impact notes — the prints that move gold most. Dates flagged `approx` are rule-derived until officially confirmed.

---

## Install as an app (PWA)

- **Desktop (Chrome/Edge):** open the app → click the **install icon** in the address bar.
- **iOS (Safari):** Share → **Add to Home Screen**.
- **Android (Chrome):** menu → **Install app / Add to Home Screen**.

Once installed it launches full-screen with its own icon, works offline (shows
the last-known prices), and can deliver push notifications.

---

## Alerts & push notifications — how they work

Two complementary delivery paths, designed to **never waste API quota**:

1. **While the app is open** — a client-side engine evaluates your alerts against
   the price/macro data already on screen and fires an in-app toast **and** an OS
   notification. This costs **zero** extra API calls.
2. **While the app is closed** — the alert evaluator runs server-side and sends a
   real **Web Push**. It reads the *cached* price snapshot, so frequent checks
   don't burn your API limit. There are **two ways** to drive it (pick one):
   - **Built-in scheduler (no cron needed)** — on an always-on host the app runs
     an in-process timer (`src/instrumentation.ts`) every
     `PUSH_CHECK_INTERVAL_SECONDS`. Works out of the box on a VPS/container/
     Render/Railway, and even with `next start` or `next dev` locally.
   - **External scheduler** — point Vercel Cron / cron-job.org / UptimeRobot at
     `GET /api/push/check`. Best on serverless (where in-process timers don't
     persist). Set `PUSH_CHECK_INTERVAL_SECONDS=0` to avoid double work.

Alerts are **one-shot** (they fire once, then show as _Triggered_ until you
re-arm them), so you won't get spammed.

---

## Staying inside the free API limits

The app is tuned to live comfortably within **Twelve Data's free tier (800/day)**:

- The server **caches** each price request for **120 seconds**, so no matter how
  many times the client (or the push checker) asks, Twelve Data is hit **at most
  once per 120s ≈ 720 calls/day** in continuous use.
- Macro data (FRED) is **unlimited** and cached for 30 minutes.
- Alert evaluation reads on-screen/cached data — **0 extra calls**.

Want an even smaller footprint? Raise `NEXT_PUBLIC_PRICE_POLL_SECONDS`. Run out
of quota? The app **degrades gracefully** to the simulated feed — it never breaks.

---

## Deploying to production

The app deploys to any Node host. For **Vercel**:

1. Push the repo to GitHub and import it into Vercel.
2. Add the env vars from [Configuration](#configuration-every-env-var) in the
   Vercel project settings.
3. The included [`vercel.json`](./vercel.json) registers a **cron** that calls
   `/api/push/check` every 5 minutes for background push delivery.

> **Push-store note:** by default, push subscriptions are saved to a local JSON
> file (`.data/push.json`) — perfect for a long-running Node server or container.
> On **serverless** platforms (like Vercel) the filesystem is ephemeral, so for
> reliable background push there, swap the store in
> [`src/lib/push-store.ts`](./src/lib/push-store.ts) for a KV/Redis/Postgres
> backend. The interface is tiny and isolated, so it's a drop-in change. In-app
> (foreground) alerts work everywhere without this.

---

## Architecture & project structure

```
src/
├─ app/
│  ├─ layout.tsx            # PWA metadata, fonts, safe-area frame, SW registration
│  ├─ page.tsx              # Server component: fetches initial snapshots
│  ├─ manifest.ts           # PWA manifest (config-driven)
│  ├─ globals.css           # Obsidian + gold theme tokens
│  └─ api/
│     ├─ gold/route.ts      # Price snapshot (cached 120s)
│     ├─ macro/route.ts     # Macro snapshot (cached 30m)
│     └─ push/
│        ├─ subscribe/      # Store/sync/remove a push subscription
│        ├─ test/           # Send a test push
│        └─ check/          # Cron-style alert evaluator → sends pushes
├─ components/              # Dashboard + per-tab panels + UI pieces
└─ lib/
   ├─ config.ts             # Env-driven branding & tuning (single source of truth)
   ├─ gold.ts               # Price data layer (live ↔ simulated, same contract)
   ├─ macro.ts              # Macro bias + correlation engine
   ├─ indicators.ts         # RSI / ATR / SMA / S-R / correlation (pure math)
   ├─ risk.ts               # Position sizing & ATR stops (pure math)
   ├─ events.ts             # FOMC/CPI/NFP calendar
   ├─ alerts.ts             # Alert types, storage, evaluation
   ├─ use-alert-engine.ts   # Client alert engine (foreground)
   ├─ use-push.ts           # Web Push subscribe/test/sync hook
   ├─ push-server.ts        # web-push (VAPID) sender
   ├─ push-store.ts         # Subscription store (file-based; swappable)
   └─ providers/            # twelvedata.ts (price) · fred.ts (macro)
public/
├─ sw.js                    # Service worker: offline shell + push + click
└─ icons/                   # Generated PWA icons (scripts/gen-icons.mjs)
```

**Key design ideas**
- **One data seam:** `gold.ts`/`macro.ts` return an identical shape whether the
  source is live or simulated, so the entire UI is source-agnostic.
- **Pure, verifiable math:** every indicator and risk formula is a plain function
  you can unit-test or check by hand — no black boxes.
- **Config as a single source of truth:** branding, symbol, and intervals all
  flow from `lib/config.ts`.

---

## Make it yours (rebrand / other metals)

Set a few env vars — no code changes:

```bash
NEXT_PUBLIC_APP_NAME="Argentum"
NEXT_PUBLIC_ASSET_NAME="Silver"
NEXT_PUBLIC_ASSET_SYMBOL="XAG/USD"
```

The header, title, PWA manifest, and live data all follow. The macro thesis
(real yields + dollar) applies broadly across precious metals.

---

## Disclaimer

Aurum is an **educational decision-support tool**, not financial advice and not a
trading venue. It does **not** place orders, hold funds, or connect to a broker.
Position-sizing output is illustrative. Always do your own research and manage
your own risk.

---

<div align="center">
Built with Next.js, TypeScript & a lot of attention to detail.
</div>
