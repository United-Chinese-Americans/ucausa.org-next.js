"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CardRally } from "./NationalRallyClient";
import { splitOnline } from "@/lib/rally/format";
import styles from "./NationalRally.module.css";

type Props = {
  rallies: CardRally[];
  highlight: string | null;
  onOpenPoster: (urls: string[], index: number) => void;
  /** Scrolls to a rally's card. */
  onSelectCity: (slug: string) => void;
};

/** Rows the rally table shows before it scrolls. */
const SCHEDULE_ROWS = 7;

export default function RallyDirectory({
  rallies,
  highlight,
  onOpenPoster,
  onSelectCity,
}: Props) {
  const [state, setState] = useState("");
  const scheduleRef = useRef<HTMLDivElement>(null);

  // The rally table shows 7 rows, then scrolls: cut it off where the 8th row starts.
  useEffect(() => {
    const box = scheduleRef.current;
    if (!box) return;
    const fit = () => {
      const eighth = box.querySelectorAll("tbody tr")[SCHEDULE_ROWS];
      box.style.maxHeight = eighth instanceof HTMLElement ? `${eighth.offsetTop + 1}px` : "";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [rallies]);
  const [search, setSearch] = useState("");

  const { online, inPerson } = useMemo(() => splitOnline(rallies), [rallies]);
  const states = useMemo(
    () => [...new Set(inPerson.map((r) => r.state).filter(Boolean))].sort(),
    [inPerson],
  );
  const shown = inPerson.filter((r) => {
    if (state && r.state !== state) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [r.city, r.state, r.regionLabel, r.venueName, r.venueAddress].some(
      (v) => v?.toLowerCase().includes(q),
    );
  });

  return (
    <>
      {online.length > 0 && (
        <section className={styles.directory} id="online">
          <h2 className={styles.sectionTitle}>
            <span>线上活动</span> Online
          </h2>
          <ul className={styles.cards}>
            {online.map((r) => (
              <RallyCard
                key={r.slug}
                r={r}
                highlight={highlight}
                onOpenPoster={onOpenPoster}
                featured
              />
            ))}
          </ul>
        </section>
      )}
      {inPerson.length > 0 && (
        <section className={styles.directory} id="schedule">
          <h2 className={styles.sectionTitle}>
            <span>集会一览</span> All rallies at a glance
          </h2>
          <p className={styles.sectionHint}>Click a row for the full details and poster. / 点击查看详情和海报</p>
          <div ref={scheduleRef} className={styles.scheduleScroll} tabIndex={0} aria-label="All rallies, scrollable">
            <table className={styles.schedule}>
              <thead>
                <tr>
                  <th scope="col">City / 城市</th>
                  <th scope="col">Date &amp; time / 时间</th>
                  <th scope="col">Venue / 地点</th>
                </tr>
              </thead>
              <tbody>
                {inPerson.map((r) => (
                  <tr key={r.slug} onClick={() => onSelectCity(r.slug)}>
                    <th scope="row">
                      <a
                        href={`#rally-${r.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelectCity(r.slug);
                        }}
                      >
                        {r.city}
                        {r.state ? `, ${r.state}` : ""}
                      </a>
                    </th>
                    <td>{r.whenText}</td>
                    <td title={r.venueName ?? r.venueAddress ?? undefined}>
                      {r.venueName ?? r.venueAddress ?? "Details coming soon / 详情即将公布"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section className={styles.directory} id="directory">
        <h2 className={styles.sectionTitle}>
          <span>集会和声援活动</span> Rallies &amp; vigils
        </h2>
        <div className={styles.filters}>
          <select
            value={state}
            onChange={(e) => setState(e.target.value)}
            aria-label="Filter by state"
          >
            <option value="">All states / 所有州</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search city / 搜索城市"
            aria-label="Search city"
          />
        </div>

        {shown.length === 0 && (
          <p className={styles.empty}>
            No rally listed there yet.{" "}
            <a href="#submit">Organizing one? Tell us.</a>
          </p>
        )}

        <ul className={styles.cards}>
          {shown.map((r) => (
            <RallyCard
              key={r.slug}
              r={r}
              highlight={highlight}
              onOpenPoster={onOpenPoster}
            />
          ))}
        </ul>
      </section>
    </>
  );
}

type CardProps = {
  r: CardRally;
  highlight: string | null;
  onOpenPoster: Props["onOpenPoster"];
  /** Big poster filling the right half (used for the online meeting). */
  featured?: boolean;
};

function RallyCard({ r, highlight, onOpenPoster, featured }: CardProps) {
  return (
    <li
      id={`rally-${r.slug}`}
      className={`${styles.card} ${featured ? styles.cardFeatured : ""} ${highlight === r.slug ? styles.cardHighlight : ""}`}
    >
      <div className={styles.dateTile} aria-hidden>
        <span>{r.date.month}</span>
        <strong>{r.date.day}</strong>
        <span>{r.date.weekday}</span>
      </div>
      <div className={styles.cardBody}>
        <p className={styles.cardPlace}>
          {r.state ? `${r.city}, ${r.state}` : r.city}
          {r.regionLabel ? ` · ${r.regionLabel}` : ""}
        </p>
        <h3>
          {r.venueName ?? "全美梁杰财纪念日集会 · National Jacky Liang Day"}
        </h3>
        <p className={styles.cardTime}>{r.whenText}</p>
        {r.venueAddress &&
          (r.mapsHref ? (
            <a
              href={r.mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.cardMap}
            >
              <span className="material-symbols-outlined" aria-hidden>
                location_on
              </span>
              {r.venueAddress}
            </a>
          ) : (
            <p>{r.venueAddress}</p>
          ))}
        {r.organizer && (
          <p className={styles.cardOrg}>发起 / Organizers: {r.organizer}</p>
        )}
        {r.contact && <p className={styles.cardOrg}>Contact: {r.contact}</p>}
        {r.rsvpUrl && (
          <a
            href={r.rsvpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.rsvp}
          >
            RSVP / 报名
          </a>
        )}
      </div>
      {r.posters.length > 0 && (
        <div className={styles.cardPosters}>
          {r.posters.map((url, i) => (
            <button
              key={url}
              type="button"
              onClick={() => onOpenPoster(r.posters, i)}
              aria-label={`Enlarge ${r.city} poster ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`${r.city} rally poster`} loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </li>
  );
}
