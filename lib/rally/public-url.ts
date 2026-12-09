/** Public bucket that serves approved photos and posters to everyone. */
export const PUBLIC_BUCKET = process.env.PUBLIC_BUCKET || "objects.ucausa.org";

/** Public URL of an object in the public bucket. */
export function publicUrl(path: string): string {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `https://storage.googleapis.com/${PUBLIC_BUCKET}/${encoded}`;
}
