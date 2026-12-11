"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/*
 * A havan fire built from shaders rather than models:
 *  - flame sheets: noise-driven flame shapes on planes that always face the camera
 *  - a glowing coal bed and charred samidha (sacred wood)
 *  - sparks that leap and wink out, and a thin veil of smoke
 *  - two flickering lights that move slightly, so the kund's light shifts like real firelight
 * `level` returns 0.25..1: the fire grows as the couple take each step.
 */

/* ------------------------------------------------------------------ */
/* Shared GLSL                                                         */
/* ------------------------------------------------------------------ */

const NOISE = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }
`;

const PLANE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/* ------------------------------------------------------------------ */
/* Flame sheets                                                        */
/* ------------------------------------------------------------------ */

const FLAME_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uLevel;
  uniform float uBright;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    float t = uTime;
    vec2 uv = vUv;
    float y = uv.y;

    // Turbulence that rushes upward and twists as it climbs.
    vec2 q = vec2(uv.x * 2.4, y * 2.0 - t * 1.9) + uSeed * 7.0;
    float warp = fbm(q * 1.6 + vec2(0.0, -t * 1.1));
    float n = fbm(q + warp * 1.4);

    // Sway the column more toward the tips.
    float x = (uv.x - 0.5) * 2.0;
    x += (n - 0.5) * 0.9 * y + sin(t * 2.3 + uSeed * 4.0) * 0.06 * y;

    // Teardrop: broad at the base, licking to a point.
    float width = mix(0.88, 0.06, pow(y, 0.95));
    float body = 1.0 - smoothstep(width * 0.35, width, abs(x));

    // Break the top into separate tongues of flame.
    float tongues = smoothstep(0.18, 0.62, n + (1.0 - y) * 0.85 - 0.1);
    float base = smoothstep(0.0, 0.1, y);
    float heat = body * tongues * base;

    // Hotter low and in the middle, cooler at the edges and tips.
    heat *= mix(0.95, 0.5, y);
    heat = clamp(heat * (0.72 + uLevel * 0.35), 0.0, 1.0);

    vec3 col = vec3(0.8, 0.14, 0.0);                                    // red-orange tips
    col = mix(col, vec3(0.95, 0.28, 0.02), smoothstep(0.08, 0.35, heat)); // orange
    col = mix(col, vec3(1.0, 0.62, 0.12), smoothstep(0.35, 0.62, heat));  // amber
    col = mix(col, vec3(1.0, 0.82, 0.42), smoothstep(0.62, 0.88, heat));  // yellow
    col = mix(col, vec3(1.0, 0.95, 0.8), smoothstep(0.9, 1.0, heat));     // white-hot core

    // Sheets overlap and add up, so each stays well below full strength.
    float alpha = smoothstep(0.07, 0.45, heat) * 0.7;
    gl_FragColor = vec4(col * uBright * alpha, alpha);
  }
`;

type FlameSpec = { x: number; z: number; w: number; h: number; seed: number; bright: number; delay: number };

// A main column, two side tongues and a dim back sheet give the fire volume
// from every angle the camera walks.
const FLAMES: FlameSpec[] = [
  { x: 0, z: 0, w: 1.3, h: 2.5, seed: 0.13, bright: 0.85, delay: 0 },
  { x: -0.28, z: 0.12, w: 0.9, h: 1.8, seed: 0.57, bright: 0.75, delay: 0.21 },
  { x: 0.3, z: -0.08, w: 0.95, h: 2.0, seed: 0.91, bright: 0.75, delay: 0.47 },
  { x: 0.05, z: -0.26, w: 1.5, h: 2.1, seed: 0.33, bright: 0.5, delay: 0.73 },
  { x: -0.12, z: 0.3, w: 0.75, h: 1.4, seed: 0.71, bright: 0.7, delay: 0.37 },
  { x: 0.18, z: 0.22, w: 0.7, h: 1.6, seed: 0.44, bright: 0.65, delay: 0.88 },
];

function makeFlameMaterial(seed: number, bright: number) {
  return new THREE.ShaderMaterial({
    vertexShader: PLANE_VERTEX,
    fragmentShader: FLAME_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uLevel: { value: 0.3 },
      uBright: { value: bright },
    },
  });
}

