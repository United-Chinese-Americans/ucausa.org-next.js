import { listApproved, listApprovedCities } from "@/lib/rally/photos";

export const dynamic = "force-dynamic";

/** Approved photos for the gallery wall. ?city=&before=<photo id>&limit= */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const before = Number(params.get("before"));
  const limit = Number(params.get("limit"));
  const [photos, cities] = await Promise.all([
    listApproved({
      city: params.get("city") || undefined,
      before: Number.isInteger(before) && before > 0 ? before : undefined,
      limit: Number.isInteger(limit) && limit > 0 ? limit : undefined,
    }),
    listApprovedCities(),
  ]);
  return Response.json({ photos, cities });
}
