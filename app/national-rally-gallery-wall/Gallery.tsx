"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicPhoto } from "@/lib/rally/photos";
import PhotoLightbox from "./PhotoLightbox";
import styles from "./Gallery.module.css";

const PAGE = 30;
const REFRESH_MS = 60_000;

type PhotosResponse = { photos: PublicPhoto[]; cities: string[]; counts: Record<string, number> };

async function fetchPhotos(city: string, before?: number): Promise<PhotosResponse> {
  const params = new URLSearchParams({ limit: String(PAGE) });
  if (city) params.set("city", city);
  if (before) params.set("before", String(before));
  const res = await fetch(`/api/rally/photos?${params}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load photos");
  return res.json();
}

type Props = {
  initialPhotos: PublicPhoto[];
  /** The city shown, "" for all; the map above can change it too. */
  city: string;
  onCity: (city: string) => void;
  /** Approved photos per city; the city buttons follow it, most photos first. */
  counts: Record<string, number>;
  onCounts: (counts: Record<string, number>) => void;
};

export default function Gallery({ initialPhotos, city, onCity, counts, onCounts }: Props) {
  const [photos, setPhotos] = useState(initialPhotos);
  const cities = useMemo(
    () => Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b)),
    [counts],
  );
  const [hasMore, setHasMore] = useState(initialPhotos.length === PAGE);
  const [loading, setLoading] = useState(false);
  const [fresh, setFresh] = useState<PublicPhoto[]>([]);
  const [open, setOpen] = useState<number | null>(null);

  const load = useCallback(async (nextCity: string) => {
    setLoading(true);
    try {
      const data = await fetchPhotos(nextCity);
      setPhotos(data.photos);
      onCounts(data.counts);
      setHasMore(data.photos.length === PAGE);
      setFresh([]);
    } finally {
      setLoading(false);
    }
  }, [onCounts]);

  // Load the wall again whenever the city changes, here or on the map.
  const shownCity = useRef(city);
  useEffect(() => {
    if (shownCity.current === city) return;
    shownCity.current = city;
    load(city);
  }, [city, load]);

  // Check for newly approved photos every minute without moving what people are looking at.
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const data = await fetchPhotos(city);
        const newestShown = photos[0]?.id ?? 0;
        setFresh(data.photos.filter((p) => p.id > newestShown));
        onCounts(data.counts);
      } catch {
        /* try again next time */
      }
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [city, photos, onCounts]);

  async function loadMore() {
    const last = photos[photos.length - 1];
    if (!last) return;
    setLoading(true);
    try {
      const data = await fetchPhotos(city, last.id);
      setPhotos((list) => [...list, ...data.photos]);
      setHasMore(data.photos.length === PAGE);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={styles.gallerySection} id="photos">
      {cities.length > 0 && (
        <div className={styles.filters} role="group" aria-label="Filter by city">
          <button type="button" className={city === "" ? styles.chipActive : styles.chip} onClick={() => onCity("")}>
            All / 全部
          </button>
          {cities.map((c) => (
            <button key={c} type="button" className={city === c ? styles.chipActive : styles.chip} onClick={() => onCity(c)}>
              {c}
            </button>
          ))}
        </div>
      )}

      {fresh.length > 0 && (
        <button type="button" className={styles.freshBtn} onClick={() => load(city)}>
          {fresh.length >= PAGE ? `${PAGE}+` : fresh.length} new photo{fresh.length === 1 ? "" : "s"} / 新照片 — show
        </button>
      )}

      {photos.length === 0 ? (
        <p className={styles.empty}>
          No photos yet — be the first to share one! / 还没有照片，快来分享第一张吧！
        </p>
      ) : (
        <div className={styles.masonry}>
          {photos.map((p, i) => (
            <button key={p.id} type="button" className={styles.tile} onClick={() => setOpen(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.url}
                alt={p.caption || `Rally photo from ${p.city}`}
                loading="lazy"
                width={p.width ?? undefined}
                height={p.height ?? undefined}
              />
              <span className={styles.tileCity}>{p.city}</span>
            </button>
          ))}
        </div>
      )}

      {hasMore && (
        <button type="button" className={styles.secondaryBtn} onClick={loadMore} disabled={loading}>
          {loading ? "Loading…" : "Load more / 加载更多"}
        </button>
      )}

      {open !== null && photos[open] && (
        <PhotoLightbox photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </section>
  );
}
