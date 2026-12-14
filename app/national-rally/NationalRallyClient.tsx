"use client";

import { useState } from "react";
import RallyMap, { type MapRally } from "./RallyMap";
import RallyDirectory from "./RallyDirectory";
import PosterLightbox from "./PosterLightbox";
import LetterPdf from "./LetterPdf";
import PressRelease from "./PressRelease";
import ProgramFlow from "./ProgramFlow";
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

/** https://youtu.be/jzQi09FICck, shown above the map. */
const VIDEO_ID = "jzQi09FICck";

export default function NationalRallyClient({ rallies }: { rallies: CardRally[] }) {
  const [lightbox, setLightbox] = useState<{ urls: string[]; index: number } | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);

  // Every rally goes to the map; one without coordinates is placed in its state.
  const mapRallies: MapRally[] = rallies.map((r) => ({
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
      <section className={styles.videoSection}>
        <div className={styles.video}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}`}
            title="National Jacky Liang Day video"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </section>
      <LetterPdf />
      <PressRelease />
      <ProgramFlow />
      <section className={styles.mapSection}>
        <h2 className={styles.sectionTitle}>
          <span>Rally map</span> 集会地图
        </h2>
        <p className={styles.sectionHint}>Move your mouse over the map to zoom in, then point at a city to see its poster. Click to keep it open. On a phone, tap a city. / 鼠标移到地图上可放大，点击城市查看海报</p>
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
