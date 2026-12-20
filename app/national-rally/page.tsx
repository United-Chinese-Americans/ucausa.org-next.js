import type { Metadata } from "next";
import Link from "next/link";
import { dateBlock, formatRallyTime, mapsUrl } from "@/lib/rally/format";
import { NATIONAL_COVER_URL, SIGN_UP_LABEL, SIGN_UP_URL } from "@/lib/rally/links";
import { posterDownloadHref } from "@/lib/rally/poster-download";
import { listPublishedRallies } from "@/lib/rally/rallies";
import NationalRallyClient, { type CardRally } from "./NationalRallyClient";
import SubmitRallyForm from "./SubmitRallyForm";
import styles from "./NationalRally.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "12/12 National Jacky Liang Day · 全美梁杰财纪念日 | UCA",
  description:
    "Find a National Jacky Liang Day rally near you: cities, times, venues and official posters for the 12/12 nationwide commemoration.",
};

export default async function NationalRallyPage() {
  const rallies = await listPublishedRallies();
  const cards: CardRally[] = rallies.map((r) => ({
    slug: r.slug,
    city: r.city,
    state: r.state,
    regionLabel: r.regionLabel,
    lat: r.lat,
    lng: r.lng,
    whenText: formatRallyTime(r.startsAt, r.timezone, r.timeNote),
    date: dateBlock(r.startsAt, r.timezone),
    venueName: r.venueName,
    venueAddress: r.venueAddress,
    mapsHref: r.mapsUrl ?? (r.venueAddress ? mapsUrl(r.venueAddress) : null),
    organizer: r.organizer,
    contact: r.contact,
    rsvpUrl: r.rsvpUrl,
    posters: r.posters.map((p) => p.url!).filter(Boolean),
  }));

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className={styles.kicker}>Saturday 12/12 · 12 月 12 日 周六</p>
          <h1>
            全美梁杰财纪念日
            <span>National Jacky Liang Day</span>
          </h1>
          <p className={styles.lead}>
            In loving memory of Jacky Jie Cai Liang — a nationwide commemoration in {cards.filter((c) => c.state).length}+
            cities. Find the rally nearest you, download the local poster, and bring your friends.
          </p>
          <a href={SIGN_UP_URL} target="_blank" rel="noopener noreferrer" className={styles.btnSignUp}>
            <span className="material-symbols-outlined" aria-hidden>how_to_reg</span>
            {SIGN_UP_LABEL}
          </a>
          <div className={styles.heroButtons}>
            <a href="#directory" className={styles.btnPrimary}>
              Find your city / 查找城市
            </a>
            <Link href="/national-rally-gallery-wall" className={styles.btnGhost}>
              Upload rally photos / 上传照片
            </Link>
            <a href={posterDownloadHref(NATIONAL_COVER_URL)} download className={styles.btnGhost}>
              Download poster / 下载海报
            </a>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.heroPoster} src={NATIONAL_COVER_URL} alt="12/12 National Jacky Liang Day poster" />
      </section>

      <NationalRallyClient rallies={cards} />

      <section className={styles.submitSection} id="submit">
        <h2>Submit a New City Rally / 提交新的城市集会</h2>
        <p>
          Organizing a rally that isn&rsquo;t listed? Send us the details and we&rsquo;ll publish it after review. You can
          also email <a href="mailto:info@ucausa.org">info@ucausa.org</a> or call 304-362-9935. Want to join as an
          individual?{" "}
          <a href={SIGN_UP_URL} target="_blank" rel="noopener noreferrer">
            {SIGN_UP_LABEL}
          </a>
          .
        </p>
        <SubmitRallyForm />
      </section>
    </>
  );
}
