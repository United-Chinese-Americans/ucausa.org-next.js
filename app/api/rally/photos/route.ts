import { approvedCountsByCity, listApproved, listApprovedCities } from "@/lib/rally/photos";

export const dynamic = "force-dynamic";

/**
 * Approved photos for the gallery wall. ?city=&before=<photo id>&limit=
 * `cities` stays a plain list so walls opened before `counts` existed keep working.
 */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const before = Number(params.get("before"));
  const limit = Number(params.get("limit"));
  const [photos, cities, counts] = await Promise.all([
    listApproved({
      city: params.get("city") || undefined,
      before: Number.isInteger(before) && before > 0 ? before : undefined,
      limit: Number.isInteger(limit) && limit > 0 ? limit : undefined,
    }),
    listApprovedCities(),
    approvedCountsByCity(),
  ]);
  return Response.json({ photos, cities, counts });
}
