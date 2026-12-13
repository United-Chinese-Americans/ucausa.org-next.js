"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { statePaths } from "@/lib/data/chapters";
import { project } from "@/lib/rally/projection";
import { BAY_BOX as INSET, STATE_BOXES, VB, boxTransform, locate, rallyPlaces, type BoxedState } from "@/lib/rally/map-geo";
import styles from "./RallyMap.module.css";

export type MapRally = {
  slug: string;
  city: string;
  state: string;
  regionLabel: string | null;
  /** Null when not known yet: the dot then goes in the middle of the state. */
  lat: number | null;
  lng: number | null;
  posters: string[];
  whenText: string;
  venue: string | null;
};

type Props = {
  rallies: MapRally[];
  onOpenPoster?: (urls: string[], index: number) => void;
  onSelectCity?: (slug: string) => void;
  /**
   * Photo mode (the photo wall): approved photos per city name. Labels show the count,
   * and clicking a city calls `onPickCity` instead of showing its poster.
   */
  photoCounts?: Record<string, number>;
  onPickCity?: (city: string) => void;
};

/** The distinct cities of some rallies, in order. */
const citiesOf = (rallies: MapRally[]) => [...new Set(rallies.map((r) => r.city))];

/** Photo mode labels end in the photo count, " · 12"; nothing without photos. */
function countSuffix(counts: Record<string, number> | undefined, rallies: MapRally[]): string {
  if (!counts) return "";
  const n = citiesOf(rallies).reduce((sum, c) => sum + (counts[c] ?? 0), 0);
  return n > 0 ? ` · ${n}` : "";
}

const LEFT_X = -60;
const RIGHT_X = 978;
const TOP_Y = -14;
const BOTTOM_Y = 646;
const LABEL_GAP = 17;
/** Drawn in their own boxes instead. */
const SKIP_STATES = new Set(["AK", "HI"]);
/** How far the map zooms in under the mouse. */
const ZOOM = 3;
/** Dot sizes in screen pixels (map units at zoom 1). */
const DOT_R = 4.5;
const DOT_R_ACTIVE = 6;
const HIT_R = 11;

/** Rough label width in map units, for 12.5px labels. */
const textWidth = (s: string) => s.length * 7;

// Label offsets (in inset pixels) for Bay Area cities whose labels would collide.
const BAY_LABEL: Record<string, { dx: number; dy: number; anchor: "start" | "end" }> = {
  "san-francisco": { dx: 7, dy: -5, anchor: "start" },
  oakland: { dx: 7, dy: 11, anchor: "start" },
  cupertino: { dx: -7, dy: 3.5, anchor: "end" },
  "silicon-valley": { dx: 7, dy: -3, anchor: "start" },
};
const BAY_DEFAULT = { dx: 7, dy: 3.5, anchor: "start" as const };

type Anchor = "start" | "end" | "middle";

type Marker = { key: string; label: string; x: number; y: number; rallies: MapRally[]; box: BoxedState | null };

type Placed = Marker & {
  label_: { x: number; y: number; anchor: Anchor; leader: boolean };
};

/** A marker on the zoomed-in map: nearby markers merged, labelled beside the dot. */
type ZoomMarker = Marker & { text: { x: number; y: number; anchor: Anchor } | null };

/** Spreads sorted positions apart so labels don't overlap, staying within [min, max]. */
function spread(values: number[], gap: number, min: number, max: number): number[] {
  if (values.length === 0) return [];
  // Tighten the gap when there are more labels than fit.
  const g = Math.min(gap, (max - min) / Math.max(1, values.length - 1));
  const out = [...values];
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + g);
  const overflow = out[out.length - 1] - max;
  if (overflow > 0) for (let i = 0; i < out.length; i++) out[i] -= overflow;
  for (let i = out.length - 2; i >= 0; i--) out[i] = Math.min(out[i], out[i + 1] - g);
  const underflow = min - out[0];
  if (underflow > 0) for (let i = 0; i < out.length; i++) out[i] += underflow;
  return out;
}

