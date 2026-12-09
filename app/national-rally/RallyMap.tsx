"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { statePaths } from "@/lib/data/chapters";
import { project } from "@/lib/rally/projection";
import styles from "./RallyMap.module.css";

export type MapRally = {
  slug: string;
  city: string;
  state: string;
  regionLabel: string | null;
  lat: number;
  lng: number;
  posters: string[];
  whenText: string;
  venue: string | null;
};

type Props = {
  rallies: MapRally[];
  onOpenPoster: (urls: string[], index: number) => void;
  onSelectCity?: (slug: string) => void;
};

// Map frame: the statePaths coordinate space, widened for label columns like the poster.
const VB = { x: -70, y: -30, w: 1180, h: 660 };
const LEFT_X = -60;
const RIGHT_X = 1000;
const TOP_Y = -14;
const LABEL_GAP = 17;
const SKIP_STATES = new Set(["AK", "HI"]);

// Bay Area inset, drawn lower-left like the poster.
const INSET = { x: -60, y: 400, w: 210, h: 215 };
// Label offsets (in inset pixels) for Bay Area cities whose labels would collide.
const BAY_LABEL: Record<string, { dx: number; dy: number; anchor: "start" | "end" }> = {
  "san-francisco": { dx: 7, dy: -5, anchor: "start" },
  oakland: { dx: 7, dy: 11, anchor: "start" },
  cupertino: { dx: -7, dy: 3.5, anchor: "end" },
};
const BAY_DEFAULT = { dx: 7, dy: 3.5, anchor: "start" as const };

type Placed = {
  key: string;
  label: string;
  x: number;
  y: number;
  rallies: MapRally[];
  label_: { x: number; y: number; anchor: "start" | "end" | "middle"; leader: boolean };
};

/** Spreads sorted positions apart so labels don't overlap, staying within [min, max]. */
function spread(values: number[], gap: number, min: number, max: number): number[] {
  const out = [...values];
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + gap);
  const overflow = out[out.length - 1] - max;
  if (overflow > 0) for (let i = 0; i < out.length; i++) out[i] -= overflow;
  for (let i = out.length - 2; i >= 0; i--) out[i] = Math.min(out[i], out[i + 1] - gap);
  return out.map((v) => Math.max(v, min));
}

