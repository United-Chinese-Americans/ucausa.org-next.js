"use client";

import { useMemo, useState } from "react";
import type { CardRally } from "./NationalRallyClient";
import styles from "./NationalRally.module.css";

type Props = {
  rallies: CardRally[];
  highlight: string | null;
  onOpenPoster: (urls: string[], index: number) => void;
};

export default function RallyDirectory({ rallies, highlight, onOpenPoster }: Props) {
  const [state, setState] = useState("");
  const [search, setSearch] = useState("");

  const states = useMemo(() => [...new Set(rallies.map((r) => r.state).filter(Boolean))].sort(), [rallies]);
  const shown = rallies.filter((r) => {
    if (state && r.state !== state) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [r.city, r.state, r.regionLabel, r.venueName, r.venueAddress].some((v) => v?.toLowerCase().includes(q));
  });

  return (
    <section className={styles.directory} id="directory">
      <h2 className={styles.sectionTitle}>
        <span>集会和声援活动</span> Rallies &amp; vigils
      </h2>
      <div className={styles.filters}>
        <select value={state} onChange={(e) => setState(e.target.value)} aria-label="Filter by state">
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
          No rally listed there yet. <a href="#submit">Organizing one? Tell us.</a>
        </p>
      )}

      <ul className={styles.cards}>
        {shown.map((r) => (
          <li key={r.slug} id={`rally-${r.slug}`} className={`${styles.card} ${highlight === r.slug ? styles.cardHighlight : ""}`}>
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
              <h3>{r.venueName ?? "全美梁杰财纪念日集会 · National Jacky Liang Day"}</h3>
              <p className={styles.cardTime}>{r.whenText}</p>
              {r.venueAddress &&
                (r.mapsHref ? (
                  <a href={r.mapsHref} target="_blank" rel="noopener noreferrer" className={styles.cardMap}>
                    <span className="material-symbols-outlined" aria-hidden>location_on</span>
                    {r.venueAddress}
                  </a>
                ) : (
                  <p>{r.venueAddress}</p>
                ))}
              {r.organizer && <p className={styles.cardOrg}>发起 / Organizers: {r.organizer}</p>}
              {r.contact && <p className={styles.cardOrg}>Contact: {r.contact}</p>}
              {r.rsvpUrl && (
                <a href={r.rsvpUrl} target="_blank" rel="noopener noreferrer" className={styles.rsvp}>
                  RSVP / 报名
                </a>
              )}
              {!r.contact && (
                <p className={styles.cardOrg}>
                  Questions: <a href="mailto:info@ucausa.org">info@ucausa.org</a> · 304-362-9935
                </p>
              )}
            </div>
            {r.posters.length > 0 && (
              <div className={styles.cardPosters}>
                {r.posters.map((url, i) => (
                  <button key={url} type="button" onClick={() => onOpenPoster(r.posters, i)} aria-label={`Enlarge ${r.city} poster ${i + 1}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`${r.city} rally poster`} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
