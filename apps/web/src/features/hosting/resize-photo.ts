const LONG_EDGE = 2048;
const QUALITY = 0.85;

/** Keeps the shape, and never makes a small photo bigger. */
export function fitWithin(width: number, height: number, edge = LONG_EDGE): [number, number] {
  const scale = Math.min(1, edge / Math.max(width, height));
  return [Math.round(width * scale), Math.round(height * scale)];
}

/**
 * Makes a phone photo small enough to send, as a JPEG. Redrawing it also leaves behind hidden
 * details such as where it was taken. The API checks for those again.
 */
export async function resizePhoto(file: File): Promise<File> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const [width, height] = fitWithin(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw pictures.");
  // JPEG has no transparency, which would otherwise turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.drawImage(picture, 0, 0, width, height);
  picture.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );
  if (!blob) throw new Error("The photo could not be saved.");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}
