// Browser-only: shrinks a photo before upload so phones on cellular data send
// ~0.3–1 MB instead of 3–12 MB originals. iOS Safari hands HEIC photos to the page
// as JPEG already; anything the browser cannot decode raises UnsupportedImageError.

export class UnsupportedImageError extends Error {
  constructor(name: string) {
    super(`This photo format isn't supported: ${name}`);
  }
}

export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export async function compressImage(
  file: Blob,
  max = 1920,
  quality = 0.8,
): Promise<{ blob: Blob; width: number; height: number }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // Older Safari rejects the imageOrientation option; it applies EXIF rotation anyway.
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      throw new UnsupportedImageError((file as File).name ?? "image");
    }
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new UnsupportedImageError((file as File).name ?? "image");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new UnsupportedImageError((file as File).name ?? "image");
  return { blob, width, height };
}
