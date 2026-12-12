
import mongoose, { Types } from "mongoose";
import path from "node:path";

import DocumentModel from "../models/documents/Document";
import DocumentVersion from "../models/documents/DocumentVersion";
import { UserRole } from "../models/User";
import { ApiError } from "../utils/ApiError";

import {
  storeUploadedFile,
  removeTemporaryFile,
  removeStoredFile,
  StoredFile,
} from "./storage/local-storage.service";

import { requireDocumentAccess } from "./permissions/permission.service";

interface UploadInput {
  file: Express.Multer.File;
  userId: string;
  role: UserRole;
}

const getExtension = (filename: string): string => {
  return path.extname(filename).toLowerCase();
};

const cleanupStoredFile = async (stored?: StoredFile) => {
  if (!stored) return;

  await removeStoredFile(stored.absolutePath).catch(error => {
    console.error("Failed to clean up uploaded file:", error);
  });
};

export const createDocument = async ({
  file,
  userId,
  role,
}: UploadInput) => {
  let stored: StoredFile | undefined;
  let session: mongoose.ClientSession | undefined;

  try {
    if (role === UserRole.VIEWER) {
      throw new ApiError(403, "Viewers cannot upload documents");
    }

    const extension = getExtension(file.originalname);

    const documentId = new Types.ObjectId();

    stored = await storeUploadedFile(
      file.path,
      documentId.toString(),
      extension
    );

    session = await mongoose.startSession();

    let result: any;

    await session.withTransaction(async () => {
      const document = new DocumentModel({
        _id: documentId,
        name: file.originalname,
        originalName: file.originalname,
        mimeType: file.mimetype,
        extension: extension.replace(".", ""),
        size: file.size,
        owner: new Types.ObjectId(userId),
        currentVersion: 1,
        versionCount: 1,
        directGrants: [],
        groupGrants: [],
        isDeleted: false,
      });

      await document.save({ session });

      const version = new DocumentVersion({
        document: documentId,
        versionNumber: 1,
        storageName: stored!.storageName,
        storagePath: stored!.storagePath,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        checksum: stored!.checksum,
        uploadedBy: new Types.ObjectId(userId),
      });

      await version.save({ session });

      result = {
        documentId: document._id.toString(),
        name: document.name,
        owner: userId,
        size: document.size,
        mimeType: document.mimeType,
        extension: document.extension,
        currentVersion: 1,
        createdAt: document.createdAt,
      };
    });

    return result;
  } catch (error) {
    await cleanupStoredFile(stored);
    throw error;
  } finally {
    if (session) await session.endSession();
    await removeTemporaryFile(file.path);
  }
};

export const uploadNewVersion = async ({
  file,
  userId,
  role,
  documentId,
}: UploadInput & { documentId: string }) => {
  let stored: StoredFile | undefined;
  let session: mongoose.ClientSession | undefined;

  try {
    const { document } = await requireDocumentAccess(
      documentId,
      userId,
      role,
      "edit"
    );

    const extension = getExtension(file.originalname);

    // Keep a document's format consistent across its versions.
    if (extension !== `.${document.extension}`) {
      throw new ApiError(
        400,
        "New versions must use the same file type as the original document"
      );
    }

    stored = await storeUploadedFile(
      file.path,
      documentId,
      extension
    );

    session = await mongoose.startSession();

    let result: any;

    await session.withTransaction(async () => {
      // Atomic increment: concurrent uploads receive different numbers.
      const updatedDocument = await DocumentModel.findOneAndUpdate(
        {
          _id: documentId,
          isDeleted: false,
        },
        {
          $inc: {
            currentVersion: 1,
            versionCount: 1,
          },
          $set: {
            size: file.size,
            mimeType: file.mimetype,
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!updatedDocument) {
        throw new ApiError(404, "Document not found");
      }

      const versionNumber = updatedDocument.currentVersion;

      const version = new DocumentVersion({
        document: updatedDocument._id,
        versionNumber,
        storageName: stored!.storageName,
        storagePath: stored!.storagePath,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        checksum: stored!.checksum,
        uploadedBy: new Types.ObjectId(userId),
      });

      await version.save({ session });

      result = {
        documentId: updatedDocument._id.toString(),
        versionNumber,
        size: file.size,
        uploadedBy: userId,
        createdAt: version.createdAt,
      };
    });

    return result;
  } catch (error) {
    await cleanupStoredFile(stored);
    throw error;
  } finally {
    if (session) await session.endSession();
    await removeTemporaryFile(file.path);
  }
};
