"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Admin } from "@/lib/rally/types";
import styles from "../Admin.module.css";

export default function AdminManager() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [me, setMe] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const router = useRouter();
  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/admins", { cache: "no-store" }).then(async (res) => {
      if (res.status === 401) return router.replace("/admin");
      const data = await res.json();
      if (!alive) return;
      setAdmins(data.admins);
      setMe(data.me);
    });
    return () => {
      alive = false;
    };
  }, [version, router]);

  async function call(method: string, url: string, body?: unknown) {
    setError("");
    setMsg("");
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Something went wrong");
    return data;
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      const data = await call("POST", "/api/admin/admins", { email, name });
      setCreated({ email: email.trim().toLowerCase(), password: data.tempPassword });
      setEmail("");
      setName("");
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove(a: Admin) {
    if (!confirm(`Remove ${a.email} as an admin?`)) return;
    try {
      await call("DELETE", `/api/admin/admins?id=${a.id}`);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    try {
      await call("PATCH", "/api/admin/admins", pw);
      setPw({ current: "", next: "" });
      setMsg("Password changed.");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className={styles.content}>
      {error && <p className={styles.error}>{error}</p>}
      {msg && <p className={styles.notice}>{msg}</p>}

      <div className={styles.panel}>
        <h2>Admins</h2>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Last login</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.id}>
                <td>{a.email}</td>
                <td>{a.name}</td>
                <td>{a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString() : "Never"}</td>
                <td>
                  {a.id !== me && (
                    <button type="button" className={styles.linkBtn} onClick={() => remove(a)}>
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.panel}>
        <h2>Add an admin</h2>
        <form className={styles.formGrid} onSubmit={add}>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Name (optional)
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className={styles.wide}>
            <button type="submit" className={styles.primary}>
              Add admin
            </button>
          </div>
        </form>
        {created && (
          <p className={styles.notice}>
            Added <strong>{created.email}</strong>. Temporary password (shown only once — send it to them privately):{" "}
            <code>{created.password}</code>
          </p>
        )}
      </div>

      <div className={styles.panel}>
        <h2>Change my password</h2>
        <form className={styles.formGrid} onSubmit={changePw}>
          <label>
            Current password
            <input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required />
          </label>
          <label>
            New password (10+ characters)
            <input type="password" autoComplete="new-password" minLength={10} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required />
          </label>
          <div className={styles.wide}>
            <button type="submit" className={styles.primary}>
              Change password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
