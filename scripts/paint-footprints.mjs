// Paints the two kumkum footprints used around the havan in the Saptapadi
// scene, and saves them as greyscale + alpha PNGs in public/kankotri/three.
// The scene tints them: kumkum red once a step is taken, a pale guide before.
//
//   node scripts/paint-footprints.mjs
//
// Painting is done once here rather than in the browser, where it would
// hold up a phone for a few hundred milliseconds.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

// Keep in step with PRINT_* in components/kankotri/three/HavanScene.tsx.
const PX = 300; // pixels per foot length, heel to toe
const PAD = 18;
const W = 144;
const H = PX + 2 * PAD;

/* ------------------------------------------------------------------ */
/* Noise                                                               */
/* ------------------------------------------------------------------ */

/** A small seeded random source, so the prints come out the same every run. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Three octaves of value noise on a wrapping 64 x 64 lattice, 0..1. Inputs must be positive. */
function fbmFrom(rand) {
  const grid = new Float32Array(64 * 64);
  for (let i = 0; i < grid.length; i += 1) grid[i] = rand();
  const noise = (x, y) => {
    const xi = x | 0;
    const yi = y | 0;
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const x0 = xi & 63;
    const x1 = (xi + 1) & 63;
    const y0 = (yi & 63) << 6;
    const y1 = ((yi + 1) & 63) << 6;
    const a = grid[y0 + x0];
    const b = grid[y0 + x1];
    const c = grid[y1 + x0];
    const d = grid[y1 + x1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x, y) => noise(x, y) * 0.53 + noise(x * 2.1 + 17, y * 2.1 + 17) * 0.27 + noise(x * 4.3 + 41, y * 4.3 + 41) * 0.2;
}

/* ------------------------------------------------------------------ */
/* The sole, as distances                                              */
/* ------------------------------------------------------------------ */

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Smooth union of two distances: blends pads into one sole. */
const smin = (a, b, k) => {
  const h = clamp01(0.5 + (0.5 * (b - a)) / k);
  return b + (a - b) * h - k * h * (1 - h);
};
const oval = (cx, cy, rx, ry, rot = 0) => ({ cx, cy, rx, ry, c: Math.cos(rot), s: Math.sin(rot), m: Math.min(rx, ry) });
/** Approximate signed distance to an ellipse. */
function ellipse(x, y, o) {
  const dx = x - o.cx;
  const dy = y - o.cy;
  const u = (dx * o.c + dy * o.s) / o.rx;
  const v = (dy * o.c - dx * o.s) / o.ry;
  return (Math.sqrt(u * u + v * v) - 1) * o.m;
}
function capsule(x, y, ax, ay, bx, by, r) {
  const px = x - ax;
  const py = y - ay;
  const ex = bx - ax;
  const ey = by - ay;
  const h = clamp01((px * ex + py * ey) / (ex * ex + ey * ey));
  const qx = px - ex * h;
  const qy = py - ey * h;
  return Math.sqrt(qx * qx + qy * qy) - r;
}

// A right foot in foot lengths: x across (big toe at -x), y heel (0) to toe (1).
const HEEL = oval(0.01, 0.135, 0.125, 0.135);
const BALL = oval(-0.005, 0.655, 0.175, 0.095, -0.18);
const TOES = [
  oval(-0.105, 0.855, 0.058, 0.07, -0.1),
  oval(-0.025, 0.845, 0.036, 0.042),
  oval(0.035, 0.832, 0.032, 0.038),
  oval(0.083, 0.808, 0.029, 0.034, 0.1),
  oval(0.124, 0.775, 0.026, 0.03, 0.2),
];

function sole(x, y) {
  const heel = ellipse(x, y, HEEL);
  // The outer edge of the arch touches the floor; the inner edge does not.
  const band = capsule(x, y, 0.065, 0.21, 0.1, 0.56, 0.068);
  const ball = ellipse(x, y, BALL);
  let toe = 1;
  for (const t of TOES) toe = Math.min(toe, ellipse(x, y, t));
  const foot = smin(smin(heel, band, 0.08), ball, 0.07);
  return { heel, band, ball, toe, foot, dist: Math.min(foot, toe) };
}

/* ------------------------------------------------------------------ */
/* Painting                                                            */
/* ------------------------------------------------------------------ */

/**
 * One footprint as grey + alpha rows: dense under heel, ball and toes,
 * thin along the arch, powdery at the edge.
 */
function paint(left, seed) {
  const rand = seeded(seed);
  const fbm = fbmFrom(rand);
  const out = Buffer.alloc(W * H * 2);
  for (let row = 0; row < H; row += 1) {
    const y = (H - PAD - row - 0.5) / PX;
    for (let col = 0; col < W; col += 1) {
      const x = ((col + 0.5 - W / 2) / PX) * (left ? -1 : 1);
      const i = (row * W + col) * 2;
      const s = sole(x, y);
      // Clear, but pale, so texture filtering adds no dark rim.
      out[i] = 230;
      if (s.dist > 0.04) continue;
      // Powder never leaves a clean line.
      const wob = (fbm(x * 34 + 40, y * 34 + 40) - 0.5) * 0.024;
      const dist = s.dist + wob;
      const press = Math.max(
        smooth(0, 0.05, -(s.heel + wob)),
        smooth(0, 0.045, -(s.ball + wob)),
        0.9 * smooth(0, 0.02, -(s.toe + wob)),
        0.5 * smooth(0, 0.03, -(s.band + wob)),
        0.35 * smooth(0, 0.015, -(s.foot + wob)),
      );
      const blotch = fbm(x * 12 + 31, y * 12 + 3);
      const cover = smooth(0.004, -0.004, dist) * clamp01(press * 0.9 + (blotch - 0.5) * 0.7 + 0.22);
      const grain = rand();
      let a = smooth(grain - 0.18, grain + 0.18, cover) * (0.7 + 0.3 * cover);
      // Loose specks just outside the edge.
      if (dist > 0 && dist < 0.02 && grain < 0.07 * (1 - dist / 0.02)) a = 0.45 + 0.4 * rand();
      // Heavy powder is a shade deeper than thin powder.
      out[i] = Math.round(255 * (1 - 0.3 * cover));
      out[i + 1] = Math.round(a * 255);
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* PNG (greyscale + alpha, 8 bit)                                      */
/* ------------------------------------------------------------------ */

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}
function png(pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 4; // greyscale + alpha
  const raw = Buffer.alloc(H * (1 + W * 2));
  for (let row = 0; row < H; row += 1) {
    raw[row * (1 + W * 2)] = 0; // no filter
    pixels.copy(raw, row * (1 + W * 2) + 1, row * W * 2, (row + 1) * W * 2);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "kankotri", "three");
mkdirSync(dir, { recursive: true });
for (const [name, left, seed] of [
  ["footprint-right.png", false, 11],
  ["footprint-left.png", true, 29],
]) {
  const file = png(paint(left, seed));
  writeFileSync(join(dir, name), file);
  console.log(`${name}: ${W} x ${H}, ${(file.length / 1024).toFixed(1)} KB`);
}
