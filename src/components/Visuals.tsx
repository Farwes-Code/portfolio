"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { Project } from "@/content/site";
import landDots from "@/content/land-dots.json";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion";

/* ---------- 3D (client-only: WebGL can't render on the server) ---------- */
export const Scene3D = dynamic(() => import("./Scene"), { ssr: false, loading: () => null });

/* ---------- Halftone dot portrait drawn from a cut-out photo ---------- */
export function HalftonePortrait({ src, className = "" }: { src: string; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let alive = true;
    const img = new Image();
    img.src = src;

    // Sampled grid: brightness (0..1) and alpha per cell.
    let cols = 0;
    let rows = 0;
    let cell = 7;
    let data: Float32Array = new Float32Array(0);
    // visible dots only: target cell, scattered start point and arrival delay
    let dots: { c: number; r: number; v: number; sx: number; sy: number; delay: number }[] = [];
    let mouse = { x: -9999, y: -9999 };
    let prog = 0; // 0 = scattered cloud, 1 = assembled portrait
    let dirty = true; // redraw only when something changed
    let onScreen = true;

    const sample = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = w < 500 ? 4 : 5.5;
      cols = Math.floor(w / cell);
      rows = Math.floor(h / cell);
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      // contain-fit the image into the grid
      const s = Math.min(cols / img.width, rows / img.height);
      const dw = img.width * s;
      const dh = img.height * s;
      o.drawImage(img, (cols - dw) / 2, rows - dh, dw, dh);
      const px = o.getImageData(0, 0, cols, rows).data;
      data = new Float32Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) {
        const a = px[i * 4 + 3] / 255;
        const l = px[i * 4] / 255;
        // contrast curve, then fade toward the bottom like a vignette
        const y = Math.floor(i / cols) / rows;
        const fade = 1 - Math.max(0, (y - 0.55) / 0.45);
        data[i] = a < 0.1 ? 0 : Math.pow(l, 1.6) * a * fade;
      }
      // seeded scatter, so every visit forms the same way
      let seed = 0x51f15e;
      const rnd = () => {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        return ((seed >>> 0) % 100000) / 100000;
      };
      const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5; // roughly -1..1, centre-weighted
      const cx = w / 2;
      const cy = h * 0.55;
      dots = [];
      for (let i = 0; i < cols * rows; i++) {
        const v = data[i];
        if (v < 0.04) continue;
        const c = i % cols;
        const r = Math.floor(i / cols);
        dots.push({ c, r, v, sx: cx + gauss() * w * 0.42, sy: cy + gauss() * h * 0.4, delay: rnd() * 0.45 });
      }
    };

    const draw = () => {
      if (!alive) return;
      raf = requestAnimationFrame(draw);
      if (!dirty || !onScreen || !data.length) return;
      dirty = false;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const forming = prog < 1;
      for (const d of dots) {
        // each dot flies from the cloud to its place, then settles into a halftone dot
        let t = forming ? Math.min(1, Math.max(0, (prog - d.delay) / 0.55)) : 1;
        if (forming && t <= 0 && prog < 0.02) continue;
        t = 1 - Math.pow(1 - t, 3);
        const tx = d.c * cell + cell / 2;
        const ty = d.r * cell + cell / 2;
        const x = d.sx + (tx - d.sx) * t;
        const y = d.sy + (ty - d.sy) * t;
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const push = dist < 90 ? (1 - dist / 90) * 0.6 : 0; // dots swell near the cursor
        const full = Math.min(cell * 0.62, (d.v + push * d.v) * cell * 0.58);
        const rad = 0.6 + (full - 0.6) * t; // a fine speck while travelling
        const alpha = Math.min(1, 0.35 + d.v) * (0.45 + 0.55 * t);
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
        if (rad < 1.2) ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        else {
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!onScreen) return;
      const r = canvas.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      dirty = true;
    };
    const onLeave = () => {
      mouse = { x: -9999, y: -9999 };
      dirty = true;
    };
    const vis = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      dirty = true;
    });
    vis.observe(canvas);

    img.onload = () => {
      if (!alive) return;
      sample();
      const st = { v: 0 };
      if (prefersReducedMotion()) prog = 1;
      else
        gsap.to(st, {
          v: 1,
          duration: 2.4,
          ease: "power1.inOut",
          delay: 0.25,
          onUpdate: () => {
            prog = st.v;
            dirty = true;
          },
        });
      dirty = true;
      draw();
    };
    const ro = new ResizeObserver(() => {
      if (!img.complete) return;
      sample();
      dirty = true;
    });
    ro.observe(canvas);
    window.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      vis.disconnect();
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [src]);

  return <canvas ref={canvasRef} aria-hidden className={`block h-full w-full ${className}`} />;
}

