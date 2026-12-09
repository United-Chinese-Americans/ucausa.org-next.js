"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./HeroPopup.module.css";

type Props = {
  images: string[];
  onClose: () => void;
};

/**
 * Full-screen popup showing one image at a time. Images are fitted to the
 * screen width and scroll vertically when taller than the screen;
 * Left/Right buttons switch between them.
 */
export default function HeroPopup({ images, onClose }: Props) {
  const [current, setCurrent] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const count = images.length;

  const go = (delta: number) => setCurrent((c) => (c + delta + count) % count);

  // Start each image from the top.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
  }, [current]);

  // Lock page scroll and handle keyboard shortcuts while open.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") setCurrent((c) => (c - 1 + count) % count);
      else if (e.key === "ArrowRight") setCurrent((c) => (c + 1) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [count, onClose]);

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" onClick={onClose}>
      <div className={styles.frame} onClick={(e) => e.stopPropagation()}>
        <div className={styles.toolbar}>
          {count > 1 ? (
            <button type="button" className={styles.navBtn} onClick={() => go(-1)}>
              ‹ Left
            </button>
          ) : (
            <span />
          )}
          <span className={styles.counter}>
            {current + 1} / {count}
          </span>
          {count > 1 ? (
            <button type="button" className={styles.navBtn} onClick={() => go(1)}>
              Right ›
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div ref={scrollRef} className={styles.scroller}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={images[current]}
            src={images[current]}
            alt={`Poster ${current + 1} of ${count}`}
            className={styles.image}
          />
        </div>
      </div>
    </div>
  );
}
