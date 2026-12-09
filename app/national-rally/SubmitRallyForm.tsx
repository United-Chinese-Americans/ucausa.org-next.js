"use client";

import { useState } from "react";
import styles from "./NationalRally.module.css";

const ZONES = [
  { value: "America/New_York", label: "Eastern (ET)" },
  { value: "America/Chicago", label: "Central (CT)" },
  { value: "America/Denver", label: "Mountain (MT)" },
  { value: "America/Phoenix", label: "Arizona (MST)" },
  { value: "America/Los_Angeles", label: "Pacific (PT)" },
  { value: "America/Anchorage", label: "Alaska (AKT)" },
  { value: "Pacific/Honolulu", label: "Hawaii (HT)" },
];
const POSTER_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_POSTER = 10 * 1024 * 1024;

export default function SubmitRallyForm() {
  const [form, setForm] = useState({
    city: "", state: "", startsAtLocal: "2026-12-12T13:00", timezone: "America/New_York",
    venueAddress: "", organizerContact: "", rsvpUrl: "", honeypot: "",
  });
  const [poster, setPoster] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (poster && !POSTER_TYPES.includes(poster.type)) return setError("Poster must be a JPG, PNG or WEBP image.");
    if (poster && poster.size > MAX_POSTER) return setError("Poster must be under 10 MB.");
    setBusy(true);
    try {
      const res = await fetch("/api/rally/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, hasPoster: !!poster, posterType: poster?.type }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Submission failed");
      if (poster && data.posterUploadUrl) {
        const put = await fetch(data.posterUploadUrl, { method: "PUT", headers: { "Content-Type": poster.type }, body: poster });
        if (!put.ok) throw new Error("Your details were saved, but the poster didn't upload. Please email it to info@ucausa.org.");
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p className={styles.formDone} role="status">
        Thanks — we&rsquo;ll review and publish it soon. / 感谢提交，审核后发布。
      </p>
    );
  }

  return (
    <form className={styles.submitForm} onSubmit={submit}>
      <label>
        City / 城市 *
        <input value={form.city} onChange={set("city")} required maxLength={80} />
      </label>
      <label>
        State / 州 *
        <input value={form.state} onChange={set("state")} required maxLength={40} placeholder="NY" />
      </label>
      <label>
        Date &amp; time / 日期时间 *
        <input type="datetime-local" value={form.startsAtLocal} onChange={set("startsAtLocal")} required />
      </label>
      <label>
        Time zone / 时区 *
        <select value={form.timezone} onChange={set("timezone")}>
          {ZONES.map((z) => (
            <option key={z.value} value={z.value}>
              {z.label}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.wide}>
        Venue address / 地点 *
        <input value={form.venueAddress} onChange={set("venueAddress")} required maxLength={300} />
      </label>
      <label className={styles.wide}>
        Organizer &amp; contact (name, phone or email) / 组织者联系方式 *
        <input value={form.organizerContact} onChange={set("organizerContact")} required maxLength={300} />
      </label>
      <label>
        RSVP link / 报名链接
        <input type="url" value={form.rsvpUrl} onChange={set("rsvpUrl")} placeholder="https://" maxLength={500} />
      </label>
      <label>
        Poster / 海报 (JPG, PNG, WEBP)
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPoster(e.target.files?.[0] ?? null)} />
      </label>
      <input
        className={styles.honeypot}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        name="website"
        value={form.honeypot}
        onChange={set("honeypot")}
      />
      {error && <p className={`${styles.formError} ${styles.wide}`}>{error}</p>}
      <div className={styles.wide}>
        <button type="submit" className={styles.btnPrimary} disabled={busy}>
          {busy ? "Sending…" : "Submit rally / 提交"}
        </button>
      </div>
    </form>
  );
}
