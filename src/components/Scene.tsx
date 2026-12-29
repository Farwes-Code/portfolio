"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { gsap, prefersReducedMotion } from "@/lib/motion";

const vert = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// High-contrast halftone: white dots on black, dot radius driven by light.
const frag = /* glsl */ `
  uniform float uClip;
  uniform float uDot;
  uniform float uSolid;
  uniform float uSolidV;
  uniform float uGamma;
  uniform float uFloor;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    if (vWorld.y > uClip) discard; // reveal from the top down
    if (vWorld.y < uFloor) discard; // erase from the bottom up (exit)
    vec3 L = normalize(vec3(-0.35, 0.9, 0.6));
    vec3 F = normalize(vec3(0.5, -0.5, 0.7)); // dim fill from below-front
    float diff = max(dot(vNormal, L), 0.0);
    float fill = max(dot(vNormal, F), 0.0) * 0.42;
    float rim = pow(1.0 - abs(vNormal.z), 3.0) * 0.35;
    float I = clamp(diff * 1.05 + fill + rim, 0.0, 1.0);

    vec2 g = fract(gl_FragCoord.xy / uDot) - 0.5;
    float r = length(g);
    float radius = mix(0.0, 0.62, pow(I, uGamma));
    float dotMask = 1.0 - smoothstep(radius - 0.06, radius + 0.02, r);
    // the brightest areas read as flat tone, the rest as dots
    float v = I > uSolid ? uSolidV : dotMask;
    // bright scan line along the erasing edge
    float edge = 1.0 - smoothstep(0.0, 0.06, vWorld.y - uFloor);
    gl_FragColor = vec4(vec3(max(v, edge)), 1.0);
  }
`;

function bipyramid(sides: number, radius: number, height: number) {
  // A tall faceted crystal.
  const pts: number[] = [];
  const top = new THREE.Vector3(0, height, 0);
  const bot = new THREE.Vector3(0, -height * 0.8, 0);
  const ring = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * radius, height * 0.12, Math.sin(a) * radius);
  });
  for (let i = 0; i < sides; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % sides];
    pts.push(...top.toArray(), ...b.toArray(), ...a.toArray());
    pts.push(...bot.toArray(), ...a.toArray(), ...b.toArray());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  g.computeVertexNormals();
  return g;
}

export type Shape = "icosa" | "dodeca" | "octa" | "crystal" | "robot";

function makeGeometry(shape: Shape) {
  let base: THREE.BufferGeometry;
  if (shape === "icosa") base = new THREE.IcosahedronGeometry(1.5, 0);
  else if (shape === "dodeca") base = new THREE.DodecahedronGeometry(1.45, 0);
  else if (shape === "octa") base = new THREE.OctahedronGeometry(1.6, 0);
  else base = bipyramid(7, 1.05, 1.9);
  const solid = base.index ? base.toNonIndexed() : base;
  solid.computeVertexNormals();
  const edges = new THREE.EdgesGeometry(base, 1);
  return { solid, edges };
}

