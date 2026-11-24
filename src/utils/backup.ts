import type JSZip from "jszip";
import type { BackupData } from "../schemas/backup";

const MAX_BACKUP_SIZE = 50 * 1024 * 1024;
const MAX_UNCOMPRESSED_SIZE = 100 * 1024 * 1024;
const MAX_JSON_SIZE = 10 * 1024 * 1024;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

export const backupLimits = {
  archive: MAX_BACKUP_SIZE,
  json: MAX_JSON_SIZE,
  image: MAX_IMAGE_SIZE,
};

export function assertSafeImageId(id: string): void {
  if (
    !id ||
    id === "." ||
    id === ".." ||
    id.includes("/") ||
    id.includes("\\") ||
    id.includes("\0")
  ) {
    throw new Error(`Invalid image ID: ${id}`);
  }
}

export function validateZipEntries(zip: JSZip, data: BackupData): void {
  const expectedFiles = new Set(["manifest.json", "data.json"]);
  for (const image of data.exerciseImages) {
    assertSafeImageId(image.id);
    expectedFiles.add(`images/${image.id}`);
  }
  for (const entry of Object.values(zip.files)) {
    if (entry.dir) {
      if (entry.name !== "images/")
        throw new Error(`Unexpected directory: ${entry.name}`);
      continue;
    }
    if (!expectedFiles.has(entry.name))
      throw new Error(`Unexpected file: ${entry.name}`);
  }
  for (const filename of expectedFiles) {
    if (!zip.file(filename))
      throw new Error(`Missing backup file: ${filename}`);
  }
}

/** Stream decompression so limits are checked before accumulating oversized entries. */
export function createBackupReader(zip: JSZip) {
  let totalBytes = 0;

  function read(filename: string, maxBytes: number): Promise<Uint8Array> {
    const entry = zip.file(filename);
    if (!entry)
      return Promise.reject(new Error(`Missing backup file: ${filename}`));

    return new Promise<Uint8Array>((resolve, reject) => {
      const chunks: Uint8Array[] = [];
      let entryBytes = 0;
      let settled = false;
      // @ts-expect-error JSZip exposes internalStream at runtime without a declaration.
      const stream = entry.internalStream("uint8array");
      function fail(error: Error) {
        if (settled) return;
        settled = true;
        stream.pause();
        reject(error);
      }
      stream.on("data", (chunk: Uint8Array) => {
        if (settled) return;
        entryBytes += chunk.byteLength;
        totalBytes += chunk.byteLength;
        if (entryBytes > maxBytes)
          return fail(
            new Error(`Backup entry exceeds size limit: ${filename}`),
          );
        if (totalBytes > MAX_UNCOMPRESSED_SIZE)
          return fail(new Error("Backup exceeds the total extraction limit"));
        chunks.push(chunk);
      });
      stream.on("error", (error: Error) => fail(error));
      stream.on("end", () => {
        if (settled) return;
        settled = true;
        const result = new Uint8Array(entryBytes);
        let offset = 0;
        for (const chunk of chunks) {
          result.set(chunk, offset);
          offset += chunk.byteLength;
        }
        resolve(result);
      });
      stream.resume();
    });
  }

  return { read };
}

export function validateImageContent(
  bytes: Uint8Array,
  mimeType: string,
): boolean {
  const startsWith = (signature: number[]) =>
    signature.every((byte, index) => bytes[index] === byte);
  switch (mimeType) {
    case "image/png":
      return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/jpeg":
      return startsWith([0xff, 0xd8, 0xff]);
    case "image/webp":
      return (
        bytes.length >= 12 &&
        startsWith([0x52, 0x49, 0x46, 0x46]) &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    default:
      return false;
  }
}
