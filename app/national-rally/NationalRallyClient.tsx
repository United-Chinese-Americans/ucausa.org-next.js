"use client";

import { useState } from "react";
import RallyMap, { type MapRally } from "./RallyMap";
import RallyDirectory from "./RallyDirectory";
import PosterLightbox from "./PosterLightbox";
import styles from "./NationalRally.module.css";

export type CardRally = {
  slug: string;
  city: string;
  state: string;
  regionLabel: string | null;
  lat: number | null;
  lng: number | null;
  whenText: string;
  date: { month: string; day: string; weekday: string };
  venueName: string | null;
  venueAddress: string | null;
  mapsHref: string | null;
  organizer: string | null;
  contact: string | null;
  rsvpUrl: string | null;
  posters: string[];
};

export default function NationalRallyClient({ rallies }: { rallies: CardRally[] }) {
  const [lightbox, setLightbox] = useState<{ urls: string[]; index: number } | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);

  const mapRallies: MapRally[] = rallies
    .filter((r): r is CardRally & { lat: number; lng: number } => r.lat !== null && r.lng !== null)
    .map((r) => ({
      slug: r.slug, city: r.city, state: r.state, regionLabel: r.regionLabel, lat: r.lat, lng: r.lng,
      posters: r.posters, whenText: r.whenText, venue: r.venueName ?? r.venueAddress,
    }));

  const openPoster = (urls: string[], index: number) => setLightbox({ urls, index });

  function selectCity(slug: string) {
    setHighlight(slug);
    document.getElementById(`rally-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <>
      <section className={styles.mapSection}>
        <h2 className={styles.sectionTitle}>
          <span>Rally map</span> 集会地图
        </h2>
        <p className={styles.sectionHint}>Hover or tap a city to see its poster. Tap again to close. / 点击城市查看海报</p>
        <RallyMap rallies={mapRallies} onOpenPoster={openPoster} onSelectCity={selectCity} />
      </section>
      <RallyDirectory rallies={rallies} highlight={highlight} onOpenPoster={openPoster} />
      {lightbox && (
        <PosterLightbox
          urls={lightbox.urls}
          index={lightbox.index}
          onIndex={(index) => setLightbox({ ...lightbox, index })}
          onClose={() => setLightbox(null)}
        />
      )}
    </>
  );
}
