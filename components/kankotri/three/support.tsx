"use client";

import { Component, useSyncExternalStore, type ReactNode } from "react";

/* ------------------------------------------------------------------ */
/* Can this device afford a WebGL scene?                               */
/* ------------------------------------------------------------------ */

let cached: boolean | null = null;

function probe(): boolean {
  if (cached !== null) return cached;
  try {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    // Respect Data Saver, and skip phones with very little memory.
    if (nav.connection?.saveData) return (cached = false);
    if (nav.deviceMemory !== undefined && nav.deviceMemory < 2) return (cached = false);

    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    cached = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}

const noop = () => () => {};

/** False on the server and during hydration, then whether WebGL scenes should run. */
export function useCan3D(): boolean {
  return useSyncExternalStore(noop, probe, () => false);
}

/* ------------------------------------------------------------------ */
/* If a scene throws, fall back to the 2D design instead of a blank    */
/* ------------------------------------------------------------------ */

export class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
