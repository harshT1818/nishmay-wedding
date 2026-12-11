import type { CSSProperties, ReactNode } from "react";

import type { IconName, L } from "@/content/kankotri";
import { Tx } from "@/components/invitation/WeddingExperience";

/* ------------------------------------------------------------------ */
/* Card line-art, recoloured through a mask                            */
/* ------------------------------------------------------------------ */

export function CardIcon({
  name,
  className = "",
  style,
  label,
}: {
  name: IconName;
  className?: string;
  style?: CSSProperties;
  label?: string;
}) {
  const url = `url(/kankotri/icons/${name}.png)`;
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`k-icon ${className}`}
      style={{ WebkitMaskImage: url, maskImage: url, ...style }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Cusped (multifoil) Mughal arch, as on the card's cover              */
/* ------------------------------------------------------------------ */

function buildArchPath(spring = 0.42, lobes = 4, depth = 0.38, top = 0.07): string {
  // Left half of a pointed arch: an arc from (0, spring) to the apex (0.5, 0)
  // whose centre sits on the springing line. Each segment is drawn as a lobe
  // bulging away from the opening, which leaves cusps pointing inward.
  const c = 0.25 + spring * spring;
  const cx = c;
  const cy = spring;
  const start = Math.atan2(spring - cy, 0 - cx); // = PI
  // Sweep upward (through -PI/2), not down through the opening.
  const end = Math.atan2(0 - cy, 0.5 - cx) + Math.PI * 2;
  const pts: [number, number][] = [];
  for (let i = 0; i <= lobes; i += 1) {
    const a = start + ((end - start) * i) / lobes;
    pts.push([cx + c * Math.cos(a), cy + c * Math.sin(a)]);
  }
  const f = (n: number) => (Math.round(n * 1000) / 10).toString();
  // Leave headroom so the outward lobes stay inside the box.
  const fy = (n: number) => f(top + n * (1 - top));
  const lobe = (p: [number, number], q: [number, number]) => {
    const mx = (p[0] + q[0]) / 2;
    const my = (p[1] + q[1]) / 2;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const nx = mx - cx;
    const ny = my - cy;
    const nl = Math.hypot(nx, ny) || 1;
    const k = depth * len;
    return `Q${f(mx + (nx / nl) * k)},${fy(my + (ny / nl) * k)} ${f(q[0])},${fy(q[1])}`;
  };

  let d = `M0,100 L0,${fy(spring)}`;
  for (let i = 0; i < lobes; i += 1) d += ` ${lobe(pts[i], pts[i + 1])}`;
  const mirror = (p: [number, number]): [number, number] => [1 - p[0], p[1]];
  const right = pts.map(mirror).reverse();
  for (let i = 0; i < lobes; i += 1) d += ` ${lobe(right[i], right[i + 1])}`;
  d += " L100,100 Z";
  return d;
}

export const ARCH_PATH = buildArchPath();

const archMask = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${ARCH_PATH}' fill='black'/></svg>`,
)}")`;

/** A cusped-arch shaped window. Children are clipped to the arch. */
export function ArchWindow({
  children,
  className = "",
  frame = true,
  frameColor = "#d4aa5a",
}: {
  children: ReactNode;
  className?: string;
  frame?: boolean;
  frameColor?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          WebkitMaskImage: archMask,
          maskImage: archMask,
          WebkitMaskSize: "100% 100%",
          maskSize: "100% 100%",
        }}
      >
        {children}
      </div>
      {frame && (
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <path
            d={ARCH_PATH}
            fill="none"
            stroke={frameColor}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bands and headings                                                  */
/* ------------------------------------------------------------------ */

export function Lattice({ tone = "maroon" }: { tone?: "maroon" | "teal" }) {
  return (
    <div
      aria-hidden
      className={`k-lattice ${tone === "teal" ? "k-lattice--teal" : ""}`}
    />
  );
}

export function Eyebrow({
  v,
  className = "",
}: {
  v: L;
  className?: string;
}) {
  return (
    <p
      className={`k-caps flex items-center gap-3 text-[11px] tracking-[0.32em] sm:text-xs ${className}`}
    >
      <span aria-hidden className="h-px w-8 bg-current opacity-60" />
      <Tx v={v} />
    </p>
  );
}

export function SectionNumber({ n, className = "" }: { n: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`k-caps text-[11px] tracking-[0.3em] opacity-60 ${className}`}
    >
      {n}
    </span>
  );
}
