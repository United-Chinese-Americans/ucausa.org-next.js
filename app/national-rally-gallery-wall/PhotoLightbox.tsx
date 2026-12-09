"use client";

import { useEffect, useRef } from "react";
import type { PublicPhoto } from "@/lib/rally/photos";
import styles from "./Gallery.module.css";

type Props = {
  photos: PublicPhoto[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
};

export default function PhotoLightbox({ photos, index, onIndex, onClose }: Props) {
  const photo = photos[index];
  const count = photos.length;
  const touchX = useRef<number | null>(null);
  const go = (delta: number) => onIndex((index + delta + count) % count);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") onIndex((index - 1 + count) % count);
      else if (e.key === "ArrowRight") onIndex((index + 1) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [index, count, onIndex, onClose]);

  return (
    <div
      className={styles.lightbox}
      role="dialog"
      aria-modal="true"
      aria-label="Photo"
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <button type="button" className={styles.lbClose} onClick={onClose} aria-label="Close">
        ×
      </button>
      <figure className={styles.lbFigure} onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={photo.caption || `Rally photo from ${photo.city}`} />
        <figcaption>
          <strong>
            {photo.city}
            {photo.state ? `, ${photo.state}` : ""}
          </strong>
          <span> · {photo.name}</span>
          {photo.caption && <p>{photo.caption}</p>}
        </figcaption>
      </figure>
      {count > 1 && (
        <>
          <button type="button" className={`${styles.lbNav} ${styles.lbPrev}`} onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous">
            ‹
          </button>
          <button type="button" className={`${styles.lbNav} ${styles.lbNext}`} onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next">
            ›
          </button>
        </>
      )}
    </div>
  );
}
