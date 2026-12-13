"use client";

import { useState } from "react";
import type { PublicPhoto } from "@/lib/rally/photos";
import RallyMap, { type MapRally } from "../national-rally/RallyMap";
import Gallery from "./Gallery";
import styles from "./Gallery.module.css";

type Props = {
  /** The hero's text, upload button and links; the map goes under them. */
  children: React.ReactNode;
  rallies: MapRally[];
  initialPhotos: PublicPhoto[];
  initialCounts: Record<string, number>;
};

/** The hero with the photo map, and the wall below it: both pick the same city. */
export default function PhotoWall({ children, rallies, initialPhotos, initialCounts }: Props) {
  const [city, setCity] = useState("");
  const [counts, setCounts] = useState(initialCounts);

  function pickCity(next: string) {
    setCity(next);
    document.getElementById("photos")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <section className={styles.hero}>
        {children}
        {rallies.length > 0 && (
          <div className={styles.mapBlock}>
            <p className={styles.mapHint}>
              Click a city to see its photos. The number is how many photos it has. / 点击城市查看照片，数字为照片数量
            </p>
            <RallyMap rallies={rallies} photoCounts={counts} onPickCity={pickCity} />
          </div>
        )}
      </section>
      <Gallery initialPhotos={initialPhotos} city={city} onCity={setCity} counts={counts} onCounts={setCounts} />
    </>
  );
}