function Model({ shape, clip, edge, wire }: { shape: Shape; clip: RefObject<number>; edge: RefObject<number>; wire: boolean }) {
  const group = useRef<THREE.Group>(null);
  const shader = useRef<THREE.ShaderMaterial>(null);
  const lineMat = useRef<THREE.LineBasicMaterial>(null);
  const { viewport } = useThree();
  const { solid, edges } = useMemo(() => makeGeometry(shape === "robot" ? "crystal" : shape), [shape]);
  const uniforms = useMemo(() => ({ uClip: { value: -4 }, uDot: { value: 5 }, uSolid: { value: 0.86 }, uSolidV: { value: 0.44 }, uGamma: { value: 1.15 }, uFloor: { value: -9 } }), []);
  const planes = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, -1, 0), -4)], []);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const y = clip.current;
    if (shader.current) {
      shader.current.uniforms.uClip.value = y;
      shader.current.uniforms.uDot.value = 9 * state.gl.getPixelRatio();
    }
    const lm = lineMat.current;
    if (lm) {
      // the wireframe leads the halftone fill and is bright until the fill catches up
      const e = Math.max(edge.current, y);
      if (lm.clippingPlanes?.[0]) lm.clippingPlanes[0].constant = e;
      const rest = wire ? 0.5 : 0.22;
      const filling = Math.min(1, Math.max(0, (y + 2) / 4)); // 0 while hidden, 1 once filled
      lm.opacity = rest + (0.75 - rest) * (1 - filling);
    }
    if (prefersReducedMotion()) return;
    g.rotation.y += dt * 0.18;
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.25 + state.pointer.y * -0.3, 2.5, dt);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, state.pointer.x * -0.2, 2.5, dt);
    g.position.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.06;
  });

  const scale = Math.min(1, viewport.width / 4.2);
  return (
    <group ref={group} scale={scale}>
      <mesh geometry={solid}>
        <shaderMaterial ref={shader} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial ref={lineMat} color="#ffffff" transparent opacity={wire ? 0.5 : 0.22} clippingPlanes={planes} />
      </lineSegments>
    </group>
  );
}


/* ---------- An original toy robot, built from primitives ---------- */
type Part = THREE.BufferGeometry;
const at = (g: Part, x: number, y: number, z: number, rx = 0, rz = 0) => {
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
};
const merge = (parts: Part[]) => {
  const clean = parts.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (k !== "position" && k !== "normal") n.deleteAttribute(k);
    return n;
  });
  return mergeGeometries(clean)!;
};

class Helix extends THREE.Curve<THREE.Vector3> {
  getPoint(t: number, out = new THREE.Vector3()) {
    const a = t * Math.PI * 2 * 7;
    return out.set(Math.cos(a) * 0.07, t * 0.5, Math.sin(a) * 0.07);
  }
}

function buildRobot() {
  const body = merge([
    // dome head + jaw
    at(new THREE.SphereGeometry(0.6, 40, 28, 0, Math.PI * 2, 0, Math.PI / 2), 0, 1.12, 0),
    at(new THREE.CylinderGeometry(0.6, 0.56, 0.34, 40), 0, 0.95, 0),
    at(new THREE.TorusGeometry(0.6, 0.035, 10, 48), 0, 1.12, 0, Math.PI / 2),
    // ear pods
    at(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 20), 0.63, 1.02, 0, 0, Math.PI / 2),
    at(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 20), -0.63, 1.02, 0, 0, Math.PI / 2),
    // antenna
    at(new THREE.TubeGeometry(new Helix(), 120, 0.018, 6), 0.32, 1.55, 0, 0, -0.45),
    at(new THREE.SphereGeometry(0.06, 12, 10), 0.56, 2.0, 0),
    // neck
    at(new THREE.CylinderGeometry(0.2, 0.24, 0.16, 24), 0, 0.72, 0),
    // torso drum with rings
    at(new THREE.CylinderGeometry(0.62, 0.58, 0.95, 40), 0, 0.17, 0),
    at(new THREE.TorusGeometry(0.63, 0.04, 10, 48), 0, 0.62, 0, Math.PI / 2),
    at(new THREE.TorusGeometry(0.6, 0.04, 10, 48), 0, -0.28, 0, Math.PI / 2),
    // chest panel and buttons
    at(new THREE.BoxGeometry(0.46, 0.3, 0.1), 0, 0.3, 0.58),
    at(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16), -0.12, 0.02, 0.6, Math.PI / 2),
    at(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16), 0.12, 0.02, 0.6, Math.PI / 2),
    // hips
    at(new THREE.BoxGeometry(0.86, 0.22, 0.56), 0, -0.44, 0),
    // legs
    at(new THREE.CylinderGeometry(0.14, 0.16, 0.5, 20), -0.25, -0.78, 0),
    at(new THREE.CylinderGeometry(0.14, 0.16, 0.5, 20), 0.25, -0.78, 0),
    at(new THREE.BoxGeometry(0.4, 0.2, 0.62), -0.27, -1.12, 0.08),
    at(new THREE.BoxGeometry(0.4, 0.2, 0.62), 0.27, -1.12, 0.08),
  ]);
  // one arm, pivoting at the shoulder (origin); mirrored for the other side
  const arm = merge([
    at(new THREE.SphereGeometry(0.17, 20, 14), 0, 0, 0),
    at(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 18), 0, -0.24, 0),
    at(new THREE.SphereGeometry(0.14, 18, 12), 0, -0.46, 0),
    at(new THREE.BoxGeometry(0.3, 0.5, 0.3), 0, -0.76, 0),
    at(new THREE.BoxGeometry(0.32, 0.05, 0.32), 0, -0.66, 0),
    at(new THREE.BoxGeometry(0.32, 0.05, 0.32), 0, -0.86, 0),
    at(new THREE.BoxGeometry(0.07, 0.2, 0.18), -0.09, -1.1, 0),
    at(new THREE.BoxGeometry(0.07, 0.2, 0.18), 0.09, -1.1, 0),
  ]);
  return {
    body,
    bodyEdges: new THREE.EdgesGeometry(body, 35),
    arm,
    armEdges: new THREE.EdgesGeometry(arm, 35),
  };
}

