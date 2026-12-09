"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminPhoto } from "@/lib/rally/photos";
import type { PhotoStatus } from "@/lib/rally/types";
import styles from "../Admin.module.css";

const TABS: { status: PhotoStatus; label: string }[] = [
  { status: "pending", label: "Pending" },
  { status: "approved", label: "Approved" },
  { status: "rejected", label: "Rejected" },
];

type Action = "approve" | "reject" | "unapprove";

export default function PhotoModeration() {
  const [status, setStatus] = useState<PhotoStatus>("pending");
  const [page, setPage] = useState(0);
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [pageSize, setPageSize] = useState(60);
  const [pending, setPending] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState<AdminPhoto | null>(null);

  const router = useRouter();
  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    fetch(`/api/admin/photos?status=${status}&page=${page}`, { cache: "no-store" }).then(async (res) => {
      if (res.status === 401) return router.replace("/admin");
      const data = await res.json();
      if (!alive) return;
      setPhotos(data.photos);
      setPending(data.pendingCount);
      setPageSize(data.pageSize);
      setSelected((sel) => new Set([...sel].filter((id) => data.photos.some((p: AdminPhoto) => p.id === id))));
    });
    return () => {
      alive = false;
    };
  }, [status, page, version, router]);

  // New uploads keep arriving on rally day: refresh the pending queue every 30 seconds.
  useEffect(() => {
    if (status !== "pending") return;
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, [load, status]);

  async function act(action: Action, ids: number[]) {
    if (ids.length === 0) return;
    if (action === "unapprove" && !confirm(`Take ${ids.length} photo(s) off the public wall?`)) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids }),
      });
      if (!res.ok) setError((await res.json().catch(() => null))?.error ?? "Something went wrong");
      setSelected(new Set());
      setZoom(null);
      load();
    } finally {
      setBusy(false);
    }
  }

  const toggle = (id: number) =>
    setSelected((sel) => {
      const next = new Set(sel);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allSelected = photos.length > 0 && selected.size === photos.length;
  const ids = [...selected];

  return (
    <div className={styles.content}>
      <div className={styles.tabs}>
        {TABS.map((t) => (
          <button
            key={t.status}
            type="button"
            className={status === t.status ? styles.tabActive : styles.tab}
            onClick={() => {
              setStatus(t.status);
              setPage(0);
              setSelected(new Set());
            }}
          >
            {t.label}
            {t.status === "pending" && pending > 0 && <span className={styles.badge}>{pending}</span>}
          </button>
        ))}
      </div>

      {photos.length > 0 && (
        <div className={styles.toolbar}>
          <label className={styles.selectAll}>
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => setSelected(allSelected ? new Set() : new Set(photos.map((p) => p.id)))}
            />
            Select all ({photos.length})
          </label>
          {status === "pending" && (
            <>
              <button type="button" className={styles.approve} disabled={busy || !ids.length} onClick={() => act("approve", ids)}>
                Approve {ids.length || ""}
              </button>
              <button type="button" className={styles.reject} disabled={busy || !ids.length} onClick={() => act("reject", ids)}>
                Reject {ids.length || ""}
              </button>
            </>
          )}
          {status === "approved" && (
            <button type="button" className={styles.reject} disabled={busy || !ids.length} onClick={() => act("unapprove", ids)}>
              Take down {ids.length || ""}
            </button>
          )}
        </div>
      )}
      {error && <p className={styles.error}>{error}</p>}

      {photos.length === 0 ? (
        <p className={styles.muted}>{status === "pending" ? "Nothing waiting for review. 🎉" : "No photos here."}</p>
      ) : (
        <ul className={styles.grid}>
          {photos.map((p) => (
            <li key={p.id} className={`${styles.card} ${selected.has(p.id) ? styles.cardSelected : ""}`}>
              <label className={styles.cardCheck}>
                <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} aria-label="Select photo" />
              </label>
              {p.previewUrl ? (
                <button type="button" className={styles.cardImg} onClick={() => setZoom(p)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.previewUrl} alt="" loading="lazy" />
                </button>
              ) : (
                <div className={styles.cardImgGone}>File deleted</div>
              )}
              <div className={styles.cardBody}>
                <strong>
                  {p.city}
                  {p.state ? `, ${p.state}` : ""}
                </strong>
                <span>{p.name}</span>
                {p.caption && <p>{p.caption}</p>}
                <time>{new Date(p.createdAt).toLocaleString()}</time>
              </div>
              <div className={styles.cardActions}>
                {status === "pending" && (
                  <>
                    <button type="button" className={styles.approve} disabled={busy} onClick={() => act("approve", [p.id])}>
                      Approve
                    </button>
                    <button type="button" className={styles.reject} disabled={busy} onClick={() => act("reject", [p.id])}>
                      Reject
                    </button>
                  </>
                )}
                {status === "approved" && (
                  <button type="button" className={styles.reject} disabled={busy} onClick={() => act("unapprove", [p.id])}>
                    Take down
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className={styles.pager}>
        {page > 0 && (
          <button type="button" className={styles.linkBtn} onClick={() => setPage(page - 1)}>
            ← Previous
          </button>
        )}
        {photos.length === pageSize && (
          <button type="button" className={styles.linkBtn} onClick={() => setPage(page + 1)}>
            Next →
          </button>
        )}
      </div>

      {zoom && (
        <div className={styles.zoom} onClick={() => setZoom(null)} role="dialog" aria-modal="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom.previewUrl!} alt="" />
          {zoom.status === "pending" && (
            <div className={styles.zoomActions} onClick={(e) => e.stopPropagation()}>
              <button type="button" className={styles.approve} disabled={busy} onClick={() => act("approve", [zoom.id])}>
                Approve
              </button>
              <button type="button" className={styles.reject} disabled={busy} onClick={() => act("reject", [zoom.id])}>
                Reject
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
