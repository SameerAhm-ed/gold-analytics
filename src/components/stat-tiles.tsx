import type { GoldSnapshot } from "@/lib/gold";
import { formatUSD } from "@/lib/utils";

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-2xl px-4 py-3">
      <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
        {label}
      </p>
      <p className="tabular mt-1 text-base font-semibold">{value}</p>
    </div>
  );
}

export function StatTiles({ snapshot }: { snapshot: GoldSnapshot }) {
  const range = snapshot.high - snapshot.low;
  return (
    <section className="grid grid-cols-2 gap-3">
      <Tile label={`${snapshot.timeframe} High`} value={formatUSD(snapshot.high)} />
      <Tile label={`${snapshot.timeframe} Low`} value={formatUSD(snapshot.low)} />
      <Tile label="Range" value={formatUSD(range)} />
      <Tile label="Change" value={formatUSD(snapshot.change)} />
    </section>
  );
}
