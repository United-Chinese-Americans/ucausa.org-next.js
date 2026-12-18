import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/rally/auth";
import { pendingCount } from "@/lib/rally/photos";
import { pendingCommentCount } from "@/lib/rally/comments";
import AdminNav from "../AdminNav";
import AdminManager from "./AdminManager";
import styles from "../Admin.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admins · Admin | UCA", robots: { index: false } };

export default async function AdminAdminsPage() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin");
  return (
    <div className={styles.page}>
      <AdminNav email={admin.email} pending={await pendingCount()} pendingComments={await pendingCommentCount()} />
      <AdminManager />
    </div>
  );
}
