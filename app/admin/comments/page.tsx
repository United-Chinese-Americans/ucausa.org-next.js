import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/rally/auth";
import { pendingCommentCount } from "@/lib/rally/comments";
import { pendingCount } from "@/lib/rally/photos";
import AdminNav from "../AdminNav";
import CommentModeration from "./CommentModeration";
import styles from "../Admin.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Comments · Admin | UCA", robots: { index: false } };

export default async function AdminCommentsPage() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin");
  const [pending, pendingComments] = await Promise.all([pendingCount(), pendingCommentCount()]);
  return (
    <div className={styles.page}>
      <AdminNav email={admin.email} pending={pending} pendingComments={pendingComments} />
      <CommentModeration />
    </div>
  );
}
