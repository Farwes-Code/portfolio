"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { navLeft, navRight, profile } from "@/content/site";
import { gsap, prefersReducedMotion, scramble } from "@/lib/motion";
import { TLink } from "./Transition";
import { useLenis } from "./SmoothScroll";

/** Thin-stroke "MF" monogram. */
export function Monogram({ className = "h-7 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 50 32" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="miter" strokeLinecap="square" aria-hidden>
      <path d="M3 29 L9 4 L16 20 L23 4 L29 29" />
      <path d="M33 29 L39 4 H48" />
      <path d="M36 17 H45" />
    </svg>
  );
}

function NavLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  const text = useRef<HTMLSpanElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  // On hover the label scrambles into random glyphs and resolves left to right.
  const run = () => {
    const el = text.current;
    if (!el || prefersReducedMotion()) return;
    tween.current?.kill();
    tween.current = scramble(el, label.toUpperCase(), { duration: 0.55, chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ" }) as gsap.core.Tween;
  };
  useEffect(() => () => void tween.current?.kill(), []);
  return (
    <TLink
      href={href}
      aria-current={active ? "page" : undefined}
      onMouseEnter={run}
      onFocus={run}
      className="relative block py-1 text-sm font-medium uppercase tracking-[0.15em] text-white"
    >
      {/* the real label keeps the width fixed while the glyphs change */}
      <span className="invisible block">{label}</span>
      <span ref={text} aria-hidden className="absolute inset-x-0 top-1 block whitespace-nowrap">
        {label}
      </span>
      <span className="sr-only">{label}</span>
    </TLink>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const lenisRef = useLenis();

  // Close the mobile menu when the route changes (adjust state during render, no effect).
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const lenis = lenisRef?.current;
    const menu = menuRef.current;
    if (!menu) return;
    if (open) {
      lenis?.stop();
      gsap.set(menu, { visibility: "visible" });
      if (prefersReducedMotion()) return void gsap.set(menu, { clipPath: "inset(0 0 0% 0)" });
      gsap.fromTo(menu, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.8, ease: "power4.inOut" });
      gsap.fromTo(menu.querySelectorAll("[data-item]"), { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.06, delay: 0.3 });
    } else {
      lenis?.start();
      gsap.to(menu, {
        clipPath: "inset(0 0 100% 0)",
        duration: 0.6,
        ease: "power4.inOut",
        onComplete: () => void gsap.set(menu, { visibility: "hidden" }),
      });
    }
  }, [open, lenisRef]);

  const isActive = (href: string) => !href.includes("#") && pathname.startsWith(href);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50">
        <div className="grid grid-cols-3 items-center px-5 py-4 md:px-10">
          <nav className="hidden items-center gap-8 md:flex">
            {navLeft.map((n) => (
              <NavLink key={n.href} {...n} active={isActive(n.href)} />
            ))}
          </nav>
          <div className="md:hidden" />
          <div className="flex justify-center">
            <TLink href="/" aria-label={`${profile.name}, home`} className="text-white transition-opacity hover:opacity-70">
              <span className="nav-mark-float block"><Monogram /></span>
            </TLink>
          </div>
          <nav className="hidden items-center justify-end gap-8 md:flex">
            {navRight.map((n) => (
              <NavLink key={n.href} {...n} active={isActive(n.href)} />
            ))}
          </nav>
          <div className="flex justify-end md:hidden">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              className="relative z-[60] flex h-10 w-10 flex-col items-center justify-center gap-1.5"
            >
              <span className={`h-px w-6 bg-white transition-transform duration-500 ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
              <span className={`h-px w-6 bg-white transition-transform duration-500 ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
            </button>
          </div>
        </div>
      </header>

      <div
        ref={menuRef}
        className="fixed inset-0 z-[45] flex flex-col justify-between bg-black px-6 pb-10 pt-28 md:hidden"
        style={{ visibility: "hidden", clipPath: "inset(0 0 100% 0)" }}
      >
        <nav className="flex flex-col">
          {[{ label: "Home", href: "/" }, ...navLeft, ...navRight].map((n, i) => (
            <span key={n.href} className="overflow-hidden border-b border-white/10">
              <TLink data-item href={n.href} onClick={() => setOpen(false)} className="flex items-baseline justify-between py-4 font-display text-4xl uppercase">
                {n.label}
                <span className="font-mono text-xs text-zinc-500">0{i + 1}</span>
              </TLink>
            </span>
          ))}
        </nav>
        <p className="micro text-zinc-500">{profile.email}</p>
      </div>
    </>
  );
}