function layout(rallies: MapRally[], suffix: (rallies: MapRally[]) => string): Placed[] {
  // One marker per city on the main map; rallies in a region (the Bay Area) share one
  // marker, and so do two rallies entered for the same city.
  const groups = new Map<string, { rallies: MapRally[]; at: NonNullable<ReturnType<typeof locate>>[] }>();
  for (const r of rallies) {
    const at = locate(r);
    if (!at) continue;
    const key = r.regionLabel ?? `${r.city}|${r.state}`;
    const g = groups.get(key) ?? { rallies: [], at: [] };
    g.rallies.push(r);
    g.at.push(at);
    groups.set(key, g);
  }
  const markers: Marker[] = [...groups.entries()].map(([key, { rallies: rs, at }]) => {
    const x = at.reduce((s, p) => s + p.x, 0) / at.length;
    const y = at.reduce((s, p) => s + p.y, 0) / at.length;
    return { key, label: (rs[0].regionLabel ?? rs[0].city) + suffix(rs), x, y, rallies: rs, box: at[0].box };
  });
  // Alaska and Hawaii dots are labelled beside the dot, inside their boxes.
  const mainland = markers.filter((m) => !m.box);

  // Label zones, laid out like the poster: the West Coast in a column on the left, the
  // Upper Midwest and Great Lakes along the top, the Ohio Valley along the bottom, and
  // the East Coast in a column on the right. Everything else is labelled beside its dot.
  const left = mainland.filter((m) => m.x < 200).sort((a, b) => a.y - b.y);
  const top = mainland.filter((m) => m.x >= 500 && m.x <= 800 && m.y < 250).sort((a, b) => a.x - b.x);
  const bottom = mainland
    .filter((m) => m.x >= 560 && m.x <= 760 && m.y >= 250 && m.y < 400)
    .sort((a, b) => a.x - b.x);
  const right = mainland
    .filter((m) => m.x > 760 && !top.includes(m) && !bottom.includes(m))
    .sort((a, b) => a.y - b.y);
  const placed: Placed[] = [];

  spread(left.map((m) => m.y), LABEL_GAP, 10, 395).forEach((y, i) =>
    placed.push({ ...left[i], label_: { x: LEFT_X + 74, y, anchor: "end", leader: true } }),
  );
  spread(right.map((m) => m.y), LABEL_GAP, 10, 600).forEach((y, i) =>
    placed.push({ ...right[i], label_: { x: RIGHT_X, y, anchor: "start", leader: true } }),
  );
  // Top and bottom labels alternate between two rows so long names fit.
  spread(top.map((m) => m.x), 62, 340, 960).forEach((x, i) =>
    placed.push({ ...top[i], label_: { x, y: TOP_Y + (i % 2) * LABEL_GAP, anchor: "middle", leader: true } }),
  );
  spread(bottom.map((m) => m.x), 64, 518, 820).forEach((x, i) =>
    placed.push({ ...bottom[i], label_: { x, y: BOTTOM_Y + (i % 2) * LABEL_GAP, anchor: "middle", leader: true } }),
  );
  for (const m of markers) {
    if (placed.some((p) => p.key === m.key)) continue;
    // Beside the dot, on the left if another dot sits under the label on the right.
    const w = textWidth(m.label);
    const blocked = markers.some((o) => o !== m && o.x > m.x && o.x < m.x + 12 + w && Math.abs(o.y - m.y) < 10);
    placed.push({
      ...m,
      label_: blocked
        ? { x: m.x - 9, y: m.y + 4, anchor: "end", leader: false }
        : { x: m.x + 9, y: m.y + 4, anchor: "start", leader: false },
    });
  }
  return placed;
}

/** A dot in the Alaska or Hawaii box named just like its box ("Hawaii") needs no label. */
const namedByBox = (m: Marker) => !!m.box && STATE_BOXES[m.box].title.startsWith(m.label);

