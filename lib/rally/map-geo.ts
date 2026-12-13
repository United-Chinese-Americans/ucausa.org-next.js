// Where each rally goes on the national map (lib/data/chapters.ts statePaths coordinates).
import { statePaths } from "@/lib/data/chapters";
import { project, projectLower48 } from "./projection";
import { canadaFallback, regionOf } from "./regions";

type Box = { x: number; y: number; w: number; h: number };

/** Map frame: the statePaths space, widened for label columns and the bottom-left boxes. */
export const VB = { x: -70, y: -30, w: 1180, h: 700 };

/**
 * Alaska and Hawaii get their own boxes in the bottom-left row, beside the Bay Area box.
 * Their outlines (and dots) are moved from where Albers USA puts them into these boxes.
 */
export const STATE_BOXES = {
  AK: { x: 148, y: 548, w: 160, h: 117, title: "Alaska · 阿拉斯加" },
  HI: { x: 316, y: 575, w: 128, h: 90, title: "Hawaii · 夏威夷" },
} as const;
export type BoxedState = keyof typeof STATE_BOXES;

/** The Bay Area box, left of Alaska. */
export const BAY_BOX = { x: -60, y: 440, w: 200, h: 225 };

const TITLE_H = 18;
const PAD = 8;

function bbox(d: string): Box {
  const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  const xs = nums.filter((_, i) => i % 2 === 0);
  const ys = nums.filter((_, i) => i % 2 === 1);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Scale and offset that fit a state's outline into its box, below the title. */
function fit(code: BoxedState) {
  const src = bbox(statePaths[code]);
  const box = STATE_BOXES[code];
  const s = Math.min((box.w - 2 * PAD) / src.w, (box.h - TITLE_H - 2 * PAD) / src.h);
  return {
    s,
    dx: box.x + (box.w - src.w * s) / 2 - src.x * s,
    dy: box.y + TITLE_H + PAD + (box.h - TITLE_H - 2 * PAD - src.h * s) / 2 - src.y * s,
  };
}
export const BOX_FIT = { AK: fit("AK"), HI: fit("HI") };

/** SVG transform that draws a state's outline inside its box. */
export const boxTransform = (code: BoxedState) =>
  `translate(${BOX_FIT[code].dx} ${BOX_FIT[code].dy}) scale(${BOX_FIT[code].s})`;

function toBox(code: BoxedState, [x, y]: [number, number]): [number, number] {
  const f = BOX_FIT[code];
  const r = (v: number) => Math.round(v * 100) / 100;
  return [r(f.dx + x * f.s), r(f.dy + y * f.s)];
}

const NATURAL = { AK: bbox(statePaths.AK), HI: bbox(statePaths.HI) };
const inside = (b: Box, [x, y]: [number, number], pad = 4) =>
  x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;

/** Centre of a state's largest outline ring (so Michigan's dot isn't in the lake). */
function center(d: string): [number, number] {
  let best: { a: number; x: number; y: number } | null = null;
  for (const ring of d.split(/[Mm]/).filter(Boolean)) {
    const n = ring.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    const m = Math.floor(n.length / 2);
    let a = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m;
      const [x0, y0, x1, y1] = [n[2 * i], n[2 * i + 1], n[2 * j], n[2 * j + 1]];
      const c = x0 * y1 - x1 * y0;
      a += c;
      cx += (x0 + x1) * c;
      cy += (y0 + y1) * c;
    }
    if (a !== 0 && (!best || Math.abs(a) > Math.abs(best.a))) best = { a, x: cx / (3 * a), y: cy / (3 * a) };
  }
  return best ? [best.x, best.y] : [0, 0];
}

export type Located = { x: number; y: number; box: BoxedState | null };

/**
 * Map position of a rally. Rallies without coordinates go in the middle of their state
 * (or their province's main city in Canada), so a new rally always shows up. Alaska and
 * Hawaii rallies land in their boxes. Null for Online and for unrecognised places
 * without coordinates.
 */
export function locate(r: { state: string; lat: number | null; lng: number | null }): Located | null {
  const region = regionOf(r.state);
  let p: [number, number];
  if (r.lat !== null && r.lng !== null) {
    p = region?.country === "CA" ? projectLower48(r.lng, r.lat) : project(r.lng, r.lat);
  } else if (region?.country === "CA") {
    const c = canadaFallback(region.code);
    p = projectLower48(c.lng, c.lat);
  } else if (region?.code && statePaths[region.code]) {
    p = center(statePaths[region.code]);
  } else {
    return null;
  }
  // Albers USA already put Alaska and Hawaii points in its own insets; move them into ours.
  let box: BoxedState | null = null;
  if (region?.code === "AK" || region?.code === "HI") box = region.code;
  else if (region?.country !== "CA" && (r.lat ?? 0) > 50 && inside(NATURAL.AK, p)) box = "AK";
  else if (region?.country !== "CA" && (r.lat ?? 90) < 24 && inside(NATURAL.HI, p)) box = "HI";
  if (box) p = toBox(box, p);
  return { x: p[0], y: p[1], box };
}

/** Two-letter codes of the US states with a rally, and whether any rally is in Canada. */
export function rallyPlaces(rallies: { state: string }[]): { states: Set<string>; canada: boolean } {
  const states = new Set<string>();
  let canada = false;
  for (const r of rallies) {
    const region = regionOf(r.state);
    if (region?.country === "CA") canada = true;
    else if (region?.code) states.add(region.code);
  }
  return { states, canada };
}
