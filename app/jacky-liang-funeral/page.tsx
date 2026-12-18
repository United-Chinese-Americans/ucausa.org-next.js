import type { Metadata } from "next";
import { listApprovedComments } from "@/lib/rally/comments";
import Comments from "./Comments";
import styles from "./Funeral.module.css";

export const dynamic = "force-dynamic";

const TITLE = "Jie Cai “Jacky” Liang Funeral";
const COVER = "https://storage.googleapis.com/objects.ucausa.org/program/Funeral_poster1.png";
const POSTER = "https://storage.googleapis.com/objects.ucausa.org/program/Jacky_Liang_Funeral.jpg";

export const metadata: Metadata = {
  title: `${TITLE} | UCA`,
  description:
    "In remembrance of Jie Cai “Jacky” Liang, United Chinese Americans (UCA) will use this profile image across its official accounts on Friday, December 18.",
};

export default async function FuneralPage() {
  const comments = await listApprovedComments("jacky-liang-funeral");

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <h1>{TITLE}</h1>
          <p className={styles.lead}>
            In remembrance of Jie Cai “Jacky” Liang, United Chinese Americans (UCA) will use the profile image below
            across its official accounts on Friday, December 18.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.heroPoster} src={COVER} alt={`${TITLE} cover poster`} />
      </section>

      <section className={styles.posterSection}>
        <a href={POSTER} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.poster} src={POSTER} alt={`${TITLE} poster`} loading="lazy" />
        </a>
      </section>

      <section className={styles.commentsSection} id="comments">
        <h2 className={styles.sectionTitle}>Messages of Remembrance</h2>
        <p className={styles.sectionHint}>
          This is an online memorial wall where those unable to attend can leave messages of remembrance.
        </p>
        <div className={styles.rules}>
          <h3>Review rules</h3>
          <ul>
            <li>
              Only messages of remembrance, messages of support for the family, and community watch-type messages will
              be posted.
            </li>
            <li>
              Messages containing political attacks, naming politicians, speculation about the case, or unverified
              information will not be posted.
            </li>
            <li>No fundraising links, QR codes, phone numbers, or email addresses will be posted.</li>
          </ul>
        </div>
        <Comments event="jacky-liang-funeral" initial={comments} />
      </section>
    </>
  );
}
