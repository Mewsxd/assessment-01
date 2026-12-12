
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { Request } from "express";
import { ApiError } from "../../utils/ApiError";

const TEMP_DIR = path.resolve(process.cwd(), "storage", "tmp");

fs.mkdirSync(TEMP_DIR, { recursive: true });

const allowedTypes: Record<string, string[]> = {
  ".pdf": ["application/pdf"],
  ".csv": [
    "text/csv",
    "application/csv",
    "application/vnd.ms-excel",
    "text/plain",
  ],
  ".txt": ["text/plain"],
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, TEMP_DIR);
  },

  filename: (_req, _file, callback) => {
    callback(null, `${crypto.randomUUID()}.tmp`);
  },
});

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback
) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const validMimeTypes = allowedTypes[extension];

  if (!validMimeTypes) {
    return callback(
      new ApiError(400, "Only PDF, CSV and TXT files are allowed")
    );
  }

  if (!validMimeTypes.includes(file.mimetype)) {
    return callback(
      new ApiError(400, "File type does not match the permitted format")
    );
  }

  callback(null, true);
};

export const uploadDocument = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
}).single("file");
