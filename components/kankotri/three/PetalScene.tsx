"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useTilt } from "@/components/kankotri/motion3d";

/*
 * Marigold and rose petals drifting down: over the cover once the card opens,
 * and through the finale with gold dust rising. Every petal is one instance of
 * a single mesh; its shape, colour, veins and translucency are drawn in the
 * shader.
 */

/* ------------------------------------------------------------------ */
/* Petal look                                                          */
/* ------------------------------------------------------------------ */

const MARIGOLD = ["#f59e0b", "#fbbf24", "#f97316", "#ea7a12", "#fcc341", "#f28c1c"];
const ROSE = ["#b8243c", "#d6455d", "#c2185b", "#e58a96", "#9e1b32"];

const PETAL_VERTEX = /* glsl */ `
  attribute float aType;   // 0 marigold, 1 rose
  attribute vec3 aColor;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vType;
  varying vec3 vColor;
  varying float vDepth;
  void main() {
    vUv = uv;
    vType = aType;
    vColor = aColor;
    vec3 p = position;
    // Cup across the width and curl back toward the tip; roses cup more.
    float cup = mix(0.45, 0.8, aType);
    float curl = mix(0.35, 0.18, aType);
    float along = p.y + 0.5;
    p.z += cup * p.x * p.x - curl * along * along;
    vec3 n = normalize(vec3(-2.0 * cup * p.x, 2.0 * curl * along, 1.0));

    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = modelMatrix * instanceMatrix;
    #endif
    vec4 world = m * vec4(p, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(m) * n);
    vec4 mv = viewMatrix * world;
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const PETAL_FRAGMENT = /* glsl */ `
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uAmbient;
  uniform vec3 uFog;
  uniform float uHaze;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vType;
  varying vec3 vColor;
  varying float vDepth;

  // 1 inside the petal outline, 0 outside, with a one-pixel soft edge.
  // uv.y runs base (0) to tip (1).
  float inside(float v, float edge, float aa) {
    return 1.0 - smoothstep(edge - aa, edge + aa, v);
  }
  float outline(vec2 uv, float rose) {
    float y = uv.y;
    float x = abs(uv.x - 0.5);
    float ax = fwidth(uv.x);
    float ay = fwidth(uv.y);
    // Marigold: slim at the base, broad frilled top.
    float wM = 0.47 * pow(sin(3.14159 * clamp(y * 0.6 + 0.06, 0.0, 1.0)), 0.7) * smoothstep(-0.05, 0.3, y);
    float frill = 0.07 * (0.5 + 0.5 * cos((uv.x - 0.5) * 42.0));
    float inM = inside(x, wM, ax) * inside(y, 0.98 - frill, ay);
    // Rose: broad and round with a soft notch at the tip.
    float wR = 0.5 * sqrt(max(0.0, sin(3.14159 * clamp(y * 0.97, 0.0, 1.0)))) * smoothstep(-0.02, 0.2, y);
    float notch = 0.06 * (1.0 - smoothstep(0.0, 0.1, x));
    float inR = inside(x, wR, ax) * inside(y, 0.985 - notch, ay);
    return mix(inM, inR, rose);
  }

  void main() {
    float mask = outline(vUv, vType);
    if (mask < 0.02) discard;
    float y = vUv.y;
    vec3 base = vColor;

    // Deeper colour at the base, lighter and warmer at the edge.
    vec3 col = mix(base * mix(0.68, 0.45, vType), base, smoothstep(0.0, 0.4, y));
    col = mix(col, min(base * 1.18 + 0.06, vec3(1.0)), smoothstep(0.55, 1.0, y) * 0.55);
    // Fine veins fanning out from the base.
    float fan = (vUv.x - 0.5) / max(y, 0.06);
    float vein = pow(0.5 + 0.5 * cos(fan * mix(70.0, 48.0, vType)), 8.0);
    col *= 1.0 - 0.14 * vein * smoothstep(0.05, 0.5, y) * (1.0 - smoothstep(0.85, 1.0, y));

    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 L = normalize(uLightDir);
    vec3 V = normalize(cameraPosition - vWorld);
    // Wrapped light: a petal is thin, so even its shaded side is softly lit.
    float diff = max(dot(N, L) * 0.6 + 0.4, 0.0);
    // ...and it glows warm when the light is behind it.
    float through = max(dot(-N, L), 0.0) * (0.5 + 0.5 * max(dot(-L, V), 0.0));
    float sheen = pow(max(dot(reflect(-L, N), V), 0.0), 18.0) * mix(0.22, 0.35, vType);

    vec3 lit = col * (uAmbient + diff * uLightColor) + col * through * 0.55 * uLightColor + sheen * uLightColor;

    // Distant petals sink into the evening air.
    float haze = smoothstep(5.5, 9.5, vDepth) * uHaze;
    gl_FragColor = vec4(mix(lit, uFog, haze), mask);
  }
