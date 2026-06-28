import { NextRequest, NextResponse } from "next/server";
import { getGoldSnapshot, TIMEFRAMES, type Timeframe } from "@/lib/gold";

// Cache for 120s — matches the provider cache and keeps us under the Twelve
// Data free tier (~720 calls/day worst case).
export const revalidate = 120;

export async function GET(req: NextRequest) {
  const tfParam = req.nextUrl.searchParams.get("tf") as Timeframe | null;
  const timeframe: Timeframe =
    tfParam && TIMEFRAMES.includes(tfParam) ? tfParam : "1M";

  const snapshot = await getGoldSnapshot(timeframe);
  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
    },
  });
}
