"use client";

import { useEffect, useState, type ReactNode } from "react";
import styles from "./NationalRally.module.css";

/** A card showing `header`, with a "Read more" button that opens `header` + `body` in a popup. */
export default function ReadMoreCard({ header, body, label }: { header: ReactNode; body: ReactNode; label: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <section className={styles.prSection}>
      <div className={styles.prCard}>
        {header}
        <button type="button" className={styles.btnPrimary} onClick={() => setOpen(true)}>
          Read more / 阅读全文
        </button>
      </div>
      {open && (
        <div className={styles.prOverlay} onClick={() => setOpen(false)}>
          <div
            className={styles.prDialog}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className={styles.prClose} onClick={() => setOpen(false)} aria-label="Close" autoFocus>
              ×
            </button>
            <div className={styles.prText}>
              {header}
              {body}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
