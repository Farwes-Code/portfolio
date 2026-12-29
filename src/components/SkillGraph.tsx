"use client";

import { useEffect, useRef, useState } from "react";

type Skill = { group: string; items: string[] };
type Kind = "core" | "hub" | "leaf";
type Node = {
  kind: Kind;
  label: string;
  cat: number;
  ax: number; // anchor from the initial layout
  ay: number;
  hx: number; // settled home
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ph: number; // wobble phase
  r: number;
  lw: number; // label width
  lh: number; // label height (font size)
};
type Link = { a: Node; b: Node; t: number; speed: number };

const TAU = Math.PI * 2;
const MONOGRAM = ["M3 29 L9 4 L16 20 L23 4 L29 29", "M33 29 L39 4 H48", "M36 17 H45"];

// Small deterministic PRNG, so the layout is the same on every visit.
function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
function rng(seed: number) {
  let t = seed >>> 0 || 1;
  return () => {
    t ^= t << 13;
    t ^= t >>> 17;
    t ^= t << 5;
    return (t >>> 0) / 4294967296;
  };
}
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Skills as a constellation: one core, a hub per group, a leaf per skill.
 * Pulses run along the links; moving the cursor near a link lights up its group.
 */
export function SkillGraph({ skills }: { skills: Skill[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const total = skills.reduce((n, s) => n + s.items.length, 0);

  useEffect(() => {
    const box = wrap.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !canvas || !ctx) return;
    const font = getComputedStyle(canvas).fontFamily || "system-ui, sans-serif";
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const mono = MONOGRAM.map((d) => new Path2D(d));

    let W = 0;
    let H = 0;
    let raf = 0;
    let running = false;
    let seen = false;
    let intro = 0; // 0 → 1 while the graph unfolds
    let time = 0;
    let last = 0;
    let shown = -2;
    const nodes: Node[] = [];
    const links: Link[] = [];
    const mouse = { x: -1e4, y: -1e4, on: false };
    const core: Node = { kind: "core", label: "", cat: -1, ax: 0, ay: 0, hx: 0, hy: 0, x: 0, y: 0, vx: 0, vy: 0, ph: 0, r: 20, lw: 0, lh: 0 };

    const halfW = (n: Node) => Math.max(n.lw, n.r * 2) / 2 + 16;
    const top = (n: Node) => n.y - n.r - 16;
    const bottom = (n: Node) => n.y + n.r + 7 + n.lh + 16;
    const text = (n: Node) => (n.kind === "hub" ? n.label.toUpperCase() : n.label);

    // One pass of layout relaxation: pull toward the anchor, push label boxes apart.
    const relax = (pull: boolean) => {
      if (pull)
        for (const n of nodes) {
          if (n.kind === "core") continue;
          n.x += (n.ax - n.x) * 0.05;
          n.y += (n.ay - n.y) * 0.05;
        }
      for (let i = 0; i < nodes.length; i++)
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const ox = Math.min(a.x + halfW(a), b.x + halfW(b)) - Math.max(a.x - halfW(a), b.x - halfW(b));
          const oy = Math.min(bottom(a), bottom(b)) - Math.max(top(a), top(b));
          if (ox <= 0 || oy <= 0) continue;
          if (ox < oy) {
            const d = ox / 2 + 0.5;
            const s = a.x <= b.x ? 1 : -1;
            if (a.kind !== "core") a.x -= s * d;
            if (b.kind !== "core") b.x += s * d;
          } else {
            const d = oy / 2 + 0.5;
            const s = a.y <= b.y ? 1 : -1;
            if (a.kind !== "core") a.y -= s * d;
            if (b.kind !== "core") b.y += s * d;
          }
        }
      // keep labels off other links
      for (const n of nodes) {
        if (n.kind === "core") continue;
        const cy = n.y + (n.lh + 7) / 2;
        for (const l of links) {
          if (l.a === n || l.b === n) continue;
          const d = segDist(n.x, cy, l.a.x, l.a.y, l.b.x, l.b.y);
          if (d < 14 && d > 0.01) {
            const dx = l.b.x - l.a.x;
            const dy = l.b.y - l.a.y;
            const len = Math.hypot(dx, dy) || 1;
            let nx = -dy / len;
            let ny = dx / len;
            if ((n.x - l.a.x) * nx + (cy - l.a.y) * ny < 0) {
              nx = -nx;
              ny = -ny;
            }
            n.x += nx * (14 - d) * 0.8;
            n.y += ny * (14 - d) * 0.8;
          }
        }
      }
      for (const n of nodes) {
        if (n.kind === "core") continue;
        n.x = clamp(n.x, 8 + halfW(n), W - 8 - halfW(n));
        n.y = clamp(n.y, 8 + n.r + 16, H - 8 - n.r - 7 - n.lh - 16);
      }
    };

    const layout = () => {
      const rect = box.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, rect.width);
      const count = 1 + skills.length + total;
      H = clamp((W >= 1024 ? 680 : 560) + 15 * Math.max(0, count - 14), 560, 960);
      canvas.style.height = `${H}px`;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      nodes.length = 0;
      links.length = 0;
      const cx = W / 2;
      const cy = H / 2;
      Object.assign(core, { ax: cx, ay: cy, hx: cx, hy: cy, x: cx, y: cy });
      nodes.push(core);
      const span = Math.min(W, H);
      // each group gets a slice of the circle sized by how many skills it holds
      const weight = (s: Skill) => s.items.length + 2;
      const wsum = skills.reduce((t, s) => t + weight(s), 0);
      let acc = 0;
      const dense = total > 24;
      skills.forEach((s, gi) => {
        const r = rng(hash(s.group) ^ (gi * 0x9e3779b1));
        const slice = (weight(s) / wsum) * TAU;
        const ang = (acc / wsum) * TAU + slice / 2 - Math.PI / 2 + (r() - 0.5) * slice * 0.2;
        acc += weight(s);
        const reach = dense ? 0.3 : 0.235;
        const hx = cx + Math.cos(ang) * W * reach * (0.9 + 0.25 * r());
        const hy = cy + Math.sin(ang) * H * (dense ? 0.3 : 0.255) * (0.9 + 0.25 * r());
        const hub: Node = { kind: "hub", label: s.group, cat: gi, ax: hx, ay: hy, hx, hy, x: hx, y: hy, vx: 0, vy: 0, ph: r() * TAU, r: 5, lw: 0, lh: 12 };
        nodes.push(hub);
        links.push({ a: core, b: hub, t: r(), speed: 0.16 });
        const out = Math.atan2(hy - cy, hx - cx);
        const m = s.items.length;
        s.items.forEach((item, ii) => {
          const q = rng(hash(item) ^ (gi * 0x27d4eb2f) ^ (ii * 0x165667b1));
          // fan the leaves outward; big groups get a tighter fan and two staggered rings
          const fan = Math.min(2.7, Math.max(1.2, slice * 1.6));
          const step = m > 1 ? Math.min(0.85, fan / (m - 1)) : 0;
          const a = out + (ii - (m - 1) / 2) * step + (q() - 0.5) * step * 0.35;
          const ring = m > 4 ? (ii % 2 ? 1.32 : 0.92) : 0.85 + 0.4 * q();
          const d = span * 0.17 * ring;
          const lx = hx + Math.cos(a) * d;
          const ly = hy + Math.sin(a) * d;
          const leaf: Node = { kind: "leaf", label: item, cat: gi, ax: lx, ay: ly, hx: lx, hy: ly, x: lx, y: ly, vx: 0, vy: 0, ph: q() * TAU, r: 3, lw: 0, lh: 15 };
          nodes.push(leaf);
          links.push({ a: hub, b: leaf, t: q(), speed: 0.3 + (ii % 3) * 0.08 });
        });
      });
      for (const n of nodes) {
        ctx.font = `700 ${n.lh}px ${font}`;
        n.lw = n.kind === "core" ? 0 : ctx.measureText(text(n)).width;
      }
      for (let i = 0; i < 260; i++) relax(true);
      for (let i = 0; i < 160; i++) relax(false);
      // spread out to use the space, if there is room
      let ex = 1;
      let ey = 1;
      for (const n of nodes) {
        ex = Math.max(ex, Math.abs(n.x - cx) + halfW(n));
        ey = Math.max(ey, cy - top(n), bottom(n) - cy);
      }
      const grow = Math.min(1.45, (cx - 12) / ex, (cy - 12) / ey);
      for (const n of nodes) {
        if (grow > 1.001 && n.kind !== "core") {
          n.x = cx + (n.x - cx) * grow;
          n.y = cy + (n.y - cy) * grow;
        }
        n.hx = n.x;
        n.hy = n.y;
        n.vx = n.vy = 0;
        if (!seen && n.kind !== "core") {
          // unfold from the core
          n.x = cx;
          n.y = cy;
        }
      }
    };

    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      time += dt;
      if (seen && intro < 1) intro = Math.min(1, intro + dt * 1.1);
      const e = intro * intro * (3 - 2 * intro);
      ctx.clearRect(0, 0, W, H);

      // springs, wobble and cursor push
      for (const n of nodes) {
        if (n.kind === "core") continue;
        const tx = n.hx + Math.cos(time * 0.5 + n.ph) * 2 * e;
        const ty = n.hy + Math.sin(time * 0.45 + n.ph) * 2 * e;
        n.vx += (tx - n.x) * 0.02;
        n.vy += (ty - n.y) * 0.02;
        if (mouse.on) {
          const dx = n.x - mouse.x;
          const dy = n.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 110 * 110) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / 110) * 3.2;
            n.vx += (dx / d) * f;
            n.vy += (dy / d) * f;
          }
        }
        n.vx *= 0.86;
        n.vy *= 0.86;
        n.x += n.vx;
        n.y += n.vy;
      }

      // which group is lit: the link nearest the cursor, or a slow cycle on touch screens
      let lit = -1;
      if (hover && mouse.on && intro > 0.4) {
        let best = 48;
        for (const l of links) {
          const d = segDist(mouse.x, mouse.y, l.a.x, l.a.y, l.b.x, l.b.y);
          if (d < best) {
            best = d;
            lit = l.b.cat;
          }
        }
      } else if (!hover && intro > 0.6) lit = Math.floor(time / 1.9) % skills.length;

      for (const l of links) {
        const on = lit >= 0 && l.b.cat === lit;
        ctx.strokeStyle = on ? "rgba(96,165,250,0.75)" : `rgba(128,148,182,${0.32 * e})`;
        ctx.lineWidth = on ? 2.6 : 1.7;
        ctx.beginPath();
        ctx.moveTo(l.a.x, l.a.y);
        ctx.lineTo(l.b.x, l.b.y);
        ctx.stroke();
        if (intro > 0.5) {
          l.t = (l.t + l.speed * dt) % 1;
          ctx.fillStyle = on ? "rgba(191,219,254,0.98)" : "rgba(96,165,250,0.65)";
          ctx.beginPath();
          ctx.arc(l.a.x + (l.b.x - l.a.x) * l.t, l.a.y + (l.b.y - l.a.y) * l.t, on ? 3 : 2, 0, TAU);
          ctx.fill();
        }
      }

      // core: breathing halo, expanding ring, monogram
      const R = core.r;
      const breath = 0.5 + 0.5 * Math.sin(time * 1.7);
      ctx.beginPath();
      ctx.arc(core.x, core.y, R + 9 + 8 * breath, 0, TAU);
      ctx.fillStyle = `rgba(59,130,246,${0.05 + 0.13 * breath})`;
      ctx.fill();
      const ring = (time * 0.55) % 1;
      ctx.beginPath();
      ctx.arc(core.x, core.y, R + 2 + 26 * ring, 0, TAU);
      ctx.strokeStyle = `rgba(59,130,246,${(1 - ring) * 0.5})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(core.x, core.y, R, 0, TAU);
      ctx.fillStyle = "#08080a";
      ctx.fill();
      ctx.strokeStyle = "rgba(59,130,246,0.75)";
      ctx.stroke();
      ctx.save();
      ctx.translate(core.x - 25 * 0.45, core.y - 16 * 0.45); // monogram viewBox is 50×32
      ctx.scale(0.45, 0.45);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 5;
      ctx.lineJoin = "miter";
      for (const p of mono) ctx.stroke(p);
      ctx.restore();

      // nodes and labels
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const n of nodes) {
        if (n.kind === "core") continue;
        const on = lit >= 0 && n.cat === lit;
        const hub = n.kind === "hub";
        if (on) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + 7, 0, TAU);
          ctx.fillStyle = hub ? "rgba(59,130,246,0.16)" : "rgba(255,255,255,0.10)";
          ctx.fill();
        }
        ctx.globalAlpha = e;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, TAU);
        ctx.fillStyle = hub ? "#3b82f6" : on ? "#ffffff" : "#d4d4d8";
        ctx.fill();
        if (hub) {
          ctx.strokeStyle = "rgba(59,130,246,0.4)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + 3, 0, TAU);
          ctx.stroke();
        }
        ctx.font = `700 ${n.lh}px ${font}`;
        ctx.fillStyle = on ? (hub ? "#dbeafe" : "#ffffff") : "#a1a1aa";
        ctx.fillText(text(n), n.x, n.y + n.r + 7);
        ctx.globalAlpha = 1;
      }

      if (lit !== shown) {
        shown = lit;
        setActive(lit >= 0 ? skills[lit].group : null);
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const move = (ev: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = ev.clientX - r.left;
      mouse.y = ev.clientY - r.top;
      mouse.on = true;
    };
    const leave = () => {
      mouse.on = false;
      mouse.x = mouse.y = -1e4;
    };
    if (hover) {
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerleave", leave);
    }
    const io = new IntersectionObserver(
      ([en]) => {
        if (en.isIntersecting) {
          seen = true;
          start();
        } else stop();
      },
      { threshold: 0.06 },
    );
    io.observe(box);
    let resizeFrame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(layout);
    });
    ro.observe(box);
    layout();
    // label widths depend on the web font: measure again once it has loaded
    let alive = true;
    document.fonts?.ready.then(() => {
      if (alive) layout();
    });
    return () => {
      alive = false;
      stop();
      cancelAnimationFrame(resizeFrame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [skills, total]);

  return (
    <div ref={wrap} aria-hidden className="relative mt-16">
      <div className="pointer-events-none absolute left-0 top-0 z-10 font-mono text-[0.625rem] uppercase tracking-[0.15em] text-zinc-600">
        Move cursor near a link to trace
      </div>
      <div className="pointer-events-none absolute right-0 top-0 z-10 text-right font-mono text-[0.625rem] uppercase tracking-[0.15em] text-zinc-600">
        {active ? (
          <span className="text-blue-400">› {active}</span>
        ) : (
          <span>
            {skills.length} clusters · {total} nodes
          </span>
        )}
      </div>
      <canvas ref={canvasRef} className="block w-full" />
    </div>
  );
}
