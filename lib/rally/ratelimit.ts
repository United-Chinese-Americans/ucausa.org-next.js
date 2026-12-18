import { query } from "./db";

/**
 * Counts `amount` (default 1) requests for `key` in the current fixed window of `windowSec` seconds.
 * Returns true while the count stays within `limit`, false once it is exceeded.
 */
export async function hit(key: string, limit: number, windowSec: number, amount = 1): Promise<boolean> {
  const rows = await query<{ count: number }>(
    `insert into rate_limits (key, window_start, count)
     values ($1, to_timestamp(floor(extract(epoch from now()) / $2) * $2), $3)
     on conflict (key, window_start) do update set count = rate_limits.count + $3
     returning count`,
    [key, windowSec, amount],
  );
  // Old windows are useless; clear them out now and then.
  if (Math.random() < 0.02) {
    query(`delete from rate_limits where window_start < now() - interval '2 days'`).catch(() => {});
  }
  return rows[0].count <= limit;
}

// Per-IP limits are generous on purpose: at a rally many phones share one address
// (venue Wi-Fi, carrier NAT). Moderation is the real gate; these only stop floods.
export const LIMITS = {
  photoBatch: { limit: 30, windowSec: 600 },
  photosPerDay: { limit: 500, windowSec: 86400 },
  submission: { limit: 10, windowSec: 3600 },
  comment: { limit: 10, windowSec: 600 },
  login: { limit: 10, windowSec: 900 },
  /** Per account, whatever the IP, so rotating addresses can't brute-force a password. */
  loginPerEmail: { limit: 20, windowSec: 900 },
} as const;