type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Markers for the map zoomed in `k` times: markers still too close to tell apart are
 * merged (the popup lists all their rallies), and each label goes on whichever side of
 * its dot is free. Labels that fit nowhere are left off; they show on hover.
 */
function zoomLayout(markers: Marker[], k: number): ZoomMarker[] {
  const near = 12 / k;
  const groups: Marker[][] = [];
  for (const m of [...markers].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const g = groups.find((items) => items.some((o) => Math.hypot(o.x - m.x, o.y - m.y) < near));
    if (g) g.push(m);
    else groups.push([m]);
  }
  const merged: Marker[] = groups.map((items) => ({
    key: `z:${items.map((i) => i.key).join("+")}`,
    label: items.map((i) => i.label).join(" · "),
    x: items.reduce((s, i) => s + i.x, 0) / items.length,
    y: items.reduce((s, i) => s + i.y, 0) / items.length,
    rallies: items.flatMap((i) => i.rallies),
    box: items[0].box,
  }));

  // Everything below is in map units; divide pixel sizes by k.
  const px = (v: number) => v / k;
  const taken: Box[] = merged.map((m) => ({ x: m.x - px(6), y: m.y - px(6), w: px(12), h: px(12) }));
  return merged.map((m) => {
    const w = px(textWidth(m.label));
    const h = px(13);
    const options: { text: ZoomMarker["text"] & object; box: Box }[] = [
      { text: { x: m.x + px(9), y: m.y + px(4), anchor: "start" }, box: { x: m.x + px(8), y: m.y - px(7), w, h } },
      { text: { x: m.x - px(9), y: m.y + px(4), anchor: "end" }, box: { x: m.x - px(8) - w, y: m.y - px(7), w, h } },
      { text: { x: m.x, y: m.y - px(9), anchor: "middle" }, box: { x: m.x - w / 2, y: m.y - px(20), w, h } },
      { text: { x: m.x, y: m.y + px(18), anchor: "middle" }, box: { x: m.x - w / 2, y: m.y + px(7), w, h } },
    ];
    const free = options.find((o) => !taken.some((t) => overlaps(t, o.box)));
    if (!free) return { ...m, text: null };
    taken.push(free.box);
    return { ...m, text: free.text };
  });
}

