"use client";

import {
  motion,
  motionValue,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";

import { useReduceMotion } from "@/components/kankotri/useReduceMotion";

/* ------------------------------------------------------------------ */
/* One shared tilt source for the whole page                           */
/* ------------------------------------------------------------------ */

// -1..1 on each axis. Mouse position on desktop, device tilt on phones.
const tiltX = motionValue(0);
const tiltY = motionValue(0);
let users = 0;
let detach: (() => void) | null = null;

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

function attach() {
  const fine = window.matchMedia("(pointer: fine)").matches;

  if (fine) {
    const onMove = (e: PointerEvent) => {
      tiltX.set(clamp((e.clientX / window.innerWidth) * 2 - 1));
      tiltY.set(clamp((e.clientY / window.innerHeight) * 2 - 1));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }

  // Phones: gamma is left/right, beta is front/back. People hold a phone at
  // all sorts of angles, so beta is measured against a slowly drifting
  // baseline instead of a fixed "upright".
  let base: number | null = null;
  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null) return;
    base = base == null ? e.beta : base + (e.beta - base) * 0.02;
    tiltX.set(clamp(e.gamma / 25));
    tiltY.set(clamp((e.beta - base) / 20));
  };
  window.addEventListener("deviceorientation", onOrient);
  return () => window.removeEventListener("deviceorientation", onOrient);
}

/** Shared tilt, -1..1 on each axis. Listeners live only while something uses it. */
export function useTilt(enabled = true): { x: MotionValue<number>; y: MotionValue<number> } {
  useEffect(() => {
    if (!enabled) return;
    users += 1;
    if (users === 1) detach = attach();
    return () => {
      users -= 1;
      if (users === 0) {
        detach?.();
        detach = null;
        tiltX.set(0);
        tiltY.set(0);
      }
    };
  }, [enabled]);
  return { x: tiltX, y: tiltY };
}

/**
 * iOS only reports device tilt after the user grants permission, and the
 * request must come from a tap. Call this from the Gate's open button.
 * Elsewhere it is a no-op.
 */
export function requestTiltPermission() {
  const DOE = typeof window !== "undefined" ? window.DeviceOrientationEvent : undefined;
  const ask = (DOE as unknown as { requestPermission?: () => Promise<string> } | undefined)
    ?.requestPermission;
  if (typeof ask === "function") ask.call(DOE).catch(() => {});
}

/** Spring-smoothed shared tilt scaled to `range`, for parallax layers. */
export function useTiltOffset(range: number, enabled = true) {
  const { x, y } = useTilt(enabled);
  const sx = useSpring(x, { stiffness: 60, damping: 18 });
  const sy = useSpring(y, { stiffness: 60, damping: 18 });
  return {
    x: useTransform(sx, (v) => (enabled ? v * range : 0)),
    y: useTransform(sy, (v) => (enabled ? v * range * 0.7 : 0)),
  };
}

/* ------------------------------------------------------------------ */
/* Tilt3D: a surface that leans toward the finger / mouse / phone      */
/* ------------------------------------------------------------------ */

type TiltCtx = { x: MotionValue<number>; y: MotionValue<number> } | null;
const TiltContext = createContext<TiltCtx>(null);

const FINE = typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

export function Tilt3D({
  children,
  className = "",
  max = 8,
  perspective = 900,
}: {
  children: ReactNode;
  className?: string;
  /** Largest lean, in degrees. */
  max?: number;
  perspective?: number;
}) {
  const reduce = useReduceMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { margin: "100px" });
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const hovering = useRef(false);

  // Phones follow the device tilt while on screen; desktops lean only under the mouse.
  const shared = useTilt(!reduce && !FINE && inView);
  useEffect(() => {
    if (reduce || FINE || !inView) return;
    const a = shared.x.on("change", (v) => x.set(v * 0.7));
    const b = shared.y.on("change", (v) => y.set(v * 0.7));
    return () => {
      a();
      b();
    };
  }, [reduce, inView, shared.x, shared.y, x, y]);

  const rotateY = useSpring(useTransform(x, (v) => v * max), { stiffness: 140, damping: 18 });
  const rotateX = useSpring(useTransform(y, (v) => -v * max), { stiffness: 140, damping: 18 });

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    hovering.current = true;
    const r = ref.current.getBoundingClientRect();
    x.set(clamp(((e.clientX - r.left) / r.width) * 2 - 1));
    y.set(clamp(((e.clientY - r.top) / r.height) * 2 - 1));
  };
  const onPointerLeave = () => {
    if (!hovering.current) return;
    hovering.current = false;
    x.set(0);
    y.set(0);
  };

  return (
    <TiltContext.Provider value={reduce ? null : { x, y }}>
      <motion.div
        ref={ref}
        className={className}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        style={reduce ? undefined : { rotateX, rotateY, transformPerspective: perspective }}
      >
        {children}
      </motion.div>
    </TiltContext.Provider>
  );
}

/** A soft light that slides across the nearest Tilt3D as it leans. Place it last, inside the clipped area. */
export function TiltGlare({ strength = 0.28 }: { strength?: number }) {
  const ctx = useContext(TiltContext);
  const fallback = useMotionValue(0);
  const gx = useTransform(ctx?.x ?? fallback, (v) => 50 + v * 45);
  const gy = useTransform(ctx?.y ?? fallback, (v) => 50 + v * 45);
  const bg = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,236,190,${strength}), transparent 55%)`;
  if (!ctx) return null;
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-0 mix-blend-soft-light"
      style={{ background: bg }}
    />
  );
}