/** Faces the camera by turning about the vertical axis only, so the flame stays upright. */
function faceCamera(obj: THREE.Object3D, camera: THREE.Camera, worldX: number, worldZ: number) {
  obj.rotation.y = Math.atan2(camera.position.x - worldX, camera.position.z - worldZ);
}

function Flames({ level }: { level: () => number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 1, 1);
    g.translate(0, 0.5, 0); // grow up from the base
    return g;
  }, []);
  const materials = useMemo(() => FLAMES.map((f) => makeFlameMaterial(f.seed, f.bright)), []);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);

  useEffect(
    () => () => {
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    },
    [geometry, materials],
  );

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    const k = level();
    meshes.current.forEach((m, i) => {
      if (!m) return;
      const f = FLAMES[i];
      const mat = m.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t + f.delay * 10;
      mat.uniforms.uLevel.value = k;
      // Each tongue breathes on its own rhythm.
      const breathe = 1 + Math.sin(t * (3.1 + i * 0.7) + f.delay * 6) * 0.06 + Math.sin(t * 7.3 + i) * 0.03;
      m.scale.set(f.w * (0.85 + k * 0.25), f.h * (0.6 + k * 0.55) * breathe, 1);
      faceCamera(m, camera, f.x, f.z);
    });
  });

  return (
    <group>
      {FLAMES.map((f, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          geometry={geometry}
          material={materials[i]}
          position={[f.x, 0, f.z]}
          renderOrder={2}
        />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Coal bed and samidha                                                */
/* ------------------------------------------------------------------ */

const COAL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uLevel;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec2 p = vUv * 7.0;
    float cells = fbm(p + vec2(uTime * 0.05, -uTime * 0.04));
    float pulse = 0.75 + 0.25 * sin(uTime * 2.2 + cells * 12.0);
    float glow = smoothstep(0.38, 0.78, cells) * pulse;
    // Hotter toward the middle of the pit.
    float centre = 1.0 - smoothstep(0.15, 0.7, length(vUv - 0.5));
    glow *= 0.55 + centre * (0.7 + uLevel * 0.5);
    vec3 ash = vec3(0.07, 0.03, 0.02);
    vec3 col = mix(ash, vec3(0.9, 0.22, 0.03), smoothstep(0.0, 0.6, glow));
    col = mix(col, vec3(1.0, 0.6, 0.22), smoothstep(0.7, 1.2, glow));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const STICKS = [
  // [x, y, z, rotationY, length]
  [0, 0.06, -0.2, 0, 0.95],
  [0, 0.06, 0.2, 0.08, 0.92],
  [-0.2, 0.15, 0, Math.PI / 2, 0.95],
  [0.21, 0.15, 0, Math.PI / 2 - 0.1, 0.9],
  [0, 0.24, -0.08, 0.22, 0.8],
  [0.02, 0.24, 0.12, -0.18, 0.78],
] as const;

function Hearth({ size, level }: { size: number; level: () => number }) {
  const coal = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PLANE_VERTEX,
        fragmentShader: COAL_FRAGMENT,
        uniforms: { uTime: { value: 0 }, uLevel: { value: 0.3 } },
      }),
    [],
  );
  const stick = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.045, 0.05, 1, 7);
    g.rotateZ(Math.PI / 2);
    return g;
  }, []);
  const wood = useRef<THREE.MeshStandardMaterial | null>(null);
  const coalMesh = useRef<THREE.Mesh | null>(null);

  useEffect(
    () => () => {
      coal.dispose();
      stick.dispose();
    },
    [coal, stick],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = level();
    const mat = coalMesh.current?.material as THREE.ShaderMaterial | undefined;
    if (mat) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uLevel.value = k;
    }
    if (wood.current) wood.current.emissiveIntensity = (0.45 + k * 0.5) * (0.85 + Math.sin(t * 5.3) * 0.08 + Math.sin(t * 11.1) * 0.05);
  });

  return (
    <group>
      <mesh ref={coalMesh} material={coal} rotation-x={-Math.PI / 2} position-y={0.02}>
        <planeGeometry args={[size, size]} />
      </mesh>
      {STICKS.map(([x, y, z, ry, len], i) => (
        <mesh key={i} geometry={stick} position={[x, y, z]} rotation-y={ry} scale={[len, 1, 1]}>
          {i === 0 ? (
            <meshStandardMaterial ref={wood} color="#1d0f08" emissive="#ff4a0e" roughness={1} />
          ) : (
            <meshStandardMaterial color="#1d0f08" emissive="#ff4a0e" emissiveIntensity={0.6} roughness={1} />
          )}
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Sparks                                                              */
/* ------------------------------------------------------------------ */

const SPARK_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uLevel;
  uniform float uPixelRatio;
  attribute float aSeed;
  attribute float aSpeed;
  attribute vec2 aOffset;
  varying float vLife;
  varying float vSeed;
  void main() {
    float life = fract(uTime * aSpeed + aSeed);
    vLife = life;
    vSeed = aSeed;
    // Shoot up fast, slow down, and drift on the hot air.
    float rise = (1.0 - pow(1.0 - life, 2.2)) * (2.2 + uLevel * 1.6);
    vec3 p = vec3(aOffset.x, rise + 0.35, aOffset.y);
    p.x += sin(uTime * 1.7 + aSeed * 40.0) * 0.25 * life + aOffset.x * life * 1.5;
    p.z += cos(uTime * 1.3 + aSeed * 31.0) * 0.25 * life + aOffset.y * life * 1.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.0 + (1.0 - life) * 3.0) * uPixelRatio * (6.0 / -mv.z);
  }
`;

const SPARK_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying float vLife;
  varying float vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.05, d);
    // Sparks wink as they cool.
    float wink = 0.6 + 0.4 * sin(uTime * 25.0 + vSeed * 60.0);
    float fade = (1.0 - smoothstep(0.55, 1.0, vLife)) * smoothstep(0.0, 0.05, vLife);
    vec3 col = mix(vec3(1.0, 0.92, 0.6), vec3(1.0, 0.4, 0.08), vLife);
    float a = core * fade * wink;
    gl_FragColor = vec4(col * a, a);
  }
`;

function makeSparks(count: number) {
  const seeds = new Float32Array(count);
  const speeds = new Float32Array(count);
  const offsets = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    seeds[i] = Math.random();
    speeds[i] = 0.22 + Math.random() * 0.35;
    const r = Math.sqrt(Math.random()) * 0.35;
    const a = Math.random() * Math.PI * 2;
    offsets[i * 2] = Math.cos(a) * r;
    offsets[i * 2 + 1] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute("aOffset", new THREE.BufferAttribute(offsets, 2));
  const mat = new THREE.ShaderMaterial({
    vertexShader: SPARK_VERTEX,
    fragmentShader: SPARK_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uLevel: { value: 0.3 }, uPixelRatio: { value: 1 } },
  });
  return { geometry: geo, material: mat };
}

function Sparks({ level }: { level: () => number }) {
  const points = useRef<THREE.Points | null>(null);
  const { geometry, material } = useMemo(() => makeSparks(70), []);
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
    mat.uniforms.uLevel.value = level();
    mat.uniforms.uPixelRatio.value = state.viewport.dpr;
  });
  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}

