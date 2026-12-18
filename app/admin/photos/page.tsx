import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/rally/auth";
import { pendingCount } from "@/lib/rally/photos";
import { pendingCommentCount } from "@/lib/rally/comments";
import AdminNav from "../AdminNav";
import PhotoModeration from "./PhotoModeration";
import styles from "../Admin.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Photos · Admin | UCA", robots: { index: false } };

export default async function AdminPhotosPage() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin");
  return (
    <div className={styles.page}>
      <AdminNav email={admin.email} pending={await pendingCount()} pendingComments={await pendingCommentCount()} />
      <PhotoModeration />
    </div>
  );
}