/* ---------- Dotted globe, home location highlighted in blue ---------- */
export function Globe({ lat, lon, className = "" }: { lat: number; lon: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pts = landDots as [number, number][];
    const toRad = Math.PI / 180;
    // seeded scatter: each dot starts in a cloud below the globe and flies into place
    let seed = 0x6a09e6;
    const rnd = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return ((seed >>> 0) % 100000) / 100000;
    };
    const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    const pre = pts.map(([lo, la]) => {
      const near = Math.hypot(lo - lon, la - lat) < 4.2;
      return { lo: lo * toRad, la: la * toRad, near, sx: gauss() * 0.9, sy: 0.75 + gauss() * 0.55, delay: rnd() * 0.4 };
    });
    const form = { p: 0 }; // 0 = scattered, 1 = assembled
    let raf = 0;
    let alive = true;
    const target = -lon * toRad;
    const spin = { r: target - 1.4 }; // spin in from the west, settle on home
    let rot = spin.r;
    let started = false;
    const tilt = -lat * toRad * 0.7;
    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !started) {
        started = true;
        if (prefersReducedMotion()) {
          spin.r = target;
          form.p = 1;
        } else {
          gsap.to(spin, { r: target, duration: 2.8, ease: "power3.out" });
          gsap.to(form, { p: 1, duration: 2.2, ease: "power1.inOut" });
        }
      }
    });
    io.observe(canvas);

    let lastT = 0;
    const frame = (t = 0) => {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (!visible || t - lastT < 32) return;
      lastT = t;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio, 2);
      if (canvas.width !== w * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(w, h) / 2 - 4;
      const cx = w / 2;
      const cy = h / 2;
      rot = spin.r + (started ? Math.sin(performance.now() / 4000) * 0.06 : 0);
      // outline
      ctx.strokeStyle = `rgba(255,255,255,${(0.08 * form.p).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      const ct = Math.cos(tilt);
      const stt = Math.sin(tilt);
      for (const p of pre) {
        const l = p.lo + rot;
        const x0 = Math.cos(p.la) * Math.sin(l);
        const y0 = Math.sin(p.la);
        const z0 = Math.cos(p.la) * Math.cos(l);
        const y1 = y0 * ct - z0 * stt;
        const z1 = y0 * stt + z0 * ct;
        if (z1 < 0) continue;
        let k = form.p >= 1 ? 1 : Math.min(1, Math.max(0, (form.p - p.delay) / 0.6));
        if (!started) continue;
        k = 1 - Math.pow(1 - k, 3);
        const tx = cx + x0 * R;
        const ty = cy - y1 * R;
        const px = cx + p.sx * R + (tx - cx - p.sx * R) * k;
        const py = cy + p.sy * R + (ty - cy - p.sy * R) * k;
        const size = (1 + z1 * 1.5) * (0.6 + 0.4 * k);
        const big = p.near && k > 0.95 ? 2.2 : 1;
        ctx.fillStyle = p.near && k > 0.95 ? "#2b7fff" : `rgba(255,255,255,${((0.35 + z1 * 0.65) * (0.5 + 0.5 * k)).toFixed(3)})`;
        ctx.fillRect(px - size / 2, py - size / 2, size * big, size * big);
      }
      // home marker glow
      const l = lon * toRad + rot;
      const x0 = Math.cos(lat * toRad) * Math.sin(l);
      const y0 = Math.sin(lat * toRad);
      const z0 = Math.cos(lat * toRad) * Math.cos(l);
      const y1 = y0 * ct - z0 * stt;
      const z1 = y0 * stt + z0 * ct;
      if (z1 > 0 && form.p > 0.9) {
        ctx.globalAlpha = (form.p - 0.9) / 0.1;
        const px = cx + x0 * R;
        const py = cy - y1 * R;
        const g = ctx.createRadialGradient(px, py, 0, px, py, 26);
        g.addColorStop(0, "rgba(43,127,255,0.85)");
        g.addColorStop(1, "rgba(43,127,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };
    frame();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [lat, lon]);
  return <canvas ref={ref} aria-hidden className={`block aspect-square w-full ${className}`} />;
}

/* ---------- Flowing blue wave lines behind the education cards ---------- */
export function Waves({ className = "" }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current;
    if (!svg || prefersReducedMotion()) return;
    const paths = Array.from(svg.querySelectorAll("path"));
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      paths.forEach((p, i) => {
        const amp = 26 + i * 9;
        const ph = t * (0.35 + i * 0.07) + i * 1.3;
        let d = "";
        for (let x = 0; x <= 1440; x += 24) {
          const y = 120 + Math.sin(x / (210 + i * 30) + ph) * amp * Math.sin(x / 900 + ph * 0.3);
          d += `${x === 0 ? "M" : "L"}${x} ${y.toFixed(1)} `;
        }
        p.setAttribute("d", d);
      });
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <svg ref={ref} aria-hidden viewBox="0 0 1440 240" preserveAspectRatio="none" className={`pointer-events-none ${className}`}>
      {Array.from({ length: 5 }, (_, i) => (
        <path key={i} d="M0 120 L1440 120" fill="none" stroke="#5b8fd9" strokeOpacity={0.18 + i * 0.07} strokeWidth="1.3" />
      ))}
    </svg>
  );
}

/* ---------- Career cards joined by an orthogonal line drawn on scroll ---------- */
export type CareerItem = { org: string; initials: string; color: string; period: string; role: string; note: string };

export function CareerTimeline({ items }: { items: CareerItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const tip = useRef<SVGCircleElement>(null);
  const dotsG = useRef<SVGGElement>(null);

  useEffect(() => {
    const el = root.current;
    const p = path.current;
    const svgEl = svg.current;
    const tipEl = tip.current;
    const dotsEl = dotsG.current;
    if (!el || !p || !svgEl || !tipEl || !dotsEl) return;
    let ctx: gsap.Context | undefined;
    let alive = true;
    let frame = 0;

    // Cards appear one by one, as the line reaches each of them.
    const cardEls = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    const show = (c: HTMLElement, on: boolean) => {
      if (c.dataset.on === String(on)) return;
      c.dataset.on = String(on);
      gsap.to(c, { opacity: on ? 1 : 0, y: on ? 0 : 24, duration: on ? 0.8 : 0.4, ease: on ? "expo.out" : "power2.in", overwrite: true });
    };
    if (!prefersReducedMotion()) gsap.set(cardEls, { opacity: 0, y: 24 });

    const build = () => {
      if (!alive || !el.isConnected) return;
      const box = el.getBoundingClientRect();
      if (!box.width) return;
      ctx?.revert();
      const cards = cardEls.map((c) => {
        const r = c.getBoundingClientRect();
        const dy = Number(gsap.getProperty(c, "y")) || 0; // ignore the reveal offset
        const top = r.top - dy - box.top;
        return { l: r.left - box.left, r: r.right - box.left, t: top, b: top + r.height, cx: (r.left + r.right) / 2 - box.left, cy: top + r.height / 2 };
      });
      const mobile = box.width < 768;
      svgEl.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      const R = 16;
      let d = "";
      const nodes: [number, number][] = [];
      if (mobile) {
        const x = 12;
        d = `M ${x} ${cards[0].t} L ${x} ${cards[cards.length - 1].cy}`;
        cards.forEach((c) => nodes.push([x, c.cy]));
      } else {
        for (let i = 0; i < cards.length - 1; i++) {
          const a = cards[i];
          const b = cards[i + 1];
          const right = a.cx > box.width / 2; // a sits on the right: leave from its left edge
          const sx = right ? a.l : a.r;
          const sy = a.cy;
          const ex = b.cx;
          const ey = b.t;
          const dir = ex < sx ? -1 : 1;
          if (!d) d = `M ${sx} ${sy}`;
          else d += ` M ${sx} ${sy}`;
          d += ` L ${ex - dir * R} ${sy} Q ${ex} ${sy} ${ex} ${sy + R} L ${ex} ${ey}`;
          nodes.push([sx, sy], [ex, ey]);
        }
        // a short tail off the last card, ending in a white dot
        const last = cards[cards.length - 1];
        const right = last.cx > box.width / 2;
        const sx = right ? last.l : last.r;
        d += ` M ${sx} ${last.cy} L ${sx + (right ? -140 : 140)} ${last.cy}`;
        nodes.push([sx, last.cy]);
        tipEl.dataset.endX = String(sx + (right ? -140 : 140));
        tipEl.dataset.endY = String(last.cy);
      }
      p.setAttribute("d", d);
      dotsEl.innerHTML = nodes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#2b7fff" opacity="0.25" data-n="${y}" />`).join("");
      const len = p.getTotalLength();

      ctx = gsap.context(() => {
        const dots = Array.from(dotsEl.querySelectorAll<SVGCircleElement>("circle"));
        if (prefersReducedMotion()) {
          gsap.set(p, { strokeDasharray: "none" });
          dots.forEach((c) => c.setAttribute("opacity", "1"));
          return;
        }
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(p, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top 70%",
            end: "bottom 60%",
            scrub: 0.6,
            onToggle: (st) => {
              if (st.isActive || st.progress > 0) show(cardEls[0], true);
            },
            onLeaveBack: () => cardEls.forEach((c) => show(c, false)),
            onUpdate: (st) => {
              const pt = p.getPointAtLength(st.progress * len);
              tipEl.setAttribute("cx", String(pt.x));
              tipEl.setAttribute("cy", String(pt.y));
              tipEl.setAttribute("opacity", st.progress > 0.01 ? "1" : "0");
              dots.forEach((c) => c.setAttribute("opacity", Number(c.dataset.n) <= pt.y + 2 ? "1" : "0.25"));
              cardEls.forEach((c, i) => show(c, i === 0 || pt.y >= cards[i].t - 4));
            },
          },
        });
      }, el);
    };

    build();
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(build);
    });
    ro.observe(el);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
      ctx?.revert();
      gsap.killTweensOf(cardEls);
    };
  }, []);

  return (
    <div ref={root} className="relative">
      <svg ref={svg} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path ref={path} fill="none" stroke="#2b7fff" strokeWidth="2" strokeLinecap="round" filter="url(#glow)" />
        <g ref={dotsG} filter="url(#glow)" />
        <circle ref={tip} r="5" fill="#fff" opacity="0" filter="url(#glow)" />
      </svg>
      <div className="relative space-y-10 pl-8 md:space-y-20 md:pl-0">
        {items.map((it, i) => {
          const right = i % 2 === 0;
          const current = /present/i.test(it.period);
          return (
            <div key={it.org} className={`flex ${right ? "md:justify-end" : "md:justify-start"}`}>
              <article
                data-card
                aria-hidden
                className={`w-full rounded-2xl border bg-neutral-950 p-5 transition-[border-color,box-shadow] duration-500 hover:border-blue-500/60 hover:shadow-[0_0_30px_-8px_rgba(43,127,255,0.5)] md:w-[24rem] ${
                  current ? "border-blue-500/70 shadow-[0_0_24px_-6px_rgba(43,127,255,0.55)]" : "border-white/10"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-black font-display text-sm"
                      style={{ color: it.color }}
                    >
                      <span className="invisible">{it.initials}</span>
                    </span>
                    <span className="invisible text-xl font-semibold">{it.org}</span>
                  </div>
                  <span className="invisible mt-1 shrink-0 font-mono text-[0.625rem] uppercase tracking-[0.15em] text-zinc-500">{it.period}</span>
                </div>
                {/* text kept for sizing but hidden until real career entries are added */}
                <p className="invisible mt-5 text-sm font-semibold text-blue-400">
                  {it.role} {it.note && <span className="font-normal text-zinc-400">{it.note}</span>}
                </p>
              </article>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Project banner: circuit pattern with a glowing icon ---------- */
function Glyph({ icon }: { icon: Project["icon"] }) {
  const p = { fill: "none", stroke: "#fff", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (icon === "pill")
    return (
      <g {...p}>
        <rect x="-22" y="-10" width="44" height="20" rx="10" transform="rotate(-35)" />
        <path d="M-3 -11 L 7 4" transform="rotate(-35) translate(0 0)" />
      </g>
    );
  if (icon === "food")
    return (
      <g {...p}>
        <path d="M-20 4 h40 a20 20 0 0 1 -40 0z" />
        <path d="M-8 -6 q4 -8 0 -14 M2 -6 q4 -8 0 -14 M12 -6 q4 -8 0 -14" />
      </g>
    );
  if (icon === "qr")
    return (
      <g {...p}>
        <rect x="-20" y="-20" width="14" height="14" rx="2" />
        <rect x="6" y="-20" width="14" height="14" rx="2" />
        <rect x="-20" y="6" width="14" height="14" rx="2" />
        <path d="M6 6 h6 v6 M20 6 v4 M6 20 h4 M16 16 h4 v4" />
      </g>
    );
  if (icon === "bell")
    return (
      <g {...p}>
        <path d="M-14 10 v-10 a14 14 0 0 1 28 0 v10 l4 5 h-36 z" />
        <path d="M-5 19 a5 5 0 0 0 10 0 M0 -14 v-5" />
      </g>
    );
  if (icon === "mic")
    return (
      <g {...p}>
        <rect x="-7" y="-22" width="14" height="26" rx="7" />
        <path d="M-15 -4 a15 15 0 0 0 30 0 M0 11 v10 M-8 21 h16" />
      </g>
    );
  if (icon === "camera")
    return (
      <g {...p}>
        <path d="M-22 -10 h10 l4 -6 h16 l4 6 h10 v26 h-44 z" />
        <circle cx="0" cy="2" r="8" />
      </g>
    );
  if (icon === "video")
    return (
      <g {...p}>
        <rect x="-22" y="-14" width="30" height="28" rx="4" />
        <path d="M8 -4 l14 -8 v24 l-14 -8" />
        <path d="M-11 -5 l9 5 l-9 5 z" />
      </g>
    );
  return (
    <g {...p}>
      <circle cx="-9" cy="-8" r="7" />
      <circle cx="11" cy="-6" r="5.5" />
      <path d="M-24 18 a15 13 0 0 1 30 0 M4 16 a11 10 0 0 1 20 0" />
    </g>
  );
}

const TRACES = [
  "M0 30 H60 L80 50 H130",
  "M0 120 H40 L60 100 H120 L135 85",
  "M400 40 H330 L310 60 H270",
  "M400 130 H350 L330 110 H280 L265 95",
  "M20 0 V20 L35 35",
  "M380 170 V150 L365 135",
  "M150 170 V140 L165 125",
  "M250 0 V25 L235 40",
];
const NODES: [number, number, number][] = [
  [130, 50, 2],
  [135, 85, 2],
  [270, 60, 2],
  [265, 95, 2],
  [35, 35, 1.6],
  [365, 135, 1.6],
  [165, 125, 1.6],
  [235, 40, 1.6],
];

/** Project banner: circuit traces with light running along them, a pulsing glow and a floating badge. */
export function ProjectArt({ project }: { project: Project }) {
  const c = project.color;
  return (
    <div className="relative h-full w-full overflow-hidden bg-neutral-950">
      <div className="thumb-glow absolute inset-0" style={{ background: `radial-gradient(40% 70% at 50% 50%, ${c}66, transparent 70%)` }} />
      <svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <g fill="none" stroke="#fff" strokeOpacity="0.09" strokeWidth="1">
          {TRACES.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        {/* light travelling along the traces */}
        <g fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round">
          {TRACES.map((d, i) => (
            <path key={d} d={d} pathLength={1} className="circuit-flow" style={{ animationDuration: `${2.6 + (i % 4) * 0.7}s`, animationDelay: `${-i * 0.45}s` }} />
          ))}
        </g>
        <g fill={c}>
          {NODES.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} className="circuit-node" style={{ animationDuration: `${2.2 + (i % 3) * 0.6}s`, animationDelay: `${-i * 0.37}s` }} />
          ))}
        </g>
      </svg>
      <svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" className="thumb-float absolute inset-0 h-full w-full" aria-hidden>
        <g transform="translate(200 85)">
          <circle r="54" fill={c} />
          <circle r="47" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="3" />
          <Glyph icon={project.icon} />
        </g>
      </svg>
    </div>
  );
}

export { ScrollTrigger };
