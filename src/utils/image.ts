const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_DIMENSION = 512;
const MAX_OUTPUT_SIZE = 200 * 1024; // 200 KB

const SUPPORTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Validates and optimizes an image for local storage.
 *
 * Resizes the image while preserving its aspect ratio, converts it to WebP,
 * and progressively reduces compression quality to meet the size limit.
 *
 * @param file - The original image file.
 * @returns The optimized image as a WebP Blob.
 * @throws If the file is invalid, unsupported, or cannot be compressed
 * within the configured limits.
 */

export async function optimizeImage(file: File): Promise<Blob> {
  if (!SUPPORTED_TYPES.includes(file.type)) {
    throw new Error("Unsupported image format");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Image exceeds the maximum upload size");
  }

  const bitmap = await createImageBitmap(file);

  try {
    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );

    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Unable to create canvas context");
    }

    context.drawImage(bitmap, 0, 0, width, height);

    const qualities = [0.8, 0.65, 0.5, 0.35];

    for (const quality of qualities) {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Image conversion failed"));
          },
          "image/webp",
          quality,
        );
      });

      if (blob.type !== "image/webp") {
        throw new Error("WebP encoding is not supported");
      }

      if (blob.size <= MAX_OUTPUT_SIZE) {
        return blob;
      }
    }

    throw new Error("Unable to compress image below 200 KB");
  } finally {
    bitmap.close();
  }
}
