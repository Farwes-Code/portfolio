"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion";

const LenisContext = createContext<React.RefObject<Lenis | null> | null>(null);
export const useLenis = () => useContext(LenisContext);

/** Re-measure in a few staggered passes as fonts, images and canvases settle. */
export function remeasure(lenis?: Lenis | null) {
  [0, 120, 400, 1000].forEach((ms) =>
    setTimeout(() => {
      ScrollTrigger.refresh();
      lenis?.resize();
    }, ms),
  );
}

export default function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();

  // One animation loop: Lenis is driven off GSAP's ticker and feeds ScrollTrigger.
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: false,
      lerp: prefersReducedMotion() ? 1 : 0.1,
      smoothWheel: !prefersReducedMotion(),
    });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    document.fonts?.ready.then(() => remeasure(lenis));
    window.addEventListener("load", () => remeasure(lenis), { once: true });

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // On route change: jump to the top (or the hash target) and re-measure.
  useEffect(() => {
    const lenis = lenisRef.current;
    const hash = window.location.hash;
    if (hash) {
      setTimeout(() => {
        const el = document.querySelector(hash);
        if (el) lenis?.scrollTo(el as HTMLElement, { offset: -40, duration: 1.4 });
      }, 450);
    } else {
      lenis?.scrollTo(0, { immediate: true });
    }
    remeasure(lenis);
  }, [pathname]);

  return <LenisContext.Provider value={lenisRef}>{children}</LenisContext.Provider>;
}
