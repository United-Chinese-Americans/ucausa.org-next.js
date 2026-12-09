export type PhotoStatus = "pending" | "approved" | "rejected";
export type RallyStatus = "pending" | "published" | "hidden";

export type Poster = {
  id: number;
  rallyId: number;
  /** Public URL; null while a submitted poster still waits in the staging bucket. */
  url: string | null;
  stagingPath: string | null;
  sortOrder: number;
  /** Admin only: short-lived signed link to a poster still waiting in staging. */
  previewUrl?: string | null;
};

export type Rally = {
  id: number;
  slug: string;
  city: string;
  state: string;
  regionLabel: string | null;
  lat: number | null;
  lng: number | null;
  startsAt: string | null;
  timezone: string;
  timeNote: string | null;
  venueName: string | null;
  venueAddress: string | null;
  mapsUrl: string | null;
  organizer: string | null;
  contact: string | null;
  rsvpUrl: string | null;
  status: RallyStatus;
  submittedByContact: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RallyWithPosters = Rally & { posters: Poster[] };

export type Photo = {
  id: number;
  uploadBatchId: string;
  stagingPath: string;
  objectPath: string | null;
  url: string | null;
  width: number | null;
  height: number | null;
  city: string;
  state: string;
  rallyId: number | null;
  submitterName: string;
  caption: string;
  status: PhotoStatus;
  uploaded: boolean;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: number | null;
};

export type Admin = {
  id: number;
  email: string;
  name: string;
  createdAt: string;
  lastLoginAt: string | null;
};
