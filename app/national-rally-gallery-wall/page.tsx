import type { Metadata } from "next";
import Link from "next/link";
import { SIGN_UP_LABEL, SIGN_UP_URL } from "@/lib/rally/links";
import { approvedCountsByCity, listApproved } from "@/lib/rally/photos";
import { listPublishedRallies } from "@/lib/rally/rallies";
import UploadPanel from "./UploadPanel";
import PhotoWall from "./PhotoWall";
import type { MapRally } from "../national-rally/RallyMap";
import styles from "./Gallery.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Photo Wall · National Jacky Liang Day | UCA",
  description: "Photos from National Jacky Liang Day rallies across the country. Share yours from your phone.",
};

export default async function GalleryWallPage() {
  const [rallies, photos, counts] = await Promise.all([
    listPublishedRallies(),
    listApproved({ limit: 30 }),
    approvedCountsByCity(),
  ]);
  const rallyOptions = rallies
    .filter((r) => r.state)
    .map((r) => ({ id: r.id, city: r.city, state: r.state }));
  // The same cities as the rally map; photo mode needs no posters or times.
  const mapRallies: MapRally[] = rallies.map((r) => ({
    slug: r.slug,
    city: r.city,
    state: r.state,
    regionLabel: r.regionLabel,
    lat: r.lat,
    lng: r.lng,
    posters: [],
    whenText: "",
    venue: null,
  }));

  return (
    <PhotoWall rallies={mapRallies} initialPhotos={photos} initialCounts={counts}>
      <p className={styles.kicker}>12/12 · 全美梁杰财纪念日</p>
      <h1>Rally Photo Wall</h1>
      <p className={styles.sub}>
        照片墙 · Share your photos from National Jacky Liang Day. Photos appear here after a
        coordinator approves them.
      </p>
      <UploadPanel rallies={rallyOptions} />
      <div className={styles.heroLinks}>
        <Link href="/national-rally" className={styles.heroLink}>
          Find a rally near you / 查找附近集会 →
        </Link>
        <a href={SIGN_UP_URL} target="_blank" rel="noopener noreferrer" className={styles.heroLink}>
          {SIGN_UP_LABEL} →
        </a>
      </div>
    </PhotoWall>
  );
}
