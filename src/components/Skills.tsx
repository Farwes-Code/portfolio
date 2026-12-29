"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { qualityTier } from "@/lib/quality";
import { SkillGraph } from "./SkillGraph";

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = LOWER.toUpperCase();

/** Letters turn into random letters of the same case, then settle left to right. */
function shuffle(el: HTMLElement, text: string, duration = 0.6) {
  const state = { p: 0 };
  return gsap.to(state, {
    p: 1,
    duration,
    ease: "none",
    onUpdate() {
      const locked = Math.floor(state.p * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (i < locked || !/[a-z]/i.test(ch)) out += ch;
        else out += (ch === ch.toUpperCase() ? UPPER : LOWER)[(Math.random() * 26) | 0];
      }
      el.textContent = out;
    },
    onComplete() {
      el.textContent = text;
    },
  });
}

export function SkillGrid({ skills }: { skills: { group: string; items: string[] }[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const blocks = Array.from(el.querySelectorAll<HTMLElement>("[data-skill]"));
    const tweens = new Map<HTMLElement, gsap.core.Tween>();
    const run = (p: HTMLElement, duration?: number) => {
      tweens.get(p)?.kill();
      tweens.set(p, shuffle(p, p.dataset.text ?? "", duration));
    };

    const ctx = gsap.context(() => {
      gsap.set(blocks, { y: 30, opacity: 0 });
      gsap.to(blocks, {
        y: 0,
        opacity: 1,
        duration: 0.9,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: el, start: "top 80%", once: true },
        onStart: () =>
          blocks.forEach((b, i) => {
            const p = b.querySelector<HTMLElement>("[data-text]");
            if (p) gsap.delayedCall(i * 0.08, () => run(p, 0.9));
          }),
      });
    }, el);

    // hovering a line shuffles it again
    const enter = (e: Event) => run(e.currentTarget as HTMLElement);
    const lines = Array.from(el.querySelectorAll<HTMLElement>("[data-text]"));
    lines.forEach((l) => l.addEventListener("pointerenter", enter));
    return () => {
      lines.forEach((l) => {
        l.removeEventListener("pointerenter", enter);
        l.textContent = l.dataset.text ?? "";
      });
      tweens.forEach((t) => t.kill());
      ctx.revert();
    };
  }, []);

  return (
    <div ref={root} className="mt-16 grid gap-x-12 gap-y-16 sm:grid-cols-2">
      {skills.map((s, i) => {
        const text = s.items.join(" · ");
        return (
          <div key={s.group} data-skill className="flex flex-col gap-3">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
              {String(i + 1).padStart(2, "0")} — {s.group}
            </h3>
            <p className="text-3xl font-semibold tracking-tight sm:text-4xl">
              <span className="sr-only">{text}</span>
              <span aria-hidden data-text={text} className="inline-block">
                {text}
              </span>
            </p>
          </div>
        );
      })}
    </div>
  );
}

const wideQuery = "(min-width: 640px)";
const subscribeWide = (cb: () => void) => {
  const m = window.matchMedia(wideQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const noop = () => () => {};

/** The constellation on capable screens; the plain grid on small, slow or reduced-motion ones. */
export function Skills({ skills }: { skills: { group: string; items: string[] }[] }) {
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(wideQuery).matches, () => false);
  const capable = useSyncExternalStore(noop, () => qualityTier() !== "low" && !prefersReducedMotion(), () => false);
  if (!wide || !capable) return <SkillGrid skills={skills} />;
  return (
    <>
      <ul className="sr-only">
        {skills.map((s) => (
          <li key={s.group}>
            {s.group}: {s.items.join(", ")}
          </li>
        ))}
      </ul>
      <SkillGraph skills={skills} />
    </>
  );
}
