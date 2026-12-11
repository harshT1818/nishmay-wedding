"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/*
 * Finale: marigold and rose petals tumbling down through the footer, with
 * gold dust drifting up. One instanced mesh for every petal, one point
 * cloud for the dust.
 */

const PETAL_COLORS = ["#f5a623", "#f7c548", "#e8772e", "#f08a24", "#c2485a", "#e8a598"];

function petalGeometry() {
  const s = new THREE.Shape()
    .moveTo(0, 0)
    .bezierCurveTo(0.6, 0.3, 0.5, 1.0, 0, 1.3)
    .bezierCurveTo(-0.5, 1.0, -0.6, 0.3, 0, 0);
  const g = new THREE.ShapeGeometry(s, 10);
  // Cup the petal slightly so it catches light as it turns.
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    pos.setZ(i, x * x * 0.6);
  }
  g.center();
  g.scale(0.09, 0.09, 0.09);
  g.computeVertexNormals();
  return g;
}

type Petal = {
  x: number;
  y: number;
  z: number;
  fall: number;
  sway: number;
  swayRate: number;
  phase: number;
  rx: number;
  ry: number;
  rz: number;
  spin: THREE.Vector3;
  scale: number;
};

function Petals({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh | null>(null);
  const viewport = useThree((s) => s.viewport);
  const geo = useMemo(() => petalGeometry(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const petals = useRef<Petal[]>([]);
  useEffect(() => () => geo.dispose(), [geo]);

  const spread = (w: number, h: number, initial: boolean): Petal => ({
    x: (Math.random() - 0.5) * w * 1.1,
    y: initial ? (Math.random() - 0.5) * h : h / 2 + 0.3 + Math.random() * 0.8,
    z: -2.5 + Math.random() * 4,
    fall: 0.35 + Math.random() * 0.4,
    sway: 0.15 + Math.random() * 0.35,
    swayRate: 0.6 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    rx: Math.random() * Math.PI * 2,
    ry: Math.random() * Math.PI * 2,
    rz: Math.random() * Math.PI * 2,
    spin: new THREE.Vector3(0.8 + Math.random() * 2, 0.5 + Math.random() * 1.6, 0.3 + Math.random()),
    scale: 0.7 + Math.random() * 0.7,
  });

  // Seed once the viewport is known; colours are fixed per petal.
  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    petals.current = Array.from({ length: count }, () => spread(viewport.width, viewport.height, true));
    const c = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      m.setColorAt(i, c.set(PETAL_COLORS[i % PETAL_COLORS.length]));
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  useFrame(({ clock }, rawDt) => {
    const m = mesh.current;
    if (!m || petals.current.length === 0) return;
    const dt = Math.min(rawDt, 0.05); // no jump after a tab switch
    const t = clock.elapsedTime;
    const bottom = -viewport.height / 2 - 0.4;
    petals.current.forEach((p, i) => {
      p.y -= p.fall * dt;
      if (p.y < bottom) petals.current[i] = p = spread(viewport.width, viewport.height, false);
      p.rx += p.spin.x * dt;
      p.ry += p.spin.y * dt;
      p.rz += p.spin.z * dt;
      dummy.position.set(p.x + Math.sin(t * p.swayRate + p.phase) * p.sway, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[geo, undefined, count]} frustumCulled={false}>
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.55} metalness={0.05} />
    </instancedMesh>
  );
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

function Scene() {
  const portrait = useThree((s) => s.size.height > s.size.width);
  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2, 4, 5]} intensity={2.2} color="#ffe2b0" />
      <Petals count={portrait ? 55 : 100} />
      <Dust count={portrait ? 50 : 90} />
    </>
  );
}

export default function PetalScene({ running }: { running: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={running ? "always" : "never"}
      camera={{ fov: 45, near: 0.1, far: 30, position: [0, 0, 6] }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden
    >
      <Scene />
    </Canvas>
  );
}
