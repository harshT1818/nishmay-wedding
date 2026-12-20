"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import Fire from "@/components/kankotri/three/Fire";

/*
 * Saptapadi in 3D: a stepped havan kund with a living fire, and seven
 * kumkum footprints on a circle around it. Scrolling walks the camera from one
 * footprint to the next. No model files: the kund and fire are built in code,
 * and the two footprints are painted by scripts/paint-footprints.mjs.
 */

const STEPS = 7;
const PATH_R = 3; // footprint circle radius
const SWEEP = (240 * Math.PI) / 180; // the walk covers 240 degrees, as on the 2D ring
const GAP = SWEEP / (STEPS - 1);
const START = (215 * Math.PI) / 180;
const angleOf = (step: number) => START + step * GAP;
/** A point on the floor at angle θ, matching RingGeometry's θ after it is laid flat. */
const onFloor = (theta: number, r: number) => new THREE.Vector3(r * Math.cos(theta), 0, -r * Math.sin(theta));

const COLORS = {
  night: "#0a2625",
  floor: "#16463f",
  terracotta: "#7a2e1c",
  sindoor: "#8c1c2e",
  gold: "#d4aa5a",
  goldBright: "#f0cf86",
  ivory: "#f6ead5",
};

/** Scroll progress (0..1 over the pinned section) to a fractional step, -1 before the walk starts. */
const stepAt = (p: number) => ((p - 0.06) / 0.88) * STEPS - 0.5;
/** The fire grows with every step taken: 0.25 before the walk, 1 at the seventh step. */
const intensityAt = (p: number) => 0.25 + 0.75 * THREE.MathUtils.clamp((stepAt(p) + 1) / STEPS, 0, 1);

/* ------------------------------------------------------------------ */
/* Kumkum footprints                                                   */
/* ------------------------------------------------------------------ */

// Painted by scripts/paint-footprints.mjs in greys, so the material colour
// can make each print kumkum red once its step is taken, or a pale guide before.
const PRINT_PX = 300; // image pixels per foot length
const PRINT_W = 144;
const PRINT_H = 336;
const PRINT_LEN = 1.2; // world units, heel to toe

/** A soft warm pool of light for the step being taken. */
function paintGlow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  return canvas;
}

type PrintArt = { right: THREE.Texture; left: THREE.Texture; glow: THREE.Texture };

function usePrintArt() {
  const [art, setArt] = useState<PrintArt | null>(null);
  useEffect(() => {
    let alive = true;
    const glow = new THREE.CanvasTexture(paintGlow());
    glow.colorSpace = THREE.SRGBColorSpace;
    const made: THREE.Texture[] = [glow];
    const loader = new THREE.TextureLoader();
    const load = (url: string) =>
      loader.loadAsync(url).then((t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        if (alive) made.push(t);
        else t.dispose();
        return t;
      });
    Promise.all([load("/kankotri/three/footprint-right.png"), load("/kankotri/three/footprint-left.png")])
      .then(([right, left]) => {
        if (alive) setArt({ right, left, glow });
      })
      // Without prints the walk still reads: the path and step dots remain.
      .catch(() => {});
    return () => {
      alive = false;
      made.forEach((t) => t.dispose());
    };
  }, []);
  return art;
}

/* ------------------------------------------------------------------ */
/* Havan kund                                                          */
/* ------------------------------------------------------------------ */

