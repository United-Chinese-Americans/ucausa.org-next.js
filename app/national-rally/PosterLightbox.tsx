"use client";

import { useEffect, useState } from "react";
import styles from "./NationalRally.module.css";

type Props = {
  urls: string[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
};

/** Downloads a poster as a file; falls back to opening it when the browser blocks the fetch. */
async function download(url: string) {
  const name = decodeURIComponent(url.split("/").pop() ?? "poster.jpg");
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error();
    const blob = await res.blob();
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  } catch {
    window.open(url, "_blank", "noopener");
  }
}

export default function PosterLightbox({ urls, index, onIndex, onClose }: Props) {
  const count = urls.length;
  const [saving, setSaving] = useState(false);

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
        <button
          type="button"
          className={styles.btnPrimary}
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            await download(urls[index]);
            setSaving(false);
          }}
        >
          <span className="material-symbols-outlined" aria-hidden>download</span> Download / 下载海报
        </button>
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