`;

function makePetals(count: number, fog: string, haze: number) {
  const geo = new THREE.PlaneGeometry(1, 1, 10, 10);
  const types = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const rose = Math.random() < 0.35;
    types[i] = rose ? 1 : 0;
    const pool = rose ? ROSE : MARIGOLD;
    c.set(pool[Math.floor(Math.random() * pool.length)]);
    // A little natural variation between petals of the same colour.
    c.offsetHSL((Math.random() - 0.5) * 0.02, 0, (Math.random() - 0.5) * 0.06);
    // The shader works in screen (sRGB) colour, not three.js's linear space.
    c.convertLinearToSRGB();
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("aType", new THREE.InstancedBufferAttribute(types, 1));
  geo.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
  const mat = new THREE.ShaderMaterial({
    vertexShader: PETAL_VERTEX,
    fragmentShader: PETAL_FRAGMENT,
    side: THREE.DoubleSide,
    // Turns the soft edge into multisampled coverage: smooth outlines
    // without sorting the petals back to front.
    alphaToCoverage: true,
    uniforms: {
      uLightDir: { value: new THREE.Vector3(0.35, 0.85, 0.55).normalize() },
      uLightColor: { value: new THREE.Color(1.0, 0.9, 0.76) },
      uAmbient: { value: new THREE.Color(0.3, 0.36, 0.36) },
      uFog: { value: new THREE.Color(fog).convertLinearToSRGB() },
      uHaze: { value: haze },
    },
  });
  return { geometry: geo, material: mat, types };
}

/* ------------------------------------------------------------------ */
/* How petals fall                                                     */
/* ------------------------------------------------------------------ */

type Petal = {
  x: number;
  y: number;
  z: number;
  drop: number; // fall speed when flat to the air
  swing: number; // how far it glides side to side
  rate: number; // swing rate
  phase: number;
  heading: number; // direction of the glide
  yaw: number;
  yawRate: number;
  tumble: number; // 0 for gliders; tumbling petals turn over as they fall
  tumbleAngle: number;
  size: number;
};

function newPetal(w: number, h: number, rose: boolean, anywhere: boolean): Petal {
  const tumbler = Math.random() < 0.25;
  return {
    x: (Math.random() - 0.5) * w * 1.15,
    y: anywhere ? (Math.random() - 0.5) * h : h / 2 + 0.3 + Math.random() * 1.2,
    z: -3 + Math.random() * 4.5,
    drop: 0.28 + Math.random() * 0.22,
    swing: 0.18 + Math.random() * 0.3,
    rate: 1.4 + Math.random() * 1.2,
    phase: Math.random() * Math.PI * 2,
    heading: Math.random() * Math.PI * 2,
    yaw: Math.random() * Math.PI * 2,
    yawRate: (Math.random() - 0.5) * 0.8,
    tumble: tumbler ? 2 + Math.random() * 3 : 0,
    tumbleAngle: Math.random() * Math.PI * 2,
    size: (rose ? 0.17 : 0.12) * (0.75 + Math.random() * 0.5),
  };
}

function Petals({ count, fog, haze }: { count: number; fog: string; haze: number }) {
  const mesh = useRef<THREE.InstancedMesh | null>(null);
  const viewport = useThree((s) => s.viewport);
  const { geometry, material, types } = useMemo(() => makePetals(count, fog, haze), [count, fog, haze]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const petals = useRef<Petal[]>([]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useEffect(() => {
    petals.current = Array.from({ length: count }, (_, i) =>
      newPetal(viewport.width, viewport.height, types[i] === 1, true),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, types]);

  useFrame(({ clock }, rawDt) => {
    const m = mesh.current;
    if (!m || petals.current.length === 0) return;
    const dt = Math.min(rawDt, 0.05); // no jump after a tab switch
    const t = clock.elapsedTime;
    const bottom = -viewport.height / 2 - 0.4;

    petals.current.forEach((p, i) => {
      if (p.y < bottom) petals.current[i] = p = newPetal(viewport.width, viewport.height, types[i] === 1, false);
      const s = Math.sin(t * p.rate + p.phase);
      const c = Math.cos(t * p.rate + p.phase);

      if (p.tumble > 0) {
        // Edge-on to the air for part of each turn, so it falls in surges.
        p.tumbleAngle += p.tumble * dt;
        p.y -= p.drop * (1.2 + 0.5 * Math.abs(Math.sin(p.tumbleAngle))) * dt;
        p.x += Math.cos(p.heading) * 0.12 * dt;
        p.z += Math.sin(p.heading) * 0.12 * dt;
      } else {
        // Pendulum glide: fastest through the middle of the swing, slowing
        // and dropping less at each end.
        p.y -= p.drop * (0.55 + 0.45 * Math.abs(s)) * dt;
        p.x += Math.cos(p.heading) * c * p.swing * p.rate * dt;
        p.z += Math.sin(p.heading) * c * p.swing * p.rate * dt * 0.5;
      }
      p.yaw += p.yawRate * dt;

      dummy.position.set(p.x, p.y, p.z);
      if (p.tumble > 0) {
        dummy.rotation.set(p.tumbleAngle, p.yaw, p.tumbleAngle * 0.4, "YXZ");
      } else {
        // Lies nearly flat, rocking into each swing.
        // Tilted toward the viewer so we see its face, not its edge.
        dummy.rotation.set(-Math.PI / 2 + 0.8 + s * 0.35, p.yaw, s * 0.45, "YXZ");
      }
      dummy.scale.setScalar(p.size);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />;
}

const dustVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uHeight;
  attribute float aSeed;
  varying float vTwinkle;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTime * (0.08 + aSeed * 0.12) + uHeight / 2.0, uHeight) - uHeight / 2.0;
    p.x += sin(uTime * 0.5 + aSeed * 30.0) * 0.15;
    vTwinkle = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 40.0), 3.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (3.0 + aSeed * 5.0) * uPixelRatio * (6.0 / -mv.z);
  }
`;

