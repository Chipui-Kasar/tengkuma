export interface Saved {
  id?: string;
  /** Pages that could not be rebuilt right away. */
  stale?: string[];
  warning?: string;
}

/** Calls an admin API route and turns any failure into a readable message. */
export async function adminApi<T = Saved>(
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  body?: unknown
): Promise<T> {
  const isFile = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(`/api/admin/${path}`, {
      method,
      headers: body && !isFile ? { "Content-Type": "application/json" } : {},
      body: isFile ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("No connection. Check your internet and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      data.error ??
        (res.status === 413
          ? "That is too large to send."
          : res.status === 504
            ? "Hygraph took too long to answer. Try again."
            : "Something went wrong. Please try again.")
    );
  return data;
}

export const savedMessage = ({ stale, warning }: Saved, done: string) =>
  warning ??
  (stale?.length
    ? `${done} The site will show it within an hour.`
    : `${done} It's live now.`);

const MAX_SIDE = 1800;

/** Shrinks large photos so they upload quickly and pages stay fast. */
const shrink = async (file: File): Promise<Blob> => {
  if (file.type === "image/gif") return file;
  const picture = await createImageBitmap(file).catch(() => null);
  if (!picture) throw new Error("Choose a JPG, PNG, WebP or GIF picture.");
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  if (scale === 1 && file.size < 600 * 1024) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas
    .getContext("2d")!
    .drawImage(picture, 0, 0, canvas.width, canvas.height);
  // WebP keeps transparency. Browsers that can't make it return a PNG.
  const small = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.86)
  );
  return small && small.size < file.size ? small : file;
};

export interface UploadedImage {
  id: string;
  url: string;
  width: number;
  height: number;
  mimeType: string;
  handle: string;
  fileName: string;
}
export const uploadImage = async (file: File) => {
  const { image } = await adminApi<{ image: UploadedImage }>(
    "POST",
    `image?name=${encodeURIComponent(file.name)}`,
    await shrink(file)
  );
  return image;
};