function Robot({ clip, floor, onPick }: { clip: RefObject<number>; floor: RefObject<number>; onPick?: () => void }) {
  const group = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const lineMat = useRef<THREE.LineBasicMaterial>(null);
  const { viewport } = useThree();
  const geo = useMemo(() => buildRobot(), []);
  // One uniforms object shared by every part, so one update moves them all.
  const uniforms = useMemo(() => ({ uClip: { value: -4 }, uDot: { value: 5 }, uSolid: { value: 0.94 }, uSolidV: { value: 1 }, uGamma: { value: 2.5 }, uFloor: { value: -9 } }), []);
  const planes = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, -1, 0), -4), new THREE.Plane(new THREE.Vector3(0, 1, 0), 9)], []);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const y = clip.current;
    const f = floor.current;
    const dot = 5.5 * state.gl.getPixelRatio();
    // Each part's material holds its own copy of the uniforms: update them all.
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m instanceof THREE.ShaderMaterial) {
        m.uniforms.uClip.value = y;
        m.uniforms.uDot.value = dot;
        m.uniforms.uFloor.value = f;
      }
    });
    const cp = lineMat.current?.clippingPlanes;
    if (cp) {
      cp[0].constant = y; // keep y <= clip
      cp[1].constant = -f; // keep y >= floor
    }
    if (prefersReducedMotion()) return;
    const t = state.clock.elapsedTime;
    // turn toward the cursor, with a slow idle look-around
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, state.pointer.x * 0.55 + Math.sin(t * 0.35) * 0.18, 2.5, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.08 + state.pointer.y * -0.18, 2.5, dt);
    g.position.y = -0.3 + Math.sin(t * 1.1) * 0.04;
    // idle arm sway
    if (armL.current) armL.current.rotation.z = -0.18 + Math.sin(t * 1.3) * 0.08;
    if (armR.current) armR.current.rotation.z = 0.18 - Math.sin(t * 1.3 + 0.8) * 0.08;
  });

  const mat = <shaderMaterial vertexShader={vert} fragmentShader={frag} uniforms={uniforms} />;
  const scale = Math.min(1.12, viewport.width / 3.2);
  return (
    <group
      ref={group}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        onPick?.();
      }}
      onPointerOver={() => onPick && (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <mesh geometry={geo.body}>{mat}</mesh>
      <lineSegments geometry={geo.bodyEdges}>
        <lineBasicMaterial ref={lineMat} color="#ffffff" transparent opacity={0.35} clippingPlanes={planes} />
      </lineSegments>
      {/* visor */}
      <mesh position={[0, 1.02, 0.5]}>
        <boxGeometry args={[0.78, 0.16, 0.2]} />
        <meshBasicMaterial color="#000" clippingPlanes={planes} />
      </mesh>
      {[
        { ref: armL, x: -0.8 },
        { ref: armR, x: 0.8 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, 0.5, 0]}>
          <mesh geometry={geo.arm}>{mat}</mesh>
          <lineSegments geometry={geo.armEdges}>
            <lineBasicMaterial color="#ffffff" transparent opacity={0.35} clippingPlanes={planes} />
          </lineSegments>
        </group>
      ))}
    </group>
  );
}

