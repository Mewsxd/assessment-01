
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { createHash } from "node:crypto";
import { ApiError } from "../../utils/ApiError";

const STORAGE_ROOT = path.resolve(
  process.cwd(),
  "storage",
  "documents"
);

const TEMP_ROOT = path.resolve(
  process.cwd(),
  "storage",
  "tmp"
);

const MAX_SIZE = 5 * 1024 * 1024;

export interface StoredFile {
  storageName: string;
  storagePath: string;
  absolutePath: string;
  checksum: string;
}

export const validateFileContents = async (
  tempPath: string,
  extension: string
): Promise<void> => {
  const buffer = await fs.readFile(tempPath);

  if (buffer.length === 0) {
    throw new ApiError(400, "Empty files are not allowed");
  }

  if (buffer.length > MAX_SIZE) {
    throw new ApiError(400, "File exceeds the 5 MB limit");
  }

  // Verify PDF signature instead of trusting the MIME type alone.
  if (extension === ".pdf") {
    const signature = buffer.subarray(0, 5).toString("ascii");

    if (signature !== "%PDF-") {
      throw new ApiError(400, "Invalid PDF file");
    }
  }

  // Reject obvious binary files for CSV and TXT.
  if (extension === ".csv" || extension === ".txt") {
    if (buffer.includes(0)) {
      throw new ApiError(400, "Invalid text file");
    }
  }
};

export const storeUploadedFile = async (
  tempPath: string,
  documentId: string,
  extension: string
): Promise<StoredFile> => {
  await validateFileContents(tempPath, extension);

  const directory = path.join(STORAGE_ROOT, documentId);

  await fs.mkdir(directory, { recursive: true });

  const storageName = `${crypto.randomUUID()}${extension}`;
  const absolutePath = path.join(directory, storageName);

  // Move the temporary upload to its permanent location.
  await fs.rename(tempPath, absolutePath);

  const fileBuffer = await fs.readFile(absolutePath);
  const checksum = createHash("sha256")
    .update(fileBuffer)
    .digest("hex");

  const storagePath = path
    .relative(process.cwd(), absolutePath)
    .split(path.sep)
    .join("/");

  return {
    storageName,
    storagePath,
    absolutePath,
    checksum,
  };
};

export const removeTemporaryFile = async (
  filePath?: string
): Promise<void> => {
  if (!filePath) return;

  const resolved = path.resolve(filePath);

  // Only remove files inside the temporary upload directory.
  if (
    resolved !== TEMP_ROOT &&
    !resolved.startsWith(TEMP_ROOT + path.sep)
  ) {
    return;
  }

  await fs.rm(resolved, { force: true });
};

export const removeStoredFile = async (
  filePath: string
): Promise<void> => {
  const resolved = path.resolve(filePath);

  // Only remove files inside the document storage directory.
  if (
    resolved !== STORAGE_ROOT &&
    !resolved.startsWith(STORAGE_ROOT + path.sep)
  ) {
    throw new ApiError(400, "Invalid storage path");
  }

  await fs.rm(resolved, { force: true });
};

export const removeDocumentDirectory = async (
  documentId: string
): Promise<void> => {
  const directory = path.resolve(STORAGE_ROOT, documentId);

  if (!directory.startsWith(STORAGE_ROOT + path.sep)) {
    throw new ApiError(400, "Invalid document storage directory");
  }

  await fs.rm(directory, { recursive: true, force: true });
};
