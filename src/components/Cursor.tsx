"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";

const SIZE = 14; // px
const IDLE_MS = 2200; // fade out after the mouse rests this long
const QUERY = "(hover: hover) and (pointer: fine)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * White dot that replaces the system cursor on mouse/trackpad devices.
 * It trails the pointer slightly, fades out when the mouse rests, and hides
 * when the pointer leaves the window.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const fine = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );

  useEffect(() => {
    const el = dot.current;
    if (!fine || !el) return;
    const root = document.documentElement;
    root.classList.add("cursor-none");
    const still = prefersReducedMotion();
    const follow = still ? 1 : 0.22;
    const half = SIZE / 2;
    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const pos = { ...target };
    let seen = false;
    let inside = true;
    let last = 0;
    let alpha = 0;
    const setX = gsap.quickSetter(el, "x", "px");
    const setY = gsap.quickSetter(el, "y", "px");

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!seen) {
        pos.x = target.x;
        pos.y = target.y;
        seen = true;
      }
      inside = true;
      last = performance.now();
    };
    const leave = () => void (inside = false);
    const down = () => gsap.to(el, { scale: 0.6, duration: 0.15, ease: "power2.out" });
    const up = () => gsap.to(el, { scale: 1, duration: 0.3, ease: "back.out(2)" });

    const tick = () => {
      pos.x += (target.x - pos.x) * follow;
      pos.y += (target.y - pos.y) * follow;
      setX(pos.x - half);
      setY(pos.y - half);
      const want = seen && inside && performance.now() - last < IDLE_MS ? 1 : 0;
      alpha += (want - alpha) * (want > alpha ? 0.25 : 0.06);
      el.style.opacity = alpha.toFixed(3);
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerleave", leave);
    gsap.ticker.add(tick);
    return () => {
      root.classList.remove("cursor-none");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", leave);
      gsap.ticker.remove(tick);
    };
  }, [fine]);

  if (!fine) return null;
  return (
    <div
      ref={dot}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[9999] rounded-full bg-white opacity-0 will-change-transform"
      style={{ width: SIZE, height: SIZE }}
    />
  );
}
