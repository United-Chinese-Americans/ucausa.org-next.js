"use client";

import { useState, type FormEvent } from "react";
import type { CommentEvent, PublicComment } from "@/lib/rally/comment-events";
import styles from "./Funeral.module.css";

const MAX_BODY = 1000;
const MAX_NAME = 60;

export default function Comments({ event, initial }: { event: CommentEvent; initial: PublicComment[] }) {
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  // Hidden from people; bots that fill every field get turned away.
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return setError("Please write a message.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event, name, body, honeypot }),
      });
      if (!res.ok) {
        setError((await res.json().catch(() => null))?.error ?? "Something went wrong. Please try again.");
        return;
      }
      setSent(true);
      setBody("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {sent ? (
        <div className={styles.thanks} role="status">
          <p>Thank you. Your message will appear here once it has been reviewed.</p>
          <button type="button" className={styles.linkBtn} onClick={() => setSent(false)}>
            Leave another message
          </button>
        </div>
      ) : (
        <form className={styles.form} onSubmit={submit}>
          <label>
            Your name <span className={styles.optional}>(optional)</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_NAME}
              placeholder="Anonymous"
              autoComplete="name"
            />
          </label>
          <label>
            Message
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={MAX_BODY}
              rows={4}
              required
            />
            <span className={styles.counter}>
              {body.length}/{MAX_BODY}
            </span>
          </label>
          <input
            className={styles.honeypot}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" className={styles.submit} disabled={busy}>
            {busy ? "Sending…" : "Post message"}
          </button>
        </form>
      )}

      {initial.length === 0 ? (
        <p className={styles.empty}>No messages yet.</p>
      ) : (
        <ul className={styles.commentList}>
          {initial.map((c) => (
            <li key={c.id} className={styles.comment}>
              <div className={styles.commentMeta}>
                <strong>{c.name}</strong>
                <time dateTime={c.createdAt}>
                  {new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </time>
              </div>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
