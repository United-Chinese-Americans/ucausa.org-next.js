// Client-safe comment constants and types (no database imports).
import type { PhotoStatus } from "./types";

export type CommentStatus = PhotoStatus;

/** Event keys that accept comments, with their display names. */
export const COMMENT_EVENTS = {
  "jacky-liang-funeral": "Jie Cai “Jacky” Liang Funeral",
} as const;
export type CommentEvent = keyof typeof COMMENT_EVENTS;

export function isCommentEvent(v: unknown): v is CommentEvent {
  return typeof v === "string" && Object.hasOwn(COMMENT_EVENTS, v);
}

export type PublicComment = { id: number; name: string; body: string; createdAt: string };
export type AdminComment = PublicComment & { event: string; status: CommentStatus; reviewedAt: string | null };
