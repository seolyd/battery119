import { TabBar } from "@/components/TabBar";
import { TrafficBeacon } from "@/components/TrafficBeacon";
import { PageViewBeacon } from "@/components/PageViewBeacon";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      {children}
      <TabBar />
      <TrafficBeacon />
      <PageViewBeacon />
    </div>
  );
}
