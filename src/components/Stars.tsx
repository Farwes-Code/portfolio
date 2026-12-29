"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { qualityTier } from "@/lib/quality";

type Star = { x: number; y: number; s: number; a: number; tw: number; ph: number; depth: number };

/**
 * Field of small grey square "stars" that drift slowly upward, twinkle,
 * and shift a little with the cursor (nearer stars shift more).
 */
export function Stars({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = prefersReducedMotion() || qualityTier() === "low";
    let W = 0;
    let H = 0;
    let stars: Star[] = [];
    let seed = 0x2f6b1d;
    const rnd = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return ((seed >>> 0) % 100000) / 100000;
    };

    const build = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed = 0x2f6b1d;
      const count = Math.round(Math.min(220, (W * H) / 5200));
      stars = Array.from({ length: count }, () => {
        const depth = rnd();
        const big = rnd() < 0.1;
        return {
          x: rnd() * W,
          y: rnd() * H,
          s: big ? 5 + rnd() * 4 : 1.5 + depth * 2.3,
          a: big ? 0.3 + rnd() * 0.25 : 0.35 + depth * 0.55,
          tw: 0.4 + rnd() * 1.4,
          ph: rnd() * Math.PI * 2,
          depth,
        };
      });
    };

    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;
    const move = (e: PointerEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      px += (tx - px) * 0.04;
      py += (ty - py) * 0.04;
      for (const st of stars) {
        const speed = 4 + st.depth * 10; // px per second
        let y = still ? st.y : (st.y - (t / 1000) * speed) % H;
        if (y < 0) y += H;
        const x = st.x - px * 24 * (0.3 + st.depth);
        const yy = y - py * 16 * (0.3 + st.depth);
        const tw = still ? 1 : 0.55 + 0.45 * Math.sin(t / 1000 * st.tw + st.ph);
        ctx.fillStyle = `rgba(180,180,190,${(st.a * tw).toFixed(3)})`;
        ctx.fillRect(Math.round(x), Math.round(yy), st.s, st.s);
      }
    };

    let raf = 0;
    let on = true;
    const loop = (t: number) => {
      draw(t);
      if (on && !still) raf = requestAnimationFrame(loop);
    };
    build();
    raf = requestAnimationFrame(loop);

    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      build();
      if (still) draw(0);
    });
    ro.observe(canvas);
    if (!still) window.addEventListener("pointermove", move, { passive: true });
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
