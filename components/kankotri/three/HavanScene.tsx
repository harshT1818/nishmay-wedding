"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

/*
 * Saptapadi in 3D: a stepped havan kund with a living fire, and seven
 * footprints on a circle around it. Scrolling walks the camera from one
 * footprint to the next. Everything is drawn in code: no model files.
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
/* Textures drawn on a canvas                                          */
/* ------------------------------------------------------------------ */

/** The card's footprint line-art, recoloured to white so a material colour can tint it. */
function useFootprintTexture() {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    let made: THREE.Texture | null = null;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext("2d");
      if (!g) return;
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      made = new THREE.CanvasTexture(c);
      made.colorSpace = THREE.SRGBColorSpace;
      made.anisotropy = 4;
      setTex(made);
    };
    img.src = "/kankotri/icons/footprint.png";
    return () => {
      alive = false;
      made?.dispose();
    };
  }, []);
  return tex;
}

function radialTexture(inner: string, outer: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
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
  const logs = useMemo(() => new THREE.BoxGeometry(0.95, 0.09, 0.12), []);

  useEffect(
    () => () => {
      parts.forEach((p) => {
        p.body.dispose();
        p.trim.dispose();
      });
      logs.dispose();
    },
    [parts, logs],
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
      {/* Glowing ember bed and crossed samidha (wood) inside the pit */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <planeGeometry args={[PIT, PIT]} />
        <meshStandardMaterial color="#2a0d05" emissive="#ff5a14" emissiveIntensity={1.4} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          geometry={logs}
          position={[0, 0.08 + i * 0.075, 0]}
          rotation-y={(i * Math.PI) / 2 + (i % 2 ? 0.2 : -0.15)}
        >
          <meshStandardMaterial color="#3b1e10" emissive="#ff4a10" emissiveIntensity={0.35} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Fire: GPU particles, so it costs one draw call                      */
/* ------------------------------------------------------------------ */

const fireVertex = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uPixelRatio;
  uniform float uHeight;
  uniform float uSize;
  attribute float aSeed;
  attribute float aSpeed;
  attribute vec2 aOffset;
  varying float vLife;
  void main() {
    float life = fract(uTime * aSpeed + aSeed);
    vLife = life;
    float narrow = 1.0 - life * 0.85;
    vec3 p = vec3(aOffset.x * narrow, life * uHeight * (0.7 + uIntensity * 0.6), aOffset.y * narrow);
    p.x += sin(uTime * 3.1 + aSeed * 23.0) * 0.07 * life;
    p.z += cos(uTime * 2.7 + aSeed * 17.0) * 0.07 * life;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = ((1.0 - life) * uSize + 4.0) * uPixelRatio * (4.0 / -mv.z);
  }
`;

const fireFragment = /* glsl */ `
  uniform vec3 uHot;
  uniform vec3 uMid;
  uniform vec3 uCool;
  varying float vLife;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, d);
    vec3 col = mix(uHot, uMid, smoothstep(0.0, 0.4, vLife));
    col = mix(col, uCool, smoothstep(0.4, 1.0, vLife));
    gl_FragColor = vec4(col, soft * (1.0 - vLife) * 0.85);
  }
`;

type ParticleSpec = {
  count: number;
  radius: number;
  height: number;
  size: number;
  speed: [number, number];
  colors: [string, string, string];
};

function makeParticles({ count, radius, height, size, speed, colors }: ParticleSpec) {
    const geo = new THREE.BufferGeometry();
    const seeds = new Float32Array(count);
    const speeds = new Float32Array(count);
    const offsets = new Float32Array(count * 2);
    for (let i = 0; i < count; i += 1) {
      seeds[i] = Math.random();
      speeds[i] = speed[0] + Math.random() * (speed[1] - speed[0]);
      const r = Math.sqrt(Math.random()) * radius;
      const a = Math.random() * Math.PI * 2;
      offsets[i * 2] = Math.cos(a) * r;
      offsets[i * 2 + 1] = Math.sin(a) * r;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute("aOffset", new THREE.BufferAttribute(offsets, 2));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, height / 2, 0), height + radius);
    const mat = new THREE.ShaderMaterial({
      vertexShader: fireVertex,
      fragmentShader: fireFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.3 },
        uPixelRatio: { value: 1 },
        uHeight: { value: height },
        uSize: { value: size },
        uHot: { value: new THREE.Color(colors[0]) },
        uMid: { value: new THREE.Color(colors[1]) },
        uCool: { value: new THREE.Color(colors[2]) },
      },
    });
    return { geometry: geo, material: mat };
}

function Particles({ spec, progress }: { spec: ParticleSpec; progress: MotionValue<number> }) {
  const points = useRef<THREE.Points | null>(null);
  const { geometry, material } = useMemo(() => makeParticles(spec), [spec]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state) => {
    const mat = points.current?.material as THREE.ShaderMaterial | undefined;
    if (!mat) return;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uIntensity.value = intensityAt(progress.get());
    mat.uniforms.uPixelRatio.value = state.viewport.dpr;
  });

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}

const FLAMES: ParticleSpec = {
  count: 320,
  radius: 0.38,
  height: 1.5,
  size: 30,
  speed: [0.7, 1.2],
  colors: ["#fff1b8", "#ff9a2e", "#b8240c"],
};
const EMBERS: ParticleSpec = {
  count: 46,
  radius: 0.45,
  height: 3.6,
  size: 5,
  speed: [0.18, 0.32],
  colors: ["#ffd27a", "#ff8a2a", "#ff5a14"],
};

function Fire({ progress }: { progress: MotionValue<number> }) {
  const light = useRef<THREE.PointLight | null>(null);
  const glow = useRef<THREE.Sprite | null>(null);
  const glowTex = useMemo(() => radialTexture("rgba(255,160,70,0.9)", "rgba(255,90,20,0)"), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = intensityAt(progress.get());
    // Layered sines read as an irregular flicker.
    const flicker = 0.82 + Math.sin(t * 9.1) * 0.06 + Math.sin(t * 15.7 + 1.3) * 0.05 + Math.sin(t * 4.3) * 0.07;
    if (light.current) light.current.intensity = (5 + k * 9) * flicker;
    if (glow.current) {
      const s = (2.2 + k * 1.6) * (0.95 + flicker * 0.06);
      glow.current.scale.set(s, s * 1.15, 1);
    }
  });

  return (
    <group position-y={0.3}>
      <pointLight ref={light} color="#ff9a3c" position={[0, 1.2, 0]} distance={14} decay={1.6} />
      <sprite ref={glow} position-y={0.55}>
        <spriteMaterial map={glowTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <Particles spec={FLAMES} progress={progress} />
      <Particles spec={EMBERS} progress={progress} />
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

function Footprints({ active }: { active: number }) {
  const tex = useFootprintTexture();
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.62, 0.62 * (156 / 112));
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);

  useFrame(({ clock }) => {
    refs.current.forEach((m, i) => {
      if (!m) return;
      const current = i === active;
      const target = current ? 1.18 + Math.sin(clock.elapsedTime * 4) * 0.06 : i < active ? 1 : 0.85;
      m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, target, 0.15));
    });
  });

  if (!tex) return null;
  return (
    <group>
      {Array.from({ length: STEPS }, (_, i) => {
        const theta = angleOf(i);
        const p = onFloor(theta, PATH_R);
        const lit = i <= active;
        return (
          <mesh
            key={i}
            ref={(m) => {
              refs.current[i] = m;
            }}
            geometry={geo}
            position={[p.x, 0.02, p.z]}
            // The art's toes point up the texture; turn them along the walk.
            rotation-y={theta}
          >
            <meshBasicMaterial
              map={tex}
              color={lit ? COLORS.goldBright : COLORS.ivory}
              transparent
              opacity={lit ? 1 : 0.22}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        );
      })}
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
    const fitHeight = 3.3 / Math.tan(halfV);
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
      <Fire progress={progress} />
      <Path active={active} />
      <Footprints active={active} />
      <Walk progress={progress} />
    </Canvas>
  );
}
