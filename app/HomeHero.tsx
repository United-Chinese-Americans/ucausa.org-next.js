"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./Home.module.css";
import HeroPopup from "./HeroPopup";
import { NATIONAL_COVER_URL } from "@/lib/rally/links";

type Slide = {
  src: string;
  /** "cover" fills the hero; "contain" shows the whole image over a blurred copy of itself. */
  fit: "cover" | "contain";
  /** Whether to show the centered "United Chinese Americans" title over this slide. */
  showTitle: boolean;
  /** Images to show in a popup when this slide is clicked. */
  popup?: string[];
  /** Page to open when this slide is clicked. */
  href?: string;
};

const SLIDES: Slide[] = [
  {
    src: NATIONAL_COVER_URL,
    fit: "contain",
    showTitle: false,
    href: "/national-rally",
  },
];

const INTERVAL_MS = 5000;
const TRANSITION_MS = 800;

export default function HomeHero() {
  // The track holds every slide plus a copy of the first one at the end.
  // Sliding onto that copy and then snapping back to 0 (without animation)
  // makes the loop always move in the same direction.
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [popup, setPopup] = useState<string[] | null>(null);

  // Pause the carousel while a popup is open.
  useEffect(() => {
    // Nothing to rotate with a single slide.
    if (popup || SLIDES.length < 2) return;
    const id = setInterval(() => setIndex((i) => i + 1), INTERVAL_MS);
    return () => clearInterval(id);
  }, [popup]);

  useEffect(() => {
    if (index < SLIDES.length) return;
    const id = setTimeout(() => {
      setAnimate(false);
      setIndex(0);
    }, TRANSITION_MS);
    return () => clearTimeout(id);
  }, [index]);

  useEffect(() => {
    if (animate) return;
    // Wait for the snap to paint before turning the transition back on.
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setAnimate(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [animate]);

  const active = SLIDES[index % SLIDES.length];
  const trackSlides = [...SLIDES, SLIDES[0]];

  return (
    <section className={styles.heroSection}>
      <div
        className={styles.heroTrack}
        style={{
          transform: `translateX(-${index * 100}%)`,
          transition: animate ? `transform ${TRANSITION_MS}ms ease-in-out` : "none",
        }}
        aria-hidden="true"
      >
        {trackSlides.map((slide, i) => (
          <div key={i} className={styles.heroSlide}>
            {slide.fit === "contain" && (
              <div
                className={styles.heroSlideBackdrop}
                style={{ backgroundImage: `url('${slide.src}')` }}
              />
            )}
            <div
              className={
                slide.fit === "contain" ? styles.heroSlideContain : styles.heroSlideCover
              }
              style={{ backgroundImage: `url('${slide.src}')` }}
            />
          </div>
        ))}
      </div>
      <div
        className={`${styles.heroOverlay} ${active.showTitle ? "" : styles.heroOverlayLight}`}
      />
      {active.href && (
        <Link href={active.href} className={styles.heroSlideButton} aria-label="National Jacky Liang Day rallies" />
      )}
      {active.popup && (
        <button
          type="button"
          className={styles.heroSlideButton}
          onClick={() => setPopup(active.popup!)}
          aria-label="Open poster"
        />
      )}
      <div
        className={`${styles.heroCenterTitle} ${active.showTitle ? "" : styles.heroCenterTitleHidden}`}
      >
        <h1>United Chinese Americans</h1>
      </div>
      <div className={styles.heroBottomContent}>
        <p>UCA is a 501 C3 nonprofit organization. EIN 82-1111498</p>
        <div className={styles.heroBtnGroup}>
          <Link href="/about" className={styles.heroBtn}>
            Learn more
          </Link>
          <Link href="/join" className={`${styles.heroBtn} ${styles.heroBtnSecondary}`}>
            Join us
          </Link>
          <Link href="/donate" className={`${styles.heroBtn} ${styles.heroBtnDonate}`}>
            Donate
          </Link>
        </div>
      </div>
      {popup && <HeroPopup images={popup} onClose={() => setPopup(null)} />}
    </section>
  );
}
