import { NextResponse } from "next/server";
import { getMacroSnapshot } from "@/lib/macro";

// Macro series are daily; cache for 30 min.
export const revalidate = 1800;

export async function GET() {
  const snapshot = await getMacroSnapshot();
  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