/** A square frame (square with a square hole), extruded upward. */
function frame(outer: number, inner: number, height: number) {
  const o = outer / 2;
  const i = inner / 2;
  const shape = new THREE.Shape()
    .moveTo(-o, -o)
    .lineTo(o, -o)
    .lineTo(o, o)
    .lineTo(-o, o)
    .closePath();
  shape.holes.push(new THREE.Path().moveTo(-i, -i).lineTo(-i, i).lineTo(i, i).lineTo(i, -i).closePath());
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

const TIERS = [
  { outer: 2.7, height: 0.22, color: COLORS.terracotta },
  { outer: 2.2, height: 0.22, color: COLORS.sindoor },
  { outer: 1.7, height: 0.26, color: COLORS.terracotta },
];
const PIT = 1.1;

function buildTiers() {
  let y = 0;
  return TIERS.map((t) => {
    const out = {
      y,
      body: frame(t.outer, PIT, t.height),
      trim: frame(t.outer + 0.03, t.outer - 0.1, 0.035),
      top: y + t.height,
      color: t.color,
    };
    y += t.height;
    return out;
  });
}

function Kund() {
  const parts = useMemo(() => buildTiers(), []);

  useEffect(
    () => () => {
      parts.forEach((p) => {
        p.body.dispose();
        p.trim.dispose();
      });
    },
    [parts],
  );

  return (
    <group>
      {parts.map((p, i) => (
        <group key={i}>
          <mesh geometry={p.body} position-y={p.y}>
            <meshStandardMaterial color={p.color} roughness={0.85} emissive={p.color} emissiveIntensity={0.18} />
          </mesh>
          <mesh geometry={p.trim} position-y={p.top - 0.01}>
            <meshStandardMaterial color={COLORS.gold} metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* The walk: footprints and the path between them                      */
/* ------------------------------------------------------------------ */

function Path({ active }: { active: number }) {
  const dots = useMemo(() => {
    const n = 90;
    const pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      const p = onFloor(START + (i / (n - 1)) * SWEEP, PATH_R);
      pts.set([p.x, 0.012, p.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    return g;
  }, []);
  const arcs = useMemo(
    () =>
      Array.from({ length: STEPS - 1 }, (_, i) => {
        const g = new THREE.RingGeometry(PATH_R - 0.025, PATH_R + 0.025, 24, 1, angleOf(i), GAP);
        g.rotateX(-Math.PI / 2);
        return g;
      }),
    [],
  );
  useEffect(
    () => () => {
      dots.dispose();
      arcs.forEach((a) => a.dispose());
    },
    [dots, arcs],
  );

  return (
    <group>
      <points geometry={dots}>
        <pointsMaterial color={COLORS.gold} size={0.035} transparent opacity={0.4} depthWrite={false} />
      </points>
      {arcs.map((g, i) => (
        <mesh key={i} geometry={g} position-y={0.014}>
          <meshBasicMaterial
            color={COLORS.goldBright}
            transparent
            opacity={i < active ? 0.95 : 0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

// Right foot first, then alternating, each a little off the line and
// turned slightly outward, the way people walk.
const TURN = [0.03, -0.04, 0.02, -0.02, 0.05, -0.03, 0.01];
const PRINTS = Array.from({ length: STEPS }, (_, i) => {
  const theta = angleOf(i);
  const right = i % 2 === 0;
  const p = onFloor(theta, PATH_R + (right ? 0.15 : -0.15));
  return { right, x: p.x, z: p.z, turn: theta + (right ? -0.1 : 0.1) + TURN[i] };
});

// Kumkum once a step is taken, a pale guide before.
const KUMKUM = new THREE.Color("#d8243c");
const KUMKUM_GLOW = new THREE.Color("#c41d35");
const CURRENT_GLOW = new THREE.Color("#ff5a36");
const GHOST = new THREE.Color("#f3e6cf");

function Footprints({ active }: { active: number }) {
  const art = usePrintArt();
  const prints = useRef<(THREE.Mesh | null)[]>([]);
  const halos = useRef<(THREE.Mesh | null)[]>([]);

  const geo = useMemo(() => {
    const print = new THREE.PlaneGeometry((PRINT_LEN * PRINT_W) / PRINT_PX, (PRINT_LEN * PRINT_H) / PRINT_PX);
    print.rotateX(-Math.PI / 2);
    const halo = new THREE.PlaneGeometry(1.15, 1.7);
    halo.rotateX(-Math.PI / 2);
    return { print, halo };
  }, []);
  useEffect(
    () => () => {
      geo.print.dispose();
      geo.halo.dispose();
    },
    [geo],
  );

  useFrame(({ clock }, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 5);
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 3);
    prints.current.forEach((m, i) => {
      if (!m) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      const made = i <= active;
      const current = i === active;
      // Pigment glows a little of its own so the prints read on the dark
      // floor; the current step breathes.
      const glow = current ? 0.75 + 0.35 * pulse : made ? 0.55 : 0.14;
      mat.opacity += ((made ? 1 : 0.3) - mat.opacity) * k;
      mat.emissiveIntensity += (glow - mat.emissiveIntensity) * k;
      mat.color.lerp(made ? KUMKUM : GHOST, k);
      mat.emissive.lerp(current ? CURRENT_GLOW : made ? KUMKUM_GLOW : GHOST, k);
    });
    halos.current.forEach((m, i) => {
      if (!m) return;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity += ((i === active ? 0.3 + 0.22 * pulse : 0) - mat.opacity) * k;
    });
  });

  if (!art) return null;
  return (
    <group>
      {PRINTS.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} rotation-y={p.turn}>
          <mesh
            ref={(m) => {
              halos.current[i] = m;
            }}
            geometry={geo.halo}
            position-y={0.016}
            renderOrder={1}
          >
            <meshBasicMaterial
              map={art.glow}
              color={COLORS.goldBright}
              transparent
              opacity={0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh
            ref={(m) => {
              prints.current[i] = m;
            }}
            geometry={geo.print}
            position-y={0.02}
            renderOrder={2}
          >
            <meshStandardMaterial
              map={p.right ? art.right : art.left}
              emissiveMap={p.right ? art.right : art.left}
              emissive={GHOST}
              emissiveIntensity={0.14}
              color={GHOST}
              roughness={1}
              metalness={0}
              transparent
              opacity={0.3}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Camera walks around the fire with the scroll                        */
/* ------------------------------------------------------------------ */

const look = new THREE.Vector3();

function Walk({ progress }: { progress: MotionValue<number> }) {
  const angle = useRef<number | null>(null);
  const lift = useRef(0);

  useFrame(({ camera, size, scene }, dt) => {
    const s = stepAt(progress.get());
    const clamped = Math.max(-0.8, Math.min(STEPS - 1, s));
    const targetAngle = angleOf(clamped);
    const ease = 1 - Math.exp(-dt * 3.5);
    angle.current = angle.current === null ? targetAngle : angle.current + (targetAngle - angle.current) * ease;
    // Start high above the kund, then settle to walking height.
    const intro = THREE.MathUtils.clamp(-s, 0, 1);
    lift.current += (intro - lift.current) * ease;

    // Fit the footprint circle to the screen width: a wider lens and more
    // distance on portrait phones, a tighter shot on wide screens.
    const aspect = size.width / size.height;
    const cam = camera as THREE.PerspectiveCamera;
    const fov = aspect < 1 ? 50 : 36;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    const halfH = Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect);
    // Wide screens are limited by height instead: the title and vows cover
    // the top and bottom, so the kund must fit the middle band.
    const halfV = THREE.MathUtils.degToRad(fov / 2);
    const fitWidth = (PATH_R + 0.4) / Math.tan(halfH);
    const fitHeight = 4.1 / Math.tan(halfV); // room for the fire at full height
    const fit = THREE.MathUtils.clamp(Math.max(fitWidth, fitHeight), 6.5, 13);
    const r = fit + lift.current * 2;
    const h = fit * 0.5 + lift.current * 2.6;
    const p = onFloor(angle.current, r);
    camera.position.set(p.x, h, p.z);
    // Aim between the fire and the footprint being taken, so both stay in view.
    const toward = onFloor(angle.current, 1.1);
    look.set(toward.x, 0.35, toward.z);
    camera.lookAt(look);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = r - 1;
      scene.fog.far = r + 12;
    }
  });

  return null;
}

/* ------------------------------------------------------------------ */

export default function HavanScene({
  progress,
  active,
  running,
  onReady,
}: {
  progress: MotionValue<number>;
  active: number;
  running: boolean;
  onReady: () => void;
}) {
  const floorRing = useMemo(() => {
    const g = new THREE.RingGeometry(1.75, 1.82, 64);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  useEffect(() => () => floorRing.dispose(), [floorRing]);

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={running ? "always" : "never"}
      camera={{ fov: 38, near: 0.1, far: 40, position: [0, 4, 7] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={() => requestAnimationFrame(onReady)}
      aria-hidden
    >
      <fog attach="fog" args={[COLORS.night, 8, 17]} />
      <hemisphereLight args={["#6f9c95", "#2a1a12", 1.4]} />
      <ambientLight color="#ffd9a8" intensity={0.35} />
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[11, 64]} />
        <meshStandardMaterial color={COLORS.floor} roughness={0.9} />
      </mesh>
      <mesh geometry={floorRing} position-y={0.006}>
        <meshBasicMaterial color={COLORS.sindoor} transparent opacity={0.8} />
      </mesh>
      <Kund />
      <Fire pit={PIT} level={() => intensityAt(progress.get())} />
      <Path active={active} />
      <Footprints active={active} />
      <Walk progress={progress} />
    </Canvas>
  );
}
