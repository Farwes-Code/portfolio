"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";

// Where each column starts in the scrubbed timeline: they rise out of step.
const OFFSETS = [0.22, 0, 0.42, 0.1, 0.32];

/**
 * Pins its children for one extra screen of scroll while five tall panels rise
 * from below, out of step, and cover them: a pixel-block wipe into the next section.
 */
export function Curtain({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const cols = el.querySelectorAll<HTMLElement>("[data-col]");
      const fade = el.querySelectorAll<HTMLElement>("[data-curtain-fade]");
      gsap.set(cols, { yPercent: 70 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.5 },
      });
      cols.forEach((c, i) => tl.to(c, { yPercent: -42, duration: 1 }, OFFSETS[i]));
      tl.to(fade, { opacity: 0, duration: 0.5 }, 0.15);
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative h-[165svh]">
      <div className="sticky top-0 h-[100svh] min-h-[640px] overflow-hidden">
        {children}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 grid grid-cols-5">
          {OFFSETS.map((_, i) => (
            <div key={i} className="relative">
              <div
                data-col
                style={{ transform: "translateY(70%)" }}
                className="absolute inset-x-0 top-0 h-[150%] border-x border-white/[0.04] bg-[linear-gradient(to_bottom,#4b4b55_0%,#27272c_9%,#0b0b0c_22%,#000_30%)] motion-reduce:hidden"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
