// Tiny per-instance cache for public reads. On rally day thousands of page views would
// otherwise each query a db-f1-micro instance; a few seconds of staleness is fine.

type Entry = { expires: number; value: Promise<unknown> };

// Kept on globalThis because Next bundles routes separately and each bundle can load its
// own copy of this module: an approval in an API route must clear what a page cached.
const g = globalThis as typeof globalThis & { __ucaRallyCache?: Map<string, Entry> };
const store = (g.__ucaRallyCache ??= new Map<string, Entry>());

export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as Promise<T>;
  const value = load();
  store.set(key, { expires: Date.now() + ttlMs, value });
  value.catch(() => {
    if (store.get(key)?.value === value) store.delete(key);
  });
  return value;
}

/** Drops every cached entry whose key starts with `prefix`. */
export function invalidate(prefix: string): void {
  for (const key of store.keys()) if (key.startsWith(prefix)) store.delete(key);
}
