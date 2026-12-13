"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { utcToLocal } from "@/lib/rally/format";
import type { RallyStatus, RallyWithPosters } from "@/lib/rally/types";
import styles from "../Admin.module.css";

const ZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu"];
const FILTERS: (RallyStatus | "all")[] = ["pending", "published", "hidden", "all"];

type Form = {
  id?: number;
  city: string; state: string; regionLabel: string; lat: string; lng: string; startsAtLocal: string;
  timezone: string; timeNote: string; venueName: string; venueAddress: string; organizer: string;
  contact: string; rsvpUrl: string; status: RallyStatus;
};

const EMPTY: Form = {
  city: "", state: "", regionLabel: "", lat: "", lng: "", startsAtLocal: "2026-12-12T13:00", timezone: "America/New_York",
  timeNote: "", venueName: "", venueAddress: "", organizer: "", contact: "", rsvpUrl: "", status: "published",
};

function toForm(r: RallyWithPosters): Form {
  return {
    id: r.id, city: r.city, state: r.state, regionLabel: r.regionLabel ?? "", lat: r.lat?.toString() ?? "",
    lng: r.lng?.toString() ?? "", startsAtLocal: utcToLocal(r.startsAt, r.timezone), timezone: r.timezone,
    timeNote: r.timeNote ?? "", venueName: r.venueName ?? "", venueAddress: r.venueAddress ?? "",
    organizer: r.organizer ?? "", contact: r.contact ?? "", rsvpUrl: r.rsvpUrl ?? "", status: r.status,
  };
}

