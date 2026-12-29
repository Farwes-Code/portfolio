"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { qualityTier } from "@/lib/quality";

const BASE = 12000;
const EDGES = 32; // a tesseract has 32 edges

const lgQuery = "(min-width: 1024px)";
const subscribeLg = (cb: () => void) => {
  const m = window.matchMedia(lgQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const noop = () => () => {};

type Kind = "tesseract" | "fabric";

/**
 * Thousands of small glowing particles, rendered with bloom, on large and capable
 * screens only. "tesseract": a rotating 4D hypercube (contact section).
 * "fabric": a rippling sheet bent by two drifting gravity wells (achievements).
 */
export function Swarm({ kind = "tesseract" }: { kind?: Kind }) {
  const lg = useSyncExternalStore(subscribeLg, () => window.matchMedia(lgQuery).matches, () => false);
  const tier = useSyncExternalStore(noop, () => (prefersReducedMotion() ? "low" : qualityTier()), () => "low" as const);
  if (!lg || tier === "low") return null;
  const scale = kind === "fabric" ? (tier === "high" ? 1.25 : 0.8) : tier === "high" ? 1 : 0.6;
  return <SwarmCanvas kind={kind} count={Math.round(BASE * scale)} />;
}

/** Fills `out` with particle i's position at time t; returns a 0..1 brightness. */
type Field = (i: number, t: number, out: { x: number; y: number; z: number }) => number;

function tesseract(count: number): Field {
  const perEdge = Math.max(1, Math.floor(count / EDGES));
  return (i, t, out) => {
    const e = Math.floor(i / perEdge) % EDGES;
    const along = ((i % perEdge) / perEdge) * 2 - 1;
    const axis = e % 4;
    const corner = Math.floor(e / 4);
    const sa = corner & 1 ? 1 : -1;
    const sb = corner & 2 ? 1 : -1;
    const sc = corner & 4 ? 1 : -1;
    const v = axis === 0 ? [along, sa, sb, sc] : axis === 1 ? [sa, along, sb, sc] : axis === 2 ? [sa, sb, along, sc] : [sa, sb, sc, along];
    const k = 1 + 0.3 * Math.sin(1.2 * t + i * 1e-4);
    let [x, y, z, w] = v.map((n) => n * k);
    const a1 = 0.8 * t;
    const a2 = a1 * 0.618;
    const a3 = a1 * 0.382;
    [x, w] = [x * Math.cos(a1) - w * Math.sin(a1), x * Math.sin(a1) + w * Math.cos(a1)];
    [y, z] = [y * Math.cos(a2) - z * Math.sin(a2), y * Math.sin(a2) + z * Math.cos(a2)];
    const jt = 0.18 * t;
    const nx = x * Math.cos(a3) - y * Math.sin(a3) + 0.16 * Math.sin(1.3 * i + jt);
    const ny = x * Math.sin(a3) + y * Math.cos(a3) + 0.16 * Math.cos(1.7 * i - jt);
    const nz = z + 0.16 * Math.sin(2.1 * i + jt);
    const p = 1 / (4 - w + 1e-4); // 4D → 3D perspective
    out.x = nx * p * 54;
    out.y = ny * p * 54;
    out.z = nz * p * 54;
    return Math.min(Math.max(0.55 + 0.55 * p, 0.4), 1);
  };
}

function fabric(count: number): Field {
  // Scatter the particles over a square sheet, the same way on every load.
  const gx = new Float32Array(count);
  const gy = new Float32Array(count);
  const frac = (v: number) => v - Math.floor(v);
  for (let i = 0; i < count; i++) {
    gx[i] = (frac(Math.sin(i * 12.9898) * 43758.5453) * 2 - 1) * 135;
    gy[i] = (frac(Math.sin(i * 78.233) * 12345.6789) * 2 - 1) * 135;
  }
  return (i, t, out) => {
    const s = 0.85 * t;
    // two wells drifting across the sheet
    const w1x = 135 * 0.4 * Math.sin(0.3 * s);
    const w1y = 135 * 0.4 * Math.cos(0.2 * s);
    const w2x = 135 * 0.3 * Math.sin(0.5 * s + 2);
    const w2y = 135 * 0.3 * Math.cos(0.4 * s + 1);
    const x = gx[i];
    const y = gy[i];
    let z = (Math.sin(x * 0.044 + s) + Math.sin(y * 0.044 - 0.8 * s)) * 6;
    const d1 = -7 / Math.sqrt((x - w1x) ** 2 + (y - w1y) ** 2 + 4);
    const d2 = -7 / Math.sqrt((x - w2x) ** 2 + (y - w2y) ** 2 + 4);
    z += d1 + d2;
    const twist = 1.3 * (d1 - d2); // the sheet swirls around each well
    out.x = x * Math.cos(twist) - y * Math.sin(twist);
    out.y = x * Math.sin(twist) + y * Math.cos(twist);
    out.z = z;
    return Math.min(0.5 + 0.5 * Math.min(Math.abs(z) / 10, 1), 1);
  };
}

function SwarmCanvas({ kind, count }: { kind: Kind; count: number }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { EffectComposer } = await import("three/examples/jsm/postprocessing/EffectComposer.js");
      const { RenderPass } = await import("three/examples/jsm/postprocessing/RenderPass.js");
      const { UnrealBloomPass } = await import("three/examples/jsm/postprocessing/UnrealBloomPass.js");
      if (disposed) return;

      const isFabric = kind === "fabric";
      const field = isFabric ? fabric(count) : tesseract(count);
      const size = () => ({ w: Math.max(1, el.clientWidth), h: Math.max(1, el.clientHeight) });
      let { w, h } = size();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x000000, isFabric ? 0.006 : 0.01);
      const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 2000);
      camera.position.set(0, 0, isFabric ? 100 : 108);
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block" });
      el.appendChild(renderer.domElement);

      const composer = new EffectComposer(renderer);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 1.35, 0.32, 0.05);
      composer.addPass(bloom);

      const geo = new THREE.ConeGeometry(0.1, 0.5, 4).rotateX(Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);

      const pos = Array.from({ length: count }, () => new THREE.Vector3((Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100));
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const target = new THREE.Vector3();
      const out = { x: 0, y: 0, z: 0 };
      const clock = new THREE.Clock();

      const step = () => {
        const t = clock.getElapsedTime();
        if (isFabric) mesh.rotation.y = 0.12 * t;
        for (let i = 0; i < count; i++) {
          const light = field(i, t, out);
          target.set(out.x, out.y, out.z);
          pos[i].lerp(target, 0.1);
          dummy.position.copy(pos[i]);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          color.setHSL(0.58, isFabric ? 0.14 : 0.18, light);
          mesh.setColorAt(i, color);
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        composer.render();
      };

      let raf = 0;
      let running = false;
      const loop = () => {
        step();
        raf = requestAnimationFrame(loop);
      };
      const io = new IntersectionObserver(([en]) => {
        if (en.isIntersecting && !running) {
          running = true;
          raf = requestAnimationFrame(loop);
        } else if (!en.isIntersecting) {
          running = false;
          cancelAnimationFrame(raf);
        }
      });
      io.observe(el);
      const ro = new ResizeObserver(() => {
        ({ w, h } = size());
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer.setSize(w, h);
      });
      ro.observe(el);

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        geo.dispose();
        mat.dispose();
        bloom.dispose();
        composer.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [kind, count]);

  return <div ref={host} aria-hidden className="h-full w-full" />;
}
