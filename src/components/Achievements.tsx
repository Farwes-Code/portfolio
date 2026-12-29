"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Observer } from "gsap/Observer";
import type { Achievement } from "@/content/site";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { Monogram } from "./Navbar";
import { Swarm } from "./Swarm";

gsap.registerPlugin(Observer);

type Group = { label: string; items: Achievement[] };
const pad = (n: number, len = 2) => String(n).padStart(len, "0");

// Pan and float tuning
const PAN = { lerp: 0.12, edgeResist: 0.32, edgePad: 40, shrink: 0.0034, shrinkMax: 0.2, idleFrames: 90, idleSpeed: 0.35 };
const TILT_MAX = 9;

/** One credential, as a card that leans toward the cursor. */
function Card({ a, focused }: { a: Achievement; focused: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.4, ease: "power2.out" });
    const ry = gsap.quickTo(el, "rotationY", { duration: 0.4, ease: "power2.out" });
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const move = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      ry(clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * TILT_MAX);
      rx(-clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * TILT_MAX);
    };
    const leave = () => {
      rx(0);
      ry(0);
    };
    el.addEventListener("mousemove", move);
    el.addEventListener("mouseleave", leave);
    return () => {
      el.removeEventListener("mousemove", move);
      el.removeEventListener("mouseleave", leave);
    };
  }, []);

  return (
    <div style={{ perspective: 900 }}>
      <div
        ref={ref}
        className={`group relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-xl border bg-gradient-to-br from-neutral-900 to-neutral-950 p-5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] transition-[border-color,box-shadow] duration-300 ${
          focused ? "border-blue-400/70 shadow-[0_0_30px_-8px_rgba(59,130,246,0.5)]" : "border-white/10"
        }`}
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-500/0 blur-3xl transition-colors duration-700 group-hover:bg-blue-500/20" />
        <div className="flex items-start justify-between">
          <span className="text-zinc-500">
            <Monogram className="h-5 w-7" />
          </span>
          <span className="micro text-zinc-500">{a.year}</span>
        </div>
        <div>
          <h3 className="text-lg font-semibold leading-snug">{a.title}</h3>
          <p className="mt-1.5 text-sm text-blue-300">{a.issuer}</p>
          <p className="micro mt-3 text-zinc-500">{a.detail}</p>
        </div>
      </div>
    </div>
  );
}