export default function RallyManager() {
  const [rallies, setRallies] = useState<RallyWithPosters[]>([]);
  const [filter, setFilter] = useState<RallyStatus | "all">("all");
  const [form, setForm] = useState<Form | null>(null);
  const [posterUrl, setPosterUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();
  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/rallies", { cache: "no-store" }).then(async (res) => {
      if (res.status === 401) return router.replace("/admin");
      const data = await res.json();
      if (alive) setRallies(data.rallies);
    });
    return () => {
      alive = false;
    };
  }, [version, router]);

  async function post(body: Record<string, unknown>) {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/rallies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      return data;
    } finally {
      setBusy(false);
    }
  }

  async function run(fn: () => Promise<unknown>) {
    try {
      await fn();
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    await run(async () => {
      const { id } = await post({ action: "save", rally: form });
      setForm({ ...form, id });
    });
  }

  async function uploadPoster(file: File) {
    if (!form?.id) return;
    await run(async () => {
      const { posterId, url, headers } = await post({ action: "posterUpload", rallyId: form.id, contentType: file.type });
      const put = await fetch(url, { method: "PUT", headers, body: file });
      if (!put.ok) throw new Error("Poster upload failed");
      await post({ action: "posterConfirm", posterId });
    });
  }

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    form && setForm({ ...form, [k]: e.target.value });

  const shown = rallies.filter((r) => filter === "all" || r.status === filter);
  const editing = form?.id ? rallies.find((r) => r.id === form.id) : undefined;
  const pendingCount = rallies.filter((r) => r.status === "pending").length;

  return (
    <div className={styles.content}>
      {error && <p className={styles.error}>{error}</p>}

      {form && (
        <div className={styles.panel}>
          <h2>{form.id ? `Edit ${form.city}` : "New rally"}</h2>
          <form className={styles.formGrid} onSubmit={save}>
            <label>City *<input value={form.city} onChange={set("city")} required /></label>
            <label>State<input value={form.state} onChange={set("state")} placeholder="NY (blank for Online)" /></label>
            <label>Region group<input value={form.regionLabel} onChange={set("regionLabel")} placeholder="Bay Area" /></label>
            <label>Status
              <select value={form.status} onChange={set("status")}>
                <option value="published">Published</option>
                <option value="pending">Pending</option>
                <option value="hidden">Hidden</option>
              </select>
            </label>
            <label>Date &amp; time (local)<input type="datetime-local" value={form.startsAtLocal} onChange={set("startsAtLocal")} /></label>
            <label>Time zone
              <select value={form.timezone} onChange={set("timezone")}>
                {ZONES.map((z) => <option key={z}>{z}</option>)}
              </select>
            </label>
            <label className={styles.wide}>
              Time text (optional — shown instead of the time, e.g. &ldquo;Sat, Dec 12 · 2:00–4:00 PM EST&rdquo;)
              <input value={form.timeNote} onChange={set("timeNote")} />
            </label>
            <label>Venue name<input value={form.venueName} onChange={set("venueName")} /></label>
            <label>Venue address (Google Maps link)<input value={form.venueAddress} onChange={set("venueAddress")} /></label>
            <label className={styles.wide}>Organizers<textarea rows={2} value={form.organizer} onChange={set("organizer")} /></label>
            <label>Contact<input value={form.contact} onChange={set("contact")} /></label>
            <label>RSVP link<input value={form.rsvpUrl} onChange={set("rsvpUrl")} placeholder="https://" /></label>
            <label>Latitude (map dot)<input value={form.lat} onChange={set("lat")} placeholder="Blank: found from the address" /></label>
            <label>Longitude (map dot)<input value={form.lng} onChange={set("lng")} placeholder="Blank: found from the address" /></label>
            <div className={`${styles.actions} ${styles.wide}`}>
              <button type="submit" className={styles.primary} disabled={busy}>Save</button>
              <button type="button" className={styles.secondary} onClick={() => setForm(null)}>Close</button>
              {form.id && (
                <button
                  type="button"
                  className={styles.reject}
                  disabled={busy}
                  onClick={() => confirm(`Delete ${form.city} permanently?`) && run(async () => { await post({ action: "delete", id: form.id }); setForm(null); })}
                >
                  Delete
                </button>
              )}
            </div>
          </form>

          {editing && (
            <>
              <h2 style={{ marginTop: 20 }}>Posters</h2>
              <ul className={styles.posterList}>
                {editing.posters.map((p) => (
                  <li key={p.id}>
                    {p.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <a href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt="" /></a>
                    ) : p.previewUrl ? (
                      // Not public yet: shown through a short-lived private link.
                      <a href={p.previewUrl} target="_blank" rel="noreferrer" title="Goes public when the rally is published">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.previewUrl} alt="" style={{ outline: "3px dashed #f5a623" }} />
                      </a>
                    ) : (
                      <div className={styles.cardImgGone} style={{ height: 150 }}>Upload missing</div>
                    )}
                    <button type="button" className={styles.linkBtn} onClick={() => confirm("Remove this poster?") && run(() => post({ action: "posterRemove", posterId: p.id }))}>
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <div className={styles.filterRow}>
                <label className={styles.secondary} style={{ cursor: "pointer" }}>
                  Upload poster…
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => e.target.files?.[0] && uploadPoster(e.target.files[0])} />
                </label>
                <input value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} placeholder="…or paste a poster link (https://)" style={{ flex: 1, minWidth: 220, padding: 8 }} />
                <button
                  type="button"
                  className={styles.secondary}
                  disabled={!posterUrl || busy}
                  onClick={() => run(async () => { await post({ action: "posterUrl", rallyId: editing.id, url: posterUrl }); setPosterUrl(""); })}
                >
                  Add link
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div className={styles.filterRow}>
        {FILTERS.map((f) => (
          <button key={f} type="button" className={filter === f ? styles.tabActive : styles.tab} onClick={() => setFilter(f)}>
            {f[0].toUpperCase() + f.slice(1)}
            {f === "pending" && pendingCount > 0 && <span className={styles.badge}>{pendingCount}</span>}
          </button>
        ))}
        <button type="button" className={styles.primary} style={{ marginLeft: "auto" }} onClick={() => setForm({ ...EMPTY })}>
          + New rally
        </button>
      </div>

      <table className={styles.table}>
        <thead>
          <tr>
            <th>City</th>
            <th>When</th>
            <th>Posters</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id}>
              <td>
                <strong>{r.city}</strong>
                {r.state ? `, ${r.state}` : ""}
                {r.status === "pending" && r.submittedByContact && <div className={styles.muted} style={{ padding: 0, textAlign: "left" }}>From: {r.submittedByContact}</div>}
              </td>
              <td>{r.timeNote ?? (r.startsAt ? new Date(r.startsAt).toLocaleString("en-US", { timeZone: r.timezone, dateStyle: "medium", timeStyle: "short" }) : "—")}</td>
              <td>{r.posters.length}</td>
              <td><span className={`${styles.status} ${styles[`status_${r.status}`]}`}>{r.status}</span></td>
              <td style={{ whiteSpace: "nowrap" }}>
                <button type="button" className={styles.linkBtn} onClick={() => { setForm(toForm(r)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
                {r.status !== "published" && (
                  <button type="button" className={styles.linkBtn} disabled={busy} onClick={() => run(() => post({ action: "status", id: r.id, status: "published" }))}>Publish</button>
                )}
                {r.status === "published" && (
                  <button type="button" className={styles.linkBtn} disabled={busy} onClick={() => run(() => post({ action: "status", id: r.id, status: "hidden" }))}>Hide</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
