import { getGoldSnapshot } from "@/lib/gold";
import { getMacroSnapshot } from "@/lib/macro";
import { upcomingEvents } from "@/lib/events";
import { Dashboard } from "@/components/dashboard";

export default async function Home() {
  // Server-rendered initial data for an instant, no-spinner first paint.
  const [initial, macroInitial] = await Promise.all([
    getGoldSnapshot("1M"),
    getMacroSnapshot(),
  ]);
  const events = upcomingEvents(8);

  return <Dashboard initial={initial} macroInitial={macroInitial} events={events} />;
}