function initialDpr() {
  const cores = navigator.hardwareConcurrency ?? 4;
  const mobile = window.matchMedia("(pointer: coarse)").matches;
  return Math.min(window.devicePixelRatio, mobile || cores <= 4 ? 1.25 : 1.75);
}

/**
 * Halftone 3D object. It scans in from the top; when `shape` changes the old
 * one is swept out and the new one scanned in.
 */
export default function Scene({ shape = "crystal", wire = false, fov = 38, href }: { shape?: Shape; wire?: boolean; fov?: number; href?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [dpr, setDpr] = useState(initialDpr);
  const [shown, setShown] = useState<Shape>(shape);
  const shownRef = useRef<Shape>(shape);
  const clip = useRef(-4);
  const edge = useRef(-4); // wireframe reveal line, runs ahead of the fill
  const floor = useRef(-9);
  const router = useRouter();
  const leaving = useRef(false);

  // Clicking the object erases it from the bottom up, then opens `href`.
  const pick = href
    ? () => {
        if (leaving.current) return;
        leaving.current = true;
        router.prefetch(href);
        if (prefersReducedMotion()) return router.push(href);
        const st = { y: -2.4 };
        gsap.to(st, {
          y: 2.6,
          duration: 0.95,
          ease: "power2.in",
          onUpdate: () => void (floor.current = st.y),
          onComplete: () => {
            document.body.style.cursor = "";
            router.push(href);
          },
        });
      }
    : undefined;

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  useEffect(() => {
    const st = { y: clip.current };
    const ed = { y: edge.current };
    const swap = shownRef.current !== shape;
    const tl = gsap.timeline();
    if (prefersReducedMotion()) {
      tl.call(() => {
        clip.current = 4;
        edge.current = 4;
        shownRef.current = shape;
        setShown(shape);
      });
      return () => void tl.kill();
    }
    if (swap) {
      tl.to(st, { y: -4, duration: 0.55, ease: "power2.in", onUpdate: () => void (clip.current = st.y) });
      tl.to(ed, { y: -4, duration: 0.55, ease: "power2.in", onUpdate: () => void (edge.current = ed.y) }, "<");
      tl.call(() => {
        shownRef.current = shape;
        setShown(shape);
      });
    }
    const start = tl.duration() + (swap ? 0.05 : 0.3);
    // wireframe draws in first, then the halftone fill follows it down
    tl.to(ed, { y: 4, duration: swap ? 0.7 : 1.2, ease: "power2.out", onUpdate: () => void (edge.current = ed.y) }, start);
    tl.to(st, { y: 4, duration: swap ? 1.1 : 2.2, ease: "power2.inOut", onUpdate: () => void (clip.current = st.y) }, start + (swap ? 0.45 : 0.8));
    return () => void tl.kill();
  }, [shape]);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 });
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={dpr}
        camera={{ position: [0, 0, 5.6], fov }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.localClippingEnabled = true;
        }}
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} />
        {shown === "robot" ? <Robot clip={clip} floor={floor} onPick={pick} /> : <Model shape={shown} clip={clip} edge={edge} wire={wire} />}
      </Canvas>
    </div>
  );
}