/** Opens a credential large; pixel blocks dissolve away to reveal it. */
function Viewer({ a, onClose }: { a: Achievement; onClose: () => void }) {
  const back = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const blocks = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    const cells = blocks.current ? Array.from(blocks.current.children) : [];
    if (prefersReducedMotion()) {
      gsap.set(cells, { opacity: 0 });
      return;
    }
    const tl = gsap
      .timeline()
      .fromTo(back.current, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: "power2.out" })
      .fromTo(panel.current, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(1.6)" }, 0.04)
      .to(cells, { opacity: 0, duration: 0.25, ease: "steps(1)", stagger: { each: 0.004, from: "random" } }, 0.16);
    return () => void tl.kill();
  }, []);

  useEffect(() => {
    const close = () => {
      if (closing.current) return;
      closing.current = true;
      if (prefersReducedMotion()) return onClose();
      gsap
        .timeline({ onComplete: onClose })
        .to(panel.current, { opacity: 0, scale: 0.85, duration: 0.18, ease: "power2.in" }, 0)
        .to(back.current, { opacity: 0, duration: 0.2, ease: "power2.in" }, 0);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const el = back.current;
    const click = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t === el || t.closest("[data-close]")) close();
    };
    window.addEventListener("keydown", key);
    el?.addEventListener("click", click);
    return () => {
      window.removeEventListener("keydown", key);
      el?.removeEventListener("click", click);
    };
  }, [onClose]);

  return (
    <div ref={back} role="dialog" aria-modal aria-label={a.title} className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm">
      <div ref={panel} className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 p-8 md:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="flex items-start justify-between">
          <span className="text-zinc-400">
            <Monogram className="h-7 w-11" />
          </span>
          <button type="button" data-close className="micro rounded-full border border-white/15 px-3 py-1.5 text-zinc-300 transition-colors hover:border-blue-400/60 hover:text-white">
            Close
          </button>
        </div>
        <p className="micro mt-12 text-zinc-500">{a.year}</p>
        <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">{a.title}</h2>
        <p className="mt-3 text-base font-medium text-blue-300">{a.issuer}</p>
        <p className="mt-8 border-t border-white/10 pt-6 font-mono text-[0.6875rem] uppercase leading-[1.7] tracking-[0.15em] text-zinc-400">{a.detail}</p>
        <div ref={blocks} aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-10 grid-rows-6">
          {Array.from({ length: 60 }, (_, i) => (
            <span key={i} className="bg-zinc-900" />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Desktop: a wall of credentials you pan by dragging or scrolling; it drifts on
 * its own when left alone, and the cards float. Phones get a plain list.
 */
export function AchievementWall({ groups }: { groups: Group[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const [switches, setSwitches] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [focused, setFocused] = useState<string | null>(null);
  const [open, setOpen] = useState<Achievement | null>(null);
  const last = useRef<string | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const total = groups.reduce((s, g) => s + g.items.length, 0);

  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const st = stage.current;
    const pl = plane.current;
    if (!st || !pl) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const still = prefersReducedMotion();
      const cells = gsap.utils.toArray<HTMLElement>("[data-cell]", pl);
      gsap.set(pl, { xPercent: -50, yPercent: -50 });

      // cells wipe in from the top, row by row, in hard steps; then they float
      if (still) gsap.set(cells, { opacity: 1, clipPath: "none" });
      else {
        const tops = cells.map((c) => c.offsetTop);
        const maxTop = Math.max(...tops, 1);
        gsap.fromTo(
          cells,
          { opacity: 0, clipPath: "inset(0% 0% 100% 0%)" },
          {
            opacity: 1,
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 0.5,
            ease: "steps(7)",
            stagger: (i) => (tops[i] / maxTop) * 0.85 + Math.random() * 0.12,
            onComplete: () => void gsap.set(cells, { clipPath: "none" }),
          },
        );
        gsap.to(cells, { y: "+=10", rotation: 2.6, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.25, from: "random" } });
      }

      // panning
      const bounds = () => ({
        x: Math.max(0, (pl.offsetWidth - window.innerWidth) / 2 + PAN.edgePad),
        y: Math.max(0, (pl.offsetHeight - window.innerHeight) / 2 + PAN.edgePad),
      });
      const b0 = bounds();
      const s = { px: b0.x, py: b0.y, tx: b0.x, ty: b0.y }; // start at the top-left corner
      gsap.set(pl, { x: s.px, y: s.py });
      const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
      const soft = (v: number, m: number) => (v > m ? m + (v - m) * PAN.edgeResist : v < -m ? -m + (v + m) * PAN.edgeResist : v);
      const settle = (hard: boolean) => {
        const b = bounds();
        s.tx = hard || still ? clamp(s.tx, b.x) : soft(s.tx, b.x);
        s.ty = hard || still ? clamp(s.ty, b.y) : soft(s.ty, b.y);
      };
      let idle = 0;
      let dir = -1;
      const wake = () => {
        idle = 0;
      };
      const obs = Observer.create({
        target: st,
        type: "wheel,touch,pointer",
        dragMinimum: 2,
        tolerance: 4,
        preventDefault: true,
        onWheel: (o) => {
          wake();
          s.tx -= o.deltaX;
          s.ty -= o.deltaY;
          settle(false);
        },
        onDrag: (o) => {
          wake();
          s.tx += o.deltaX;
          s.ty += o.deltaY;
          settle(false);
        },
        onPress: wake,
        onDragEnd: () => settle(true),
        onStop: () => settle(true),
      });
      const tick = () => {
        // left alone, the wall drifts up and down by itself
        if (!still && ++idle > PAN.idleFrames) {
          const { y } = bounds();
          s.ty += PAN.idleSpeed * dir;
          if (s.ty <= -y) {
            s.ty = -y;
            dir = 1;
          } else if (s.ty >= y) {
            s.ty = y;
            dir = -1;
          }
        }
        const k = still ? 1 : PAN.lerp;
        const nx = s.px + (s.tx - s.px) * k;
        const ny = s.py + (s.ty - s.py) * k;
        const speed = Math.hypot(nx - s.px, ny - s.py);
        s.px = nx;
        s.py = ny;
        gsap.set(pl, still ? { x: nx, y: ny } : { x: nx, y: ny, scale: 1 - Math.min(speed * PAN.shrink, PAN.shrinkMax) });
      };
      gsap.ticker.add(tick);
      return () => {
        obs.kill();
        gsap.ticker.remove(tick);
      };
    });
    return () => mm.revert();
  }, []);

  const hover = (key: string | null) => {
    if (key && key !== last.current) setSwitches((n) => n + 1);
    if (key) last.current = key;
    setFocused(key);
  };
  const time = `${pad(Math.floor(elapsed / 60))}:${pad(elapsed % 60)}`;

  return (
    <>
      {/* ---------- Desktop: pannable wall ---------- */}
      <div className="relative hidden h-[100svh] overflow-hidden lg:block">
        <div className="pointer-events-none absolute inset-0 z-0 opacity-55">
          <Swarm kind="fabric" />
        </div>
        <div ref={stage} className="absolute inset-0 z-10 cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing">
          <div ref={plane} className="absolute left-1/2 top-1/2 will-change-transform">
            <div className="flex flex-col gap-20 pt-16">
              {groups.map((g) => (
                <section key={g.label} className="flex flex-col gap-5">
                  <p className="font-mono text-[0.6875rem] uppercase tracking-[0.25em] text-zinc-500">
                    <span className="text-zinc-300">/ {g.label}</span>
                    <span className="ml-3 text-zinc-600">{pad(g.items.length)}</span>
                  </p>
                  <div className="grid items-start gap-24" style={{ gridTemplateColumns: "repeat(4, 18.75rem)" }}>
                    {g.items.map((a) => {
                      const key = `${g.label}::${a.title}`;
                      return (
                        <div
                          key={key}
                          data-cell
                          className="w-[18.75rem] will-change-transform"
                          onMouseEnter={() => hover(key)}
                          onMouseLeave={() => hover(null)}
                          onPointerDown={(e) => {
                            press.current = { x: e.clientX, y: e.clientY };
                          }}
                          onPointerUp={(e) => {
                            const p = press.current;
                            press.current = null;
                            if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) setOpen(a);
                          }}
                        >
                          <Card a={a} focused={focused === key} />
                        </div>
                      );
                    })}
                    {/* count tile */}
                    <div data-cell className="flex aspect-[4/3] w-[18.75rem] items-center justify-center rounded-xl border border-white/5 bg-neutral-950">
                      <div className="text-center">
                        <p className="font-mono text-5xl font-semibold text-white/10">{pad(g.items.length)}</p>
                        <span className="mx-auto mt-3 block h-px w-10 bg-blue-500" />
                      </div>
                    </div>
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-8 left-10 z-20">
          <p className="font-mono text-sm font-semibold uppercase tracking-[0.2em] text-white">/ Achievements</p>
          <p className="mt-1 font-mono text-[0.625rem] uppercase tracking-[0.2em] text-zinc-500">— Certificates &amp; credentials</p>
        </div>
        <dl className="pointer-events-none absolute bottom-8 right-10 z-20 grid grid-cols-[auto_auto] gap-x-6 gap-y-1 font-mono text-[0.625rem] uppercase tracking-[0.2em]">
          <dt className="text-zinc-600">Achievements</dt>
          <dd className="text-right tabular-nums text-zinc-300">{pad(total, 3)}</dd>
          <dt className="text-zinc-600">Elapsed</dt>
          <dd className="text-right tabular-nums text-zinc-300">{time}</dd>
          <dt className="text-zinc-600">Switches</dt>
          <dd className="text-right tabular-nums text-zinc-300">{pad(switches, 3)}</dd>
        </dl>
      </div>

      {/* ---------- Phones and tablets: a list ---------- */}
      <div className="px-6 pb-24 pt-28 lg:hidden">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-zinc-500">/ Achievements</p>
        <p className="mt-3 text-4xl font-semibold tracking-tight">Certificates &amp; credentials</p>
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-white/5 pt-5 font-mono text-[0.625rem] uppercase tracking-[0.2em] text-zinc-500">
          <span>
            Achievements <span className="tabular-nums text-zinc-300">{pad(total, 3)}</span>
          </span>
          <span>
            Elapsed <span className="tabular-nums text-zinc-300">{time}</span>
          </span>
          <span>
            Switches <span className="tabular-nums text-zinc-300">{pad(switches, 3)}</span>
          </span>
        </div>
        {groups.map((g) => (
          <section key={g.label} className="mt-12">
            <p className="font-mono text-[0.6875rem] uppercase tracking-[0.25em] text-zinc-500">
              <span className="text-zinc-300">/ {g.label}</span>
              <span className="ml-3 text-zinc-600">{pad(g.items.length)}</span>
            </p>
            <div className="mt-4 grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
              {g.items.map((a) => (
                <button type="button" key={a.title} onClick={() => setOpen(a)} className="text-left">
                  <Card a={a} focused={false} />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      {open && createPortal(<Viewer a={open} onClose={() => setOpen(null)} />, document.body)}
    </>
  );
}