function layout(rallies: MapRally[]): Placed[] {
  // One marker per city on the main map; the Bay Area cities share one "Bay Area" marker.
  const groups = new Map<string, MapRally[]>();
  for (const r of rallies) {
    const key = r.regionLabel ?? r.slug;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const markers = [...groups.entries()].map(([key, rs]) => {
    const pts = rs.map((r) => project(r.lng, r.lat));
    const x = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return { key, label: rs.length > 1 ? key : rs[0].city, x, y, rallies: rs };
  });

  const left = markers.filter((m) => m.x < 200).sort((a, b) => a.y - b.y);
  const right = markers.filter((m) => m.x > 640).sort((a, b) => a.y - b.y);
  const top = markers.filter((m) => m.x >= 430 && m.x <= 640 && m.y < 300).sort((a, b) => a.x - b.x);
  const placed: Placed[] = [];

  spread(left.map((m) => m.y), LABEL_GAP, 10, 395).forEach((y, i) =>
    placed.push({ ...left[i], label_: { x: LEFT_X + 74, y, anchor: "end", leader: true } }),
  );
  spread(right.map((m) => m.y), LABEL_GAP, 10, 600).forEach((y, i) =>
    placed.push({ ...right[i], label_: { x: RIGHT_X, y, anchor: "start", leader: true } }),
  );
  // Top labels alternate between two rows so long names fit.
  spread(top.map((m) => m.x), 62, 380, 700).forEach((x, i) =>
    placed.push({ ...top[i], label_: { x, y: TOP_Y + (i % 2) * LABEL_GAP, anchor: "middle", leader: true } }),
  );
  for (const m of markers) {
    if (placed.some((p) => p.key === m.key)) continue;
    placed.push({ ...m, label_: { x: m.x + 9, y: m.y + 4, anchor: "start", leader: false } });
  }
  return placed;
}

export default function RallyMap({ rallies, onOpenPoster, onSelectCity }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const placed = useMemo(() => layout(rallies), [rallies]);
  const rallyStates = useMemo(() => new Set(rallies.map((r) => r.state)), [rallies]);
  const bay = useMemo(() => rallies.filter((r) => r.regionLabel === "Bay Area"), [rallies]);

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

  const activeKey = pinned ?? hover;
  const active = activeKey ? findTarget(activeKey) : null;

  function findTarget(key: string): { rallies: MapRally[]; x: number; y: number } | null {
    const bayRally = bay.find((r) => `bay:${r.slug}` === key);
    if (bayRally && bayBox) {
      const [px, py] = project(bayRally.lng, bayRally.lat);
      const s = INSET.w / bayBox.size;
      return { rallies: [bayRally], x: INSET.x + (px - bayBox.minX) * s, y: INSET.y + 22 + (py - bayBox.minY) * s };
    }
    const m = placed.find((p) => p.key === key);
    return m ? { rallies: m.rallies, x: m.x, y: m.y } : null;
  }

  useEffect(() => {
    if (!pinned) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPinned(null);
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setPinned(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [pinned]);

  const handlers = (key: string) => ({
    onMouseEnter: () => setHover(key),
    onMouseLeave: () => setHover((h) => (h === key ? null : h)),
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      setPinned((p) => (p === key ? null : key));
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setPinned((p) => (p === key ? null : key));
      }
    },
    tabIndex: 0,
    role: "button",
  });

  // Popup position as a percentage of the map frame.
  const pos = active
    ? { left: ((active.x - VB.x) / VB.w) * 100, top: ((active.y - VB.y) / VB.h) * 100 }
    : null;

  return (
    <div className={styles.wrap} ref={wrapRef} onClick={() => setPinned(null)}>
      <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className={styles.svg} role="img" aria-label="Map of rally cities">
        {Object.entries(statePaths).map(([code, d]) =>
          SKIP_STATES.has(code) ? null : (
            <path key={code} d={d} className={rallyStates.has(code) ? styles.stateOn : styles.stateOff} />
          ),
        )}

        {placed.map((m) =>
          m.label_.leader ? (
            <polyline
              key={`l-${m.key}`}
              className={styles.leader}
              points={
                m.label_.anchor === "middle"
                  ? `${m.x},${m.y} ${m.label_.x},${m.label_.y + 4}`
                  : `${m.x},${m.y} ${m.label_.anchor === "end" ? m.label_.x + 4 : m.label_.x - 4},${m.label_.y - 4}`
              }
            />
          ) : null,
        )}

        {placed.map((m) => (
          <g key={m.key} className={styles.marker} {...handlers(m.key)} aria-label={`${m.label}: show poster`}>
            <circle cx={m.x} cy={m.y} r={11} className={styles.hit} />
            <circle cx={m.x} cy={m.y} r={activeKey === m.key ? 6 : 4.5} className={styles.dot} />
            <text
              x={m.label_.x}
              y={m.label_.y}
              textAnchor={m.label_.anchor}
              className={`${styles.label} ${activeKey === m.key ? styles.labelActive : ""}`}
            >
              {m.label}
            </text>
          </g>
        ))}

        {bayBox && (
          <g>
            <rect x={INSET.x} y={INSET.y} width={INSET.w} height={INSET.h} rx={10} className={styles.inset} />
            <text x={INSET.x + 10} y={INSET.y + 16} className={styles.insetTitle}>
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
              <path d={statePaths.CA} className={styles.stateOn} style={{ strokeWidth: 0.08 }} />
              {bay.map((r) => {
                const [x, y] = project(r.lng, r.lat);
                const key = `bay:${r.slug}`;
                const unit = bayBox.size / INSET.w;
                return (
                  <g key={r.slug} className={styles.marker} {...handlers(key)} aria-label={`${r.city}: show poster`}>
                    <circle cx={x} cy={y} r={9 * unit} className={styles.hit} />
                    <circle
                      cx={x}
                      cy={y}
                      r={(activeKey === key ? 5 : 3.8) * unit}
                      className={styles.dot}
                      style={{ strokeWidth: 1.6 * unit }}
                    />
                    <text
                      x={x + (BAY_LABEL[r.slug] ?? BAY_DEFAULT).dx * unit}
                      y={y + (BAY_LABEL[r.slug] ?? BAY_DEFAULT).dy * unit}
                      textAnchor={(BAY_LABEL[r.slug] ?? BAY_DEFAULT).anchor}
                      className={`${styles.label} ${activeKey === key ? styles.labelActive : ""}`}
                      style={{ fontSize: 11 * unit, strokeWidth: 3 * unit }}
                    >
                      {r.city}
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
            <button type="button" className={styles.popupClose} onClick={() => setPinned(null)} aria-label="Close">
              ×
            </button>
          )}
          {active.rallies.length > 1 && <p className={styles.popupHint}>Tap a city in the Bay Area box / 点击湾区城市</p>}
          {active.rallies.map((r) => (
            <div key={r.slug} className={styles.popupRally}>
              {r.posters.length > 0 ? (
                <div className={styles.popupPosters}>
                  {r.posters.slice(0, 3).map((url, i) => (
                    <button key={url} type="button" onClick={() => onOpenPoster(r.posters, i)} aria-label={`Open ${r.city} poster`}>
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
  );
}