/* ------------------------------------------------------------------ */
/* Smoke                                                               */
/* ------------------------------------------------------------------ */

const SMOKE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec2 uv = vUv;
    float t = uTime;
    vec2 q = vec2(uv.x * 1.6, uv.y * 1.3 - t * 0.22) + uSeed * 5.0;
    float n = fbm(q + fbm(q * 1.8 + vec2(t * 0.04, 0.0)) * 1.2);
    float x = (uv.x - 0.5) * 2.0;
    x += (n - 0.5) * 1.1 * uv.y + sin(t * 0.4 + uSeed * 3.0) * 0.15 * uv.y;
    float width = mix(0.22, 0.95, uv.y);
    float body = 1.0 - smoothstep(width * 0.2, width, abs(x));
    float v = smoothstep(0.0, 0.3, uv.y) * (1.0 - smoothstep(0.55, 1.0, uv.y));
    float a = body * v * smoothstep(0.38, 0.72, n) * uOpacity;
    // Warm where the fire lights it from below, cool grey as it rises.
    vec3 col = mix(vec3(0.55, 0.33, 0.2), vec3(0.32, 0.34, 0.33), smoothstep(0.0, 0.6, uv.y));
    gl_FragColor = vec4(col, a);
  }
`;

function Smoke() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.8, 3.2);
    g.translate(0, 1.6, 0);
    return g;
  }, []);
  const materials = useMemo(
    () =>
      [0.2, 0.75].map(
        (seed) =>
          new THREE.ShaderMaterial({
            vertexShader: PLANE_VERTEX,
            fragmentShader: SMOKE_FRAGMENT,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            uniforms: { uTime: { value: 0 }, uSeed: { value: seed }, uOpacity: { value: 0.32 } },
          }),
      ),
    [],
  );
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  useEffect(
    () => () => {
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    },
    [geometry, materials],
  );
  useFrame(({ clock, camera }) => {
    meshes.current.forEach((m, i) => {
      if (!m) return;
      (m.material as THREE.ShaderMaterial).uniforms.uTime.value = clock.elapsedTime + i * 13;
      faceCamera(m, camera, 0, 0);
    });
  });
  return (
    <group position-y={1.05}>
      {materials.map((mat, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          geometry={geometry}
          material={mat}
          position={[i === 0 ? -0.08 : 0.1, i * 0.25, 0]}
          renderOrder={1}
        />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Light and glow                                                      */
/* ------------------------------------------------------------------ */

function radialTexture(stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Irregular flicker from layered sines at unrelated rates. */
const flicker = (t: number, o: number) =>
  0.8 + Math.sin(t * 9.1 + o) * 0.07 + Math.sin(t * 15.7 + 1.3 + o) * 0.05 + Math.sin(t * 4.3 + o * 2) * 0.08;

function FireLight({ level }: { level: () => number }) {
  const a = useRef<THREE.PointLight | null>(null);
  const b = useRef<THREE.PointLight | null>(null);
  const halo = useRef<THREE.Sprite | null>(null);
  const core = useRef<THREE.Sprite | null>(null);
  const haloTex = useMemo(
    () => radialTexture([[0, "rgba(255,150,60,0.55)"], [0.4, "rgba(255,110,30,0.2)"], [1, "rgba(255,80,20,0)"]]),
    [],
  );
  const coreTex = useMemo(
    () => radialTexture([[0, "rgba(255,225,170,0.55)"], [0.35, "rgba(255,160,60,0.25)"], [1, "rgba(255,120,30,0)"]]),
    [],
  );
  useEffect(
    () => () => {
      haloTex.dispose();
      coreTex.dispose();
    },
    [haloTex, coreTex],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = level();
    const fa = flicker(t, 0);
    const fb = flicker(t * 1.13, 2.1);
    if (a.current) {
      a.current.intensity = (4 + k * 7) * fa;
      // The light source wanders with the flames, so the light on the kund shifts.
      a.current.position.set(Math.sin(t * 2.7) * 0.08, 1.0 + Math.sin(t * 5.1) * 0.06, Math.cos(t * 2.3) * 0.08);
    }
    if (b.current) {
      b.current.intensity = (0.8 + k * 1.6) * fb;
      b.current.position.set(Math.cos(t * 3.4) * 0.12, 0.85, Math.sin(t * 3.9) * 0.12);
    }
    if (halo.current) {
      const s = (3 + k * 2) * (0.96 + fa * 0.05);
      halo.current.scale.set(s, s * 1.1, 1);
    }
    if (core.current) {
      const s = (0.6 + k * 0.35) * (0.9 + fb * 0.12);
      core.current.scale.set(s * 1.2, s, 1);
    }
  });

  return (
    <group>
      <pointLight ref={a} color="#ff9a3c" distance={14} decay={1.6} />
      <pointLight ref={b} color="#ff6a1e" distance={6} decay={2} />
      <sprite ref={halo} position-y={0.75} renderOrder={0}>
        <spriteMaterial map={haloTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <sprite ref={core} position-y={0.55} renderOrder={2}>
        <spriteMaterial map={coreTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
}

/* ------------------------------------------------------------------ */

/** The whole fire. `pit` is the inner width of the kund; the group sits on the pit floor. */
export default function Fire({ pit, level }: { pit: number; level: () => number }) {
  return (
    <group>
      <Hearth size={pit} level={level} />
      <group position-y={0.3}>
        <Flames level={level} />
      </group>
      <Sparks level={level} />
      <Smoke />
      <FireLight level={level} />
    </group>
  );
}
