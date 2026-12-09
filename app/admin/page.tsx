import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/rally/auth";
import LoginForm from "./LoginForm";
import styles from "./Admin.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin login | UCA", robots: { index: false } };

export default async function AdminLoginPage() {
  if (await currentAdmin()) redirect("/admin/photos");
  return (
    <div className={styles.page}>
      <div className={styles.loginCard}>
        <h1>UCA Admin</h1>
        <p>National Jacky Liang Day photo wall &amp; rally directory</p>
        <LoginForm />
      </div>
    </div>
  );
}
