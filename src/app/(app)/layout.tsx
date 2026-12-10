import { TabBar } from "@/components/TabBar";
import { TrafficBeacon } from "@/components/TrafficBeacon";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      {children}
      <TabBar />
      <TrafficBeacon />
    </div>
  );
}