export default function RallyMap({ rallies, onOpenPoster, onSelectCity, photoCounts, onPickCity }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  // Zoom: `focus` is the pointer position as a fraction of the map; the point under it
  // stays put while the map grows around it, so every corner stays reachable.
  const [focus, setFocus] = useState<[number, number]>([0.5, 0.5]);
  const [zoomTarget, setZoomTarget] = useState(1);
  const [k, setK] = useState(1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pointerOver = useRef(false);

  const photoMode = !!photoCounts;
  const countOf = (city: string) => photoCounts?.[city] ?? 0;
  const suffix = (rs: MapRally[]) => countSuffix(photoCounts, rs);
  const placed = useMemo(() => layout(rallies, (rs) => countSuffix(photoCounts, rs)), [rallies, photoCounts]);
  const zoomed = useMemo(() => zoomLayout(placed, ZOOM), [placed]);
  const places = useMemo(() => rallyPlaces(rallies), [rallies]);
  // The Bay Area box shows the Bay Area rallies whose exact place is known.
  const bay = useMemo(
    () =>
      rallies.filter(
        (r): r is MapRally & { lat: number; lng: number } =>
          r.regionLabel === "Bay Area" && r.lat !== null && r.lng !== null,
      ),
    [rallies],
  );

  // Bay Area inset: zoom the same projection onto the Bay Area cities.
  const bayBox = useMemo(() => {
    if (bay.length === 0) return null;
    const pts = bay.map((r) => project(r.lng, r.lat));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const pad = 4;
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    const size = Math.max(Math.max(...xs) - minX + pad, Math.max(...ys) - minY + pad);
    return { minX: minX - size * 0.15, minY, size: size * 1.3 };
  }, [bay]);

  // Ease the zoom toward its target, one step per frame.
  useEffect(() => {
    if (k === zoomTarget) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = requestAnimationFrame(() =>
      setK((cur) => (reduce || Math.abs(zoomTarget - cur) < 0.02 ? zoomTarget : cur + (zoomTarget - cur) * 0.25)),
    );
    return () => cancelAnimationFrame(id);
  }, [k, zoomTarget]);

  const view = {
    x: VB.x + focus[0] * VB.w * (1 - 1 / k),
    y: VB.y + focus[1] * VB.h * (1 - 1 / k),
    w: VB.w / k,
    h: VB.h / k,
  };
  /** 0 at the full map, 1 fully zoomed in. */
  const t = (k - 1) / (ZOOM - 1);

  const activeKey = pinned ?? hover;
  const active = activeKey ? findTarget(activeKey) : null;

  function findTarget(key: string): { rallies: MapRally[]; x: number; y: number } | null {
    const bayRally = bay.find((r) => `bay:${r.slug}` === key);
    if (bayRally && bayBox) {
      const [px, py] = project(bayRally.lng, bayRally.lat);
      const s = INSET.w / bayBox.size;
      return { rallies: [bayRally], x: INSET.x + (px - bayBox.minX) * s, y: INSET.y + 22 + (py - bayBox.minY) * s };
    }
    const m = placed.find((p) => p.key === key) ?? zoomed.find((z) => z.key === key);
    return m ? { rallies: m.rallies, x: m.x, y: m.y } : null;
  }

  function unpin() {
    setPinned(null);
    if (!pointerOver.current) setZoomTarget(1);
  }

  useEffect(() => {
    if (!pinned) return;
    const close = () => {
      setPinned(null);
      if (!pointerOver.current) setZoomTarget(1);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [pinned]);

  // Zoom follows the mouse only; touch screens keep the whole map and tap to open.
  function onPointerMove(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    pointerOver.current = true;
    // Hold still while a city is pinned, or while the pointer is over the popup.
    const svg = svgRef.current;
    if (pinned || !svg || !svg.contains(e.target as Node)) return;
    const r = svg.getBoundingClientRect();
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    setFocus([clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)]);
    setZoomTarget(ZOOM);
  }

  function onPointerLeave(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    pointerOver.current = false;
    if (!pinned) setZoomTarget(1);
  }

  // In photo mode a marker for one city with photos goes straight to them; anything
  // else (several cities, or none yet) opens the popup.
  function choose(key: string) {
    const cities = photoMode ? citiesOf(findTarget(key)?.rallies ?? []) : [];
    if (onPickCity && cities.length === 1 && countOf(cities[0]) > 0) {
      setPinned(null);
      setHover(null);
      setZoomTarget(1);
      onPickCity(cities[0]);
      return;
    }
    setPinned((p) => (p === key ? null : key));
  }

  const handlers = (key: string) => ({
    onMouseEnter: () => setHover(key),
    onMouseLeave: () => setHover((h) => (h === key ? null : h)),
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      choose(key);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        choose(key);
      }
    },
    tabIndex: 0,
    role: "button",
  });

  // Popup position as a percentage of the visible map.
  const pos = active
    ? { left: ((active.x - view.x) / view.w) * 100, top: ((active.y - view.y) / view.h) * 100 }
    : null;

  // Pixel sizes in map units at the current zoom.
  const px = (v: number) => v / k;

  return (
    <div className={styles.wrap} ref={wrapRef} onClick={unpin}>
      <div className={styles.stage} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
        <svg
          ref={svgRef}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          className={`${styles.svg} ${k > 1 ? styles.svgZoomed : ""}`}
          role="img"
          aria-label="Map of rally cities"
        >
          <text x={250} y={34} className={`${styles.country} ${places.canada ? styles.countryOn : ""}`}>
            CANADA · 加拿大
          </text>
          {(Object.keys(STATE_BOXES) as BoxedState[]).map((code) => {
            const box = STATE_BOXES[code];
            return (
              <g key={code}>
                <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={10} className={styles.inset} />
                <text x={box.x + 10} y={box.y + 16} className={styles.insetTitle} style={{ fontSize: px(12) }}>
                  {box.title}
                </text>
                <path
                  d={statePaths[code]}
                  transform={boxTransform(code)}
                  className={places.states.has(code) ? styles.stateOn : styles.stateOff}
                />
              </g>
            );
          })}
          {Object.entries(statePaths).map(([code, d]) =>
            SKIP_STATES.has(code) ? null : (
              <path key={code} d={d} className={places.states.has(code) ? styles.stateOn : styles.stateOff} />
            ),
          )}

          {/* Full map: labels in columns with leader lines. Fades out as the map zooms in. */}
          <g style={{ opacity: Math.max(0, 1 - t * 3) }} pointerEvents={t > 0.3 ? "none" : undefined}>
            {placed.map((m) =>
              m.label_.leader ? (
                <polyline
                  key={`l-${m.key}`}
                  className={styles.leader}
                  points={
                    m.label_.anchor === "middle"
                      ? `${m.x},${m.y} ${m.label_.x},${m.label_.y + (m.label_.y > m.y ? -13 : 4)}`
                      : `${m.x},${m.y} ${m.label_.anchor === "end" ? m.label_.x + 4 : m.label_.x - 4},${m.label_.y - 4}`
                  }
                />
              ) : null,
            )}

            {placed.map((m) => (
              <g key={m.key} className={styles.marker} {...handlers(m.key)} aria-label={`${m.label}: ${photoMode ? "show photos" : "show poster"}`}>
                <circle cx={m.x} cy={m.y} r={px(HIT_R)} className={styles.hit} />
                <circle cx={m.x} cy={m.y} r={px(activeKey === m.key ? DOT_R_ACTIVE : DOT_R)} className={styles.dot} />
                {!namedByBox(m) && (
                  <text
                    x={m.label_.x}
                    y={m.label_.y}
                    textAnchor={m.label_.anchor}
                    className={`${styles.label} ${activeKey === m.key ? styles.labelActive : ""}`}
                  >
                    {m.label}
                  </text>
                )}
              </g>
            ))}
          </g>

          {/* Zoomed in: dots keep their size, labels sit beside them. */}
          {t > 0 && (
            <g style={{ opacity: t }} pointerEvents={t < 0.3 ? "none" : undefined}>
              {zoomed.map((m) => {
                const on = activeKey === m.key;
                return (
                  <g key={m.key} className={styles.marker} {...handlers(m.key)} aria-label={`${m.label}: ${photoMode ? "show photos" : "show poster"}`}>
                    <circle cx={m.x} cy={m.y} r={px(HIT_R)} className={styles.hit} />
                    <circle
                      cx={m.x}
                      cy={m.y}
                      r={px(on ? DOT_R_ACTIVE : DOT_R)}
                      className={styles.dot}
                      style={{ strokeWidth: px(1.6) }}
                    />
                    {(m.text || on) && !namedByBox(m) && (
                      <text
                        x={m.text?.x ?? m.x + px(9)}
                        y={m.text?.y ?? m.y + px(4)}
                        textAnchor={m.text?.anchor ?? "start"}
                        className={`${styles.label} ${on ? styles.labelActive : ""}`}
                        style={{ fontSize: px(12.5), strokeWidth: px(3) }}
                      >
                        {m.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {bayBox && (
            <g>
              <rect x={INSET.x} y={INSET.y} width={INSET.w} height={INSET.h} rx={10} className={styles.inset} />
              <text x={INSET.x + 10} y={INSET.y + 16} className={styles.insetTitle} style={{ fontSize: px(12) }}>
                Bay Area · 湾区
              </text>
              <svg
                x={INSET.x}
                y={INSET.y + 22}
                width={INSET.w}
                height={INSET.h - 26}
                viewBox={`${bayBox.minX} ${bayBox.minY} ${bayBox.size} ${bayBox.size * ((INSET.h - 26) / INSET.w)}`}
                preserveAspectRatio="xMinYMin meet"
              >
                <path d={statePaths.CA} className={styles.stateOn} />
                {bay.map((r) => {
                  const [x, y] = project(r.lng, r.lat);
                  const key = `bay:${r.slug}`;
                  // Inset pixels → inset units, kept the same size on screen at any zoom.
                  const unit = bayBox.size / INSET.w / k;
                  const lbl = BAY_LABEL[r.slug] ?? BAY_DEFAULT;
                  return (
                    <g key={r.slug} className={styles.marker} {...handlers(key)} aria-label={`${r.city}: ${photoMode ? "show photos" : "show poster"}`}>
                      <circle cx={x} cy={y} r={9 * unit} className={styles.hit} />
                      <circle
                        cx={x}
                        cy={y}
                        r={(activeKey === key ? 5 : 3.8) * unit}
                        className={styles.dot}
                        style={{ strokeWidth: 1.6 * unit }}
                      />
                      <text
                        x={x + lbl.dx * unit}
                        y={y + lbl.dy * unit}
                        textAnchor={lbl.anchor}
                        className={`${styles.label} ${activeKey === key ? styles.labelActive : ""}`}
                        style={{ fontSize: 11 * unit, strokeWidth: 3 * unit }}
                      >
                        {r.city}
                        {suffix([r])}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </g>
          )}
        </svg>

        {active && pos && (
          <div
            className={`${styles.popup} ${pinned ? styles.popupPinned : ""} ${pos.left > 55 ? styles.popupLeft : ""} ${pos.top > 50 ? styles.popupUp : ""}`}
            style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={() => activeKey && setHover(activeKey)}
            onMouseLeave={() => setHover(null)}
            role="dialog"
            aria-label={active.rallies.map((r) => r.city).join(", ")}
          >
            {pinned && (
              <button type="button" className={styles.popupClose} onClick={unpin} aria-label="Close">
                ×
              </button>
            )}
            {!photoMode && active.rallies.some((r) => r.regionLabel === "Bay Area") && active.rallies.length > 1 && (
              <p className={styles.popupHint}>Tap a city in the Bay Area box / 点击湾区城市</p>
            )}
            {photoMode &&
              citiesOf(active.rallies).map((city) => {
                const n = countOf(city);
                return (
                  <div key={city} className={styles.popupRally}>
                    <strong>{city}</strong>
                    {n > 0 ? (
                      <button type="button" className={styles.popupMore} onClick={() => onPickCity?.(city)}>
                        View {n} photo{n === 1 ? "" : "s"} / 查看照片 ↓
                      </button>
                    ) : (
                      <span className={styles.popupVenue}>No photos yet / 还没有照片</span>
                    )}
                  </div>
                );
              })}
            {!photoMode && active.rallies.map((r) => (
              <div key={r.slug} className={styles.popupRally}>
                {r.posters.length > 0 ? (
                  <div className={styles.popupPosters}>
                    {r.posters.slice(0, 3).map((url, i) => (
                      <button key={url} type="button" onClick={() => onOpenPoster?.(r.posters, i)} aria-label={`Open ${r.city} poster`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`${r.city} rally poster`} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className={styles.noPoster}>Poster coming soon / 海报即将发布</p>
                )}
                <strong>
                  {r.city}
                  {r.state ? `, ${r.state}` : ""}
                </strong>
                <span>{r.whenText}</span>
                {r.venue && <span className={styles.popupVenue}>{r.venue}</span>}
                {onSelectCity && (
                  <button type="button" className={styles.popupMore} onClick={() => onSelectCity(r.slug)}>
                    Details / 详情 ↓
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
