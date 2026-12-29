"use client";

import { useEffect, useRef, useState } from "react";
import type { Project } from "@/content/site";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion";
import type { Shape } from "./Scene";
import { TLink } from "./Transition";
import { Icon, Squares } from "./ui";
import { ProjectArt, Scene3D } from "./Visuals";

const SHAPES: Shape[] = ["icosa", "dodeca", "octa", "crystal", "icosa", "dodeca"];
const GAP = 360; // px between titles in the rolling list

/** Pinned showcase: titles roll on the left, a halftone solid in the middle, the active card on the right. */
export function ProjectShowcase({ projects }: { projects: Project[] }) {
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const n = projects.length;

  useEffect(() => {
    const el = section.current;
    const ul = list.current;
    if (!el || !ul) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (s) => {
        const f = s.progress * (n - 1);
        gsap.set(ul, { y: -f * GAP });
        const idx = Math.round(f);
        setActive((a) => (a === idx ? a : idx));
        ul.querySelectorAll<HTMLElement>("[data-title]").forEach((t, i) => {
          const d = Math.abs(i - f);
          // white when active, then light grey, then mid grey further away
          const v = d <= 1 ? 255 - 85 * d : Math.max(107, 170 - 63 * (d - 1));
          t.style.color = `rgb(${v | 0},${(v + 2) | 0},${(v + 6 > 255 ? 255 : v + 6) | 0})`;
        });
      },
    });
    return () => st.kill();
  }, [n]);

  const p = projects[active];

  return (
    <section ref={section} style={{ height: `${n * 90 + 40}vh` }} className="relative">
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        {/* rolling titles */}
        <div className="absolute inset-y-0 left-5 z-10 overflow-hidden pt-[30vh] [mask-image:linear-gradient(transparent_6%,black_24%,black_82%,transparent)] md:left-10">
          <ol ref={list}>
            {projects.map((x, i) => (
              <li key={x.slug} data-title style={{ height: GAP, color: i === 0 ? "#fff" : i === 1 ? "rgb(170,172,176)" : "rgb(107,114,128)" }}>
                <TLink href={`/projects/${x.slug}`} className="flex items-baseline gap-6">
                  <span className="font-mono text-sm">{String(i + 1).padStart(2, "0")}</span>
                  <span className="max-w-[11ch] text-5xl font-semibold leading-[0.95] tracking-[-0.025em] md:max-w-[30rem] md:text-7xl">{x.title}</span>
                </TLink>
              </li>
            ))}
          </ol>
        </div>

        {/* halftone solid */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[min(60vh,34rem)] w-[min(60vh,34rem)] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 opacity-60 md:opacity-100">
          <Squares className="-inset-[12%]!" />
          <Scene3D shape={SHAPES[active % SHAPES.length]} wire={active % 2 === 0} fov={34} />
        </div>

        {/* active card */}
        <div className="absolute bottom-10 left-5 right-5 z-10 md:bottom-auto md:left-auto md:right-[11%] md:top-[36%] md:w-[24rem]">
          <ProjectCard project={p} index={active} />
        </div>
      </div>
    </section>
  );
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return;
    gsap.fromTo(ref.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, ease: "expo.out" });
  }, [index]);
  return (
    <div ref={ref}>
      <TLink href={`/projects/${project.slug}`} className="block aspect-[385/161] overflow-hidden rounded-2xl border border-white/10">
        <ProjectArt project={project} />
      </TLink>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm">
            <span className="font-mono text-zinc-500">{String(index + 1).padStart(2, "0")}</span>{" "}
            <span className="font-semibold">{project.title}</span>
          </p>
          <p className="mt-2 text-sm text-zinc-400">{project.short}</p>
          <p className="mt-1.5 font-mono text-[0.68rem] uppercase tracking-[0.15em] text-zinc-500">{project.stack.slice(0, 3).join(" · ")}</p>
        </div>
        <TLink
          href={project.github}
          aria-label={`${project.title} on GitHub`}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black transition-colors hover:border-blue-500 hover:text-blue-400"
        >
          <Icon name="github" className="h-6 w-6" />
        </TLink>
      </div>
    </div>
  );
}
