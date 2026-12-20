"use client";

import { useEffect } from "react";
import { posterDownloadHref } from "@/lib/rally/poster-download";
import styles from "./NationalRally.module.css";

type Props = {
  urls: string[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
};

export default function PosterLightbox({ urls, index, onIndex, onClose }: Props) {
  const count = urls.length;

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
    <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label="Poster" onClick={onClose}>
      <div className={styles.lbBar} onClick={(e) => e.stopPropagation()}>
        {count > 1 ? (
          <span>
            {index + 1} / {count}
          </span>
        ) : (
          <span />
        )}
        {/* A plain link to a same-origin attachment works in every browser, Safari and iOS included. */}
        <a className={styles.btnPrimary} href={posterDownloadHref(urls[index])} download>
          <span className="material-symbols-outlined" aria-hidden>download</span> Download / 下载海报
        </a>
        <button type="button" className={styles.lbClose} onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <div className={styles.lbScroll}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={urls[index]} alt="Rally poster" onClick={(e) => e.stopPropagation()} />
      </div>
      {count > 1 && (
        <>
          <button type="button" className={`${styles.lbNav} ${styles.lbPrev}`} onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + count) % count); }} aria-label="Previous poster">
            ‹
          </button>
          <button type="button" className={`${styles.lbNav} ${styles.lbNext}`} onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % count); }} aria-label="Next poster">
            ›
          </button>
        </>
      )}
    </div>
  );
}
