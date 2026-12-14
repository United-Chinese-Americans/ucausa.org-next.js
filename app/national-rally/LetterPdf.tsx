"use client";

import { useSyncExternalStore } from "react";
import styles from "./NationalRally.module.css";

const PDF_URL =
  "https://storage.googleapis.com/objects.ucausa.org/program/Haipei%20President%20letter%20to%20Canada%20Community.pdf";

const noop = () => () => {};
/**
 * Whether the browser can show a PDF inside the page. Android Chrome can't
 * (`pdfViewerEnabled` is false there); it gets a button instead. Assumed yes before hydration.
 */
const canEmbedPdf = () => navigator.pdfViewerEnabled !== false;

/** UCA President's thank-you letter to the Canadian community, shown above the press release. */
export default function LetterPdf() {
  const embed = useSyncExternalStore(noop, canEmbedPdf, () => true);

  return (
    <section className={styles.letterSection}>
      <h2 className={styles.sectionTitle}>
        <span>致加拿大华人社区的感谢信</span> A Letter to Our Canadian Community
      </h2>
      <p className={styles.sectionHint}>From UCA President Haipei Shue · December 11, 2026 / UCA 会长薛海培</p>
      {embed ? (
        <iframe className={styles.letterFrame} src={`${PDF_URL}#view=FitH`} title="Letter from UCA President Haipei Shue to the Canadian community" />
      ) : (
        <a className={styles.btnPrimary} href={PDF_URL} target="_blank" rel="noopener noreferrer">
          Open the letter (PDF) / 打开信件
        </a>
      )}
      {embed && (
        <p className={styles.letterLink}>
          <a href={PDF_URL} target="_blank" rel="noopener noreferrer">
            Open in a new tab / 在新窗口打开 ↗
          </a>
        </p>
      )}
    </section>
  );
}
