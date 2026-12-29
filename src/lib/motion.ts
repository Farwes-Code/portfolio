"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/** House style: every timing and easing is defined once, here. */
export const tokens = {
  ease: "expo.out",
  easeInOut: "power4.inOut",
  dur: { xs: 0.25, sm: 0.5, md: 0.9, lg: 1.4 },
  stagger: 0.06,
};

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>_-=+*#";

/**
 * Per-character decode that locks left-to-right.
 * Writes into `el` (an aria-hidden layer); the real text stays the accessible name.
 */
export function scramble(el: HTMLElement, text: string, opts: { duration?: number; delay?: number; chars?: string } = {}) {
  const duration = opts.duration ?? 1.1;
  const glyphs = opts.chars ?? GLYPHS;
  if (prefersReducedMotion()) {
    el.textContent = text;
    return gsap.set(el, {});
  }
  const state = { p: 0 };
  return gsap.to(state, {
    p: 1,
    duration,
    delay: opts.delay ?? 0,
    ease: "power2.out",
    onUpdate() {
      const locked = Math.floor(state.p * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (i < locked || ch === " ") out += ch;
        else out += glyphs[(Math.random() * glyphs.length) | 0];
      }
      el.textContent = out;
    },
    onComplete() {
      el.textContent = text;
    },
  });
}

/** Lines/words that slide up from a mask. Targets should sit inside overflow-hidden parents. */
export function revealUp(targets: gsap.TweenTarget, trigger?: Element, delay = 0) {
  if (prefersReducedMotion()) return gsap.set(targets, { yPercent: 0, opacity: 1 });
  return gsap.fromTo(
    targets,
    { yPercent: 110, opacity: 0 },
    {
      yPercent: 0,
      opacity: 1,
      duration: tokens.dur.lg,
      ease: tokens.ease,
      stagger: tokens.stagger * 1.5,
      delay,
      scrollTrigger: trigger ? { trigger, start: "top 85%", once: true } : undefined,
    },
  );
}

/** Fade + rise for blocks as they enter the viewport. */
export function fadeIn(targets: gsap.TweenTarget, trigger?: Element) {
  if (prefersReducedMotion()) return gsap.set(targets, { y: 0, opacity: 1 });
  return gsap.fromTo(
    targets,
    { y: 40, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: tokens.dur.md,
      ease: tokens.ease,
      stagger: tokens.stagger,
      scrollTrigger: trigger ? { trigger, start: "top 85%", once: true } : undefined,
    },
  );
}

export { gsap, ScrollTrigger };
