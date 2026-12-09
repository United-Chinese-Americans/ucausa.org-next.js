"use client";

import { useState } from "react";
import { UnsupportedImageError, compressImage } from "@/lib/rally/compress";
import styles from "./Gallery.module.css";

type RallyOption = { id: number; city: string; state: string };

type Item = {
  key: string;
  file: File;
  preview: string;
  progress: number;
  status: "ready" | "compressing" | "uploading" | "done" | "error";
  error?: string;
};

const MAX_FILES = 9;
const OTHER = "other";

function putWithProgress(
  url: string,
  headers: Record<string, string>,
  blob: Blob,
  onProgress: (pct: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.send(blob);
  });
}

export default function UploadPanel({ rallies }: { rallies: RallyOption[] }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [rallyChoice, setRallyChoice] = useState("");
  const [otherCity, setOtherCity] = useState("");
  const [otherState, setOtherState] = useState("");
  const [name, setName] = useState("");
  const [caption, setCaption] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const update = (key: string, patch: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  function addFiles(files: FileList | null) {
    if (!files) return;
    setError("");
    const room = MAX_FILES - items.length;
    const picked = Array.from(files).slice(0, room);
    if (files.length > room) setError(`You can upload up to ${MAX_FILES} photos at a time. / 每次最多 ${MAX_FILES} 张。`);
    setItems((list) => [
      ...list,
      ...picked.map((file) => ({
        key: `${file.name}-${file.size}-${Math.random()}`,
        file,
        preview: URL.createObjectURL(file),
        progress: 0,
        status: "ready" as const,
      })),
    ]);
  }

  function remove(key: string) {
    const item = items.find((i) => i.key === key);
    if (item) URL.revokeObjectURL(item.preview);
    setItems((list) => list.filter((i) => i.key !== key));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const rally = rallies.find((r) => String(r.id) === rallyChoice);
    const city = rally ? rally.city : otherCity.trim();
    const state = rally ? rally.state : otherState.trim();
    if (items.length === 0) return setError("Please choose at least one photo. / 请选择照片。");
    if (!city) return setError("Please choose your city. / 请选择城市。");
    if (!consent) return setError("Please tick the consent box. / 请勾选同意。");

    setBusy(true);
    try {
      // 1. Shrink every photo on the phone first.
      const ready: { item: Item; blob: Blob; width: number; height: number }[] = [];
      for (const item of items) {
        update(item.key, { status: "compressing", error: undefined });
        try {
          const out = await compressImage(item.file);
          ready.push({ item, ...out });
          update(item.key, { status: "uploading", progress: 0 });
        } catch (err) {
          update(item.key, {
            status: "error",
            error: err instanceof UnsupportedImageError ? "Format not supported / 格式不支持" : "Could not read photo",
          });
        }
      }
      if (ready.length === 0) throw new Error("None of these photos could be read. Try JPG or PNG. / 无法读取照片。");

      // 2. Ask for upload links.
      const init = await fetch("/api/rally/photos/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count: ready.length, city, state, rallyId: rally?.id ?? null, name, caption, consent, honeypot,
        }),
      });
      const data = await init.json().catch(() => ({}));
      if (!init.ok || !Array.isArray(data.uploads)) {
        throw new Error(data.error ?? "Upload failed. Please try again. / 上传失败，请重试。");
      }

      // 3. Upload straight to storage, a few at a time.
      const results: { id: number; width: number; height: number }[] = [];
      await Promise.all(
        ready.map(async (r, i) => {
          const { photoId, url, headers } = data.uploads[i];
          try {
            await putWithProgress(url, headers, r.blob, (pct) => update(r.item.key, { progress: pct }));
            update(r.item.key, { status: "done", progress: 100 });
            results.push({ id: photoId, width: r.width, height: r.height });
          } catch {
            update(r.item.key, { status: "error", error: "Upload failed / 上传失败" });
          }
        }),
      );

      // 4. Tell the server which ones made it (retry once on a flaky connection).
      if (results.length === 0) throw new Error("Upload failed. Please check your connection and try again. / 上传失败，请重试。");
      const finish = () =>
        fetch("/api/rally/photos/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ batchId: data.batchId, photos: results }),
        }).catch(() => null);
      const done = (await finish()) ?? (await finish());
      if (!done?.ok) throw new Error("Your photos uploaded but couldn't be confirmed. Please try again. / 照片未能确认，请重试。");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    items.forEach((i) => URL.revokeObjectURL(i.preview));
    setItems([]);
    setCaption("");
    setDone(false);
    setConsent(false);
  }

  if (!open) {
    return (
      <button type="button" className={styles.uploadCta} onClick={() => setOpen(true)}>
        <span className="material-symbols-outlined" aria-hidden>add_a_photo</span>
        Upload Photos / 上传照片
      </button>
    );
  }

  if (done) {
    const failed = items.filter((i) => i.status === "error").length;
    return (
      <div className={styles.panel} role="status">
        <p className={styles.success}>
          Thank you! Your photos have been submitted and will appear once approved. / 感谢！照片审核通过后将显示。
        </p>
        {failed > 0 && <p className={styles.formError}>{failed} photo(s) could not be uploaded.</p>}
        <button type="button" className={styles.secondaryBtn} onClick={reset}>
          Upload more / 继续上传
        </button>
      </div>
    );
  }

  return (
    <form className={styles.panel} onSubmit={submit}>
      <label className={styles.filePick}>
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={busy || items.length >= MAX_FILES}
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <span className="material-symbols-outlined" aria-hidden>photo_library</span>
        {items.length === 0 ? `Choose photos (up to ${MAX_FILES}) / 选择照片` : `Add more (${items.length}/${MAX_FILES})`}
      </label>

      {items.length > 0 && (
        <ul className={styles.thumbs}>
          {items.map((i) => (
            <li key={i.key} className={styles.thumb}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.preview} alt="" />
              {i.status !== "ready" && (
                <div className={styles.progress}>
                  <div style={{ width: `${i.status === "done" ? 100 : i.progress}%` }} />
                </div>
              )}
              {i.status === "done" && <span className={styles.thumbOk}>✓</span>}
              {i.error && <span className={styles.thumbErr}>{i.error}</span>}
              {!busy && (
                <button type="button" className={styles.thumbRemove} onClick={() => remove(i.key)} aria-label="Remove">
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <label className={styles.field}>
        <span>City / 城市 *</span>
        <select value={rallyChoice} onChange={(e) => setRallyChoice(e.target.value)} required disabled={busy}>
          <option value="">Choose your rally city…</option>
          {rallies.map((r) => (
            <option key={r.id} value={r.id}>
              {r.city}, {r.state}
            </option>
          ))}
          <option value={OTHER}>Other / 其他</option>
        </select>
      </label>
      {rallyChoice === OTHER && (
        <div className={styles.row}>
          <label className={styles.field}>
            <span>City *</span>
            <input value={otherCity} onChange={(e) => setOtherCity(e.target.value)} maxLength={80} required />
          </label>
          <label className={styles.field}>
            <span>State</span>
            <input value={otherState} onChange={(e) => setOtherState(e.target.value)} maxLength={40} placeholder="MA" />
          </label>
        </div>
      )}
      <label className={styles.field}>
        <span>Name / 名字 (optional)</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Anonymous" disabled={busy} />
      </label>
      <label className={styles.field}>
        <span>
          Message / 留言 (optional) <em>{caption.length}/200</em>
        </span>
        <textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} rows={2} disabled={busy} />
      </label>
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        className={styles.honeypot}
        aria-hidden
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        name="website"
      />
      <label className={styles.consent}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} disabled={busy} />
        <span>I took these photos and agree UCA may display them publicly / 我同意美国华人联盟公开展示这些照片</span>
      </label>
      <p className={styles.removal}>
        To request removal of a photo, email <a href="mailto:info@ucausa.org">info@ucausa.org</a> / 如需删除照片，请发邮件至
        info@ucausa.org
      </p>
      {error && <p className={styles.formError}>{error}</p>}
      <button type="submit" className={styles.uploadCta} disabled={busy}>
        {busy ? "Uploading… / 上传中…" : "Submit photos / 提交照片"}
      </button>
    </form>
  );
}
