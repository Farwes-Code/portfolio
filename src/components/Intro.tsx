"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { Monogram } from "./Navbar";

/**
 * Splash shown on a full page load: a large monogram on black that pops in,
 * holds for a beat, then the whole layer fades away to reveal the page.
 * It is part of the server HTML, so the page never flashes before it.
 */
export function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = root.current;
    const logo = mark.current;
    if (!el || !logo) return;
    const finish = () => setDone(true);
    if (prefersReducedMotion()) {
      const tw = gsap.to(el, { opacity: 0, duration: 0.2, delay: 0.2, onComplete: finish });
      return () => void tw.kill();
    }
    const tl = gsap
      .timeline({ onComplete: finish })
      .fromTo(logo, { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" })
      .to(logo, { scale: 1.06, opacity: 0, duration: 0.35, ease: "power2.in" }, "+=0.35")
      .to(el, { opacity: 0, duration: 0.3, ease: "power1.out" }, "-=0.1");
    return () => void tl.kill();
  }, []);

  if (done) return null;
  return (
    <div ref={root} aria-hidden className="fixed inset-0 z-[9998] flex items-center justify-center bg-black">
      <div ref={mark} className="text-white opacity-0">
        <Monogram className="h-24 w-40 md:h-32 md:w-52" />
      </div>
    </div>
  );
}
