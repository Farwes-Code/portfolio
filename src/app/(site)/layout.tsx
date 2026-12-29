import Navbar from "@/components/Navbar";
import SmoothScroll from "@/components/SmoothScroll";
import { TransitionProvider } from "@/components/Transition";
import { QualityMarker } from "@/components/QualityMarker";
import { Cursor } from "@/components/Cursor";
import { Intro } from "@/components/Intro";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SmoothScroll>
      <TransitionProvider>
        <QualityMarker />
        <Navbar />
        <main className="relative">{children}</main>
        <Cursor />
        <Intro />
      </TransitionProvider>
    </SmoothScroll>
  );
}
