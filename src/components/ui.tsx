"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { fadeIn, gsap, revealUp, scramble, prefersReducedMotion, ScrollTrigger } from "@/lib/motion";
import { profile } from "@/content/site";
import { TLink } from "./Transition";

/* ---------- Live clock ---------- */
export function Clock() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: profile.timezone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const update = () => setTime(fmt.format(new Date()));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{time ?? "--:--:--"}</span>;
}

/* ---------- Text scramble (accessible) ---------- */
export function Scramble({ text, className, delay = 0, onView = false }: { text: string; className?: string; delay?: number; onView?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let tween: gsap.core.Tween | undefined;
    const run = () => (tween = scramble(el, text, { delay }) as gsap.core.Tween);
    if (!onView) {
      run();
      return () => void tween?.kill();
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        run();
        io.disconnect();
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      tween?.kill();
    };
  }, [text, delay, onView]);
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden>
        {text.replace(/\S/g, " ")}
      </span>
    </span>
  );
}

/* ---------- Masked line reveal ---------- */
export function Lines({ lines, className, delay = 0, onView = true }: { lines: ReactNode[]; className?: string; delay?: number; onView?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      revealUp(el.querySelectorAll("[data-line]"), onView ? el : undefined, delay);
    }, el);
    return () => ctx.revert();
  }, [delay, onView]);
  return (
    <span ref={ref} className={className}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em]">
          <span data-line className="block opacity-0">
            {l}
          </span>
        </span>
      ))}
    </span>
  );
}

/* ---------- Per-letter heading: letters drop in with a stagger ---------- */
export function Letters({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chars = Array.from(el.querySelectorAll<HTMLElement>("[data-ch]"));
    if (prefersReducedMotion()) return void gsap.set(chars, { opacity: 1 });
    // Scrubbed convergence: each letter starts pushed out from the middle and tipped
    // back in 3D (the outer ones furthest, so they read as flat lines), then all of
    // them gather and stand up as the heading travels up the first 65% of the screen.
    const mid = (chars.length - 1) / 2;
    const offs = chars.map((_, i) => i - mid);
    const apply = (p: number) => {
      const s = 1 - Math.pow(1 - p, 3);
      chars.forEach((c, i) => gsap.set(c, { x: 60 * offs[i] * (1 - s), rotateX: 48 * offs[i] * (1 - s), opacity: 0.12 + 0.88 * s }));
    };
    apply(0);
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ trigger: el, start: "top bottom", end: "top 35%", onUpdate: (st) => apply(st.progress), onRefresh: (st) => apply(st.progress) });
    }, el);
    return () => ctx.revert();
  }, []);
  const words = text.split(" ");
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, wi) => (
          <Fragment key={wi}>
            <span className="inline-block whitespace-nowrap align-bottom">
              {[...w].map((c, i) => (
                <span key={i} data-ch className="inline-block">
                  {c}
                </span>
              ))}
            </span>
            {wi < words.length - 1 && " "}
          </Fragment>
        ))}
      </span>
    </span>
  );
}

/* ---------- Fade-in group ---------- */
export function FadeIn({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => fadeIn(el.querySelectorAll(":scope > *"), el), el);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/* ---------- Section label: "— EDUCATION" ---------- */
export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`font-mono text-xs uppercase tracking-[0.3em] text-blue-400 ${className}`}>— {children}</p>;
}

/** Renders "[word]" segments in blue. */
export function Accent({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[^\]]+\])/).map((part, i) =>
        part.startsWith("[") ? (
          <span key={i} className="text-blue-500">
            {part.slice(1, -1)}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/* ---------- "Get in touch" pill with a black arrow disc ---------- */
export function TouchButton({ href = "/about#contact", children = "Get in touch" }: { href?: string; children?: ReactNode }) {
  return (
    <TLink
      href={href}
      className="group inline-flex items-center gap-3 rounded-full bg-[#ece9e2] py-1.5 pl-1.5 pr-6 text-[0.9375rem] font-semibold tracking-[-0.025em] text-neutral-950 transition-colors duration-500 hover:bg-white"
    >
      <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-neutral-950 text-white">
        <span className="transition-transform duration-500 ease-[var(--ease-house)] group-hover:translate-x-8">→</span>
        <span className="absolute -translate-x-8 transition-transform duration-500 ease-[var(--ease-house)] group-hover:translate-x-0">→</span>
      </span>
      {children}
    </TLink>
  );
}

/* ---------- Infinite marquee strip ---------- */
export function Marquee({ items, speed = 35, className = "" }: { items: string[]; speed?: number; className?: string }) {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((it, i) => (
        <span key={i} className="flex items-center">
          <span className="mx-6 h-[3px] w-[3px] rounded-full bg-blue-500" />
          <span>{it}</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className={`overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)] ${className}`}>
      <div className="marquee" style={{ ["--marquee-speed" as string]: `${speed}s` }}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

/* ---------- Floating grey squares ---------- */
const SQUARES = [
  [26, 19, 16], [12, 24, 6], [59, 20, 10], [73, 22, 10], [92, 20, 9], [24, 52, 8], [38, 52, 12],
  [76, 50, 14], [98, 51, 12], [62, 83, 8], [80, 83, 12], [97, 85, 10], [3, 82, 12], [18, 86, 12], [38, 85, 8],
];
export function Squares({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
      {SQUARES.map(([x, y, s], i) => (
        <span
          key={i}
          className="absolute bg-zinc-500/50"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: s,
            height: s,
            opacity: 0.35 + ((i * 37) % 50) / 100,
            animation: `drift ${7 + (i % 5)}s ease-in-out ${-i * 0.7}s infinite`,
            ["--dx" as string]: `${((i * 13) % 17) - 8}px`,
            ["--dy" as string]: `${((i * 7) % 19) - 9}px`,
          }}
        />
      ))}
    </div>
  );
}

/* ---------- Small icons ---------- */
export function Icon({ name, className = "h-7 w-7" }: { name: string; className?: string }) {
  const p = { className, fill: "currentColor", "aria-hidden": true, viewBox: "0 0 24 24" } as const;
  switch (name) {
    case "github":
      return (
        <svg {...p}>
          <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.29-1.69-1.29-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.5 11.5 0 0 0 12 .5Z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg {...p}>
          <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
        </svg>
      );
    case "mail":
      return (
        <svg {...p} fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
          <path d="m3 6 9 7 9-7" />
        </svg>
      );
    case "file":
      return (
        <svg {...p} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h7" />
        </svg>
      );
    default:
      return null;
  }
}
