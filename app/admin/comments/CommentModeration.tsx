"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { COMMENT_EVENTS, type AdminComment, type CommentStatus } from "@/lib/rally/comment-events";
import styles from "../Admin.module.css";

const TABS: { status: CommentStatus; label: string }[] = [
  { status: "pending", label: "Pending" },
  { status: "approved", label: "Approved" },
  { status: "rejected", label: "Rejected" },
];

type Action = "approve" | "reject" | "unapprove";

const eventName = (event: string) => COMMENT_EVENTS[event as keyof typeof COMMENT_EVENTS] ?? event;

export default function CommentModeration() {
  const [status, setStatus] = useState<CommentStatus>("pending");
  const [page, setPage] = useState(0);
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [pageSize, setPageSize] = useState(50);
  const [pending, setPending] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();
  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    fetch(`/api/admin/comments?status=${status}&page=${page}`, { cache: "no-store" }).then(async (res) => {
      if (res.status === 401) return router.replace("/admin");
      const data = await res.json();
      if (!alive) return;
      setComments(data.comments);
      setPending(data.pendingCount);
      setPageSize(data.pageSize);
      setSelected((sel) => new Set([...sel].filter((id) => data.comments.some((c: AdminComment) => c.id === id))));
    });
    return () => {
      alive = false;
    };
  }, [status, page, version, router]);

  // Refresh the pending queue every 30 seconds while it is open.
  useEffect(() => {
    if (status !== "pending") return;
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, [load, status]);

  async function act(action: Action, ids: number[]) {
    if (ids.length === 0) return;
    if (action === "unapprove" && !confirm(`Take ${ids.length} comment(s) off the page?`)) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids }),
      });
      if (!res.ok) setError((await res.json().catch(() => null))?.error ?? "Something went wrong");
      setSelected(new Set());
      load();
      // Updates the badge in the admin nav.
      router.refresh();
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

  const allSelected = comments.length > 0 && selected.size === comments.length;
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

      {comments.length > 0 && (
        <div className={styles.toolbar}>
          <label className={styles.selectAll}>
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => setSelected(allSelected ? new Set() : new Set(comments.map((c) => c.id)))}
            />
            Select all ({comments.length})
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

      {comments.length === 0 ? (
        <p className={styles.muted}>{status === "pending" ? "No comments waiting for review. 🎉" : "No comments here."}</p>
      ) : (
        <ul className={styles.commentList}>
          {comments.map((c) => (
            <li key={c.id} className={`${styles.commentCard} ${selected.has(c.id) ? styles.cardSelected : ""}`}>
              <input
                type="checkbox"
                className={styles.commentCheck}
                checked={selected.has(c.id)}
                onChange={() => toggle(c.id)}
                aria-label="Select comment"
              />
              <div className={styles.commentMain}>
                <div className={styles.commentMeta}>
                  <strong>{c.name}</strong>
                  <span>{eventName(c.event)}</span>
                  <time>{new Date(c.createdAt).toLocaleString()}</time>
                </div>
                <p className={styles.commentBody}>{c.body}</p>
              </div>
              <div className={styles.commentActions}>
                {status === "pending" && (
                  <>
                    <button type="button" className={styles.approve} disabled={busy} onClick={() => act("approve", [c.id])}>
                      Approve
                    </button>
                    <button type="button" className={styles.reject} disabled={busy} onClick={() => act("reject", [c.id])}>
                      Reject
                    </button>
                  </>
                )}
                {status === "approved" && (
                  <button type="button" className={styles.reject} disabled={busy} onClick={() => act("unapprove", [c.id])}>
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
        {comments.length === pageSize && (
          <button type="button" className={styles.linkBtn} onClick={() => setPage(page + 1)}>
            Next →
          </button>
        )}
      </div>
    </div>
  );
}
