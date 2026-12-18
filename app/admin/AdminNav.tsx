"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "./Admin.module.css";

const LINKS = [
  { href: "/admin/photos", label: "Photos" },
  { href: "/admin/comments", label: "Comments" },
  { href: "/admin/rallies", label: "Rallies" },
  { href: "/admin/admins", label: "Admins" },
];

export default function AdminNav({
  email,
  pending,
  pendingComments,
}: {
  email: string;
  pending?: number;
  pendingComments?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin");
    router.refresh();
  }

  return (
    <nav className={styles.nav}>
      <div className={styles.navLinks}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={pathname === l.href ? styles.navActive : styles.navLink}>
            {l.label}
            {l.href === "/admin/photos" && pending ? <span className={styles.badge}>{pending}</span> : null}
            {l.href === "/admin/comments" && pendingComments ? <span className={styles.badge}>{pendingComments}</span> : null}
          </Link>
        ))}
      </div>
      <div className={styles.navUser}>
        <span>{email}</span>
        <button type="button" onClick={logout} className={styles.linkBtn}>
          Log out
        </button>
      </div>
    </nav>
  );
}