const dustFragment = /* glsl */ `
  varying float vTwinkle;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d) * vTwinkle;
    gl_FragColor = vec4(vec3(1.0, 0.84, 0.52), a);
  }
`;

function makeDust(count: number, width: number, height: number) {
    const viewport = { width, height };
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * viewport.width * 1.1;
      pos[i * 3 + 1] = (Math.random() - 0.5) * viewport.height;
      pos[i * 3 + 2] = -2 + Math.random() * 3;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: dustVertex,
      fragmentShader: dustFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uHeight: { value: viewport.height + 1 },
      },
    });
    return { geometry: g, material: mat };
}

function Dust({ count }: { count: number }) {
  const width = useThree((s) => s.viewport.width);
  const height = useThree((s) => s.viewport.height);
  const points = useRef<THREE.Points | null>(null);
  const { geometry, material } = useMemo(() => makeDust(count, width, height), [count, width, height]);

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
    mat.uniforms.uPixelRatio.value = state.viewport.dpr;
  });

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}

/**
 * Slides the camera a little with the mouse or phone tilt. Near petals then
 * shift more than far ones, the same depth cue as the cover's layers.
 */
function Parallax({ x, y }: { x: MotionValue<number>; y: MotionValue<number> }) {
  useFrame((state, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 4);
    const cam = state.camera;
    cam.position.x += (x.get() * 0.1 - cam.position.x) * k;
    cam.position.y += (-y.get() * 0.07 - cam.position.y) * k;
  });
  return null;
}

const VARIANTS = {
  // A full shower with rising gold dust, against the deep teal footer.
  finale: { petals: [55, 100], dust: [50, 90], fog: "#0f3a38", haze: 0.35 },
  // A lighter fall that keeps the names in the medallion clear.
  cover: { petals: [22, 38], dust: [0, 0], fog: "#0a2625", haze: 0.22 },
} as const;

type Variant = keyof typeof VARIANTS;

function Scene({ variant, tilt }: { variant: Variant; tilt?: { x: MotionValue<number>; y: MotionValue<number> } }) {
  const portrait = useThree((s) => s.size.height > s.size.width);
  const v = VARIANTS[variant];
  const pick = (pair: readonly [number, number]) => (portrait ? pair[0] : pair[1]);
  return (
    <>
      <Petals count={pick(v.petals)} fog={v.fog} haze={v.haze} />
      {pick(v.dust) > 0 && <Dust count={pick(v.dust)} />}
      {tilt && <Parallax x={tilt.x} y={tilt.y} />}
    </>
  );
}

export default function PetalScene({
  running,
  variant = "finale",
  tilt = false,
}: {
  running: boolean;
  variant?: Variant;
  /** Follow the mouse or phone tilt with a little parallax. */
  tilt?: boolean;
}) {
  const shared = useTilt(tilt && running);
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={running ? "always" : "never"}
      camera={{ fov: 45, near: 0.1, far: 30, position: [0, 0, 6] }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden
    >
      <Scene variant={variant} tilt={tilt ? shared : undefined} />
    </Canvas>
  );
}
