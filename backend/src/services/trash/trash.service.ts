
import mongoose from "mongoose";
import DocumentModel from "../../models/documents/Document.js";
import DocumentVersion from "../../models/documents/DocumentVersion.js";
import Group from "../../models/groups/Group.js";
import TemporaryLink from "../../models/sharing/TemporaryLink.js";
import { UserRole } from "../../models/User.js";
import { ApiError } from "../../utils/ApiError.js";
import { removeStoredFile } from "../storage/local-storage.service.js";

const validateId = (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid document ID");
  }
};

const canManageTrash = (
  document: any,
  userId: string,
  role: UserRole
) => {
  return (
    role === UserRole.ADMIN ||
    document.owner.toString() === userId
  );
};

const getDocument = async (documentId: string) => {
  validateId(documentId);

  const document = await DocumentModel.findById(documentId);

  if (!document) {
    throw new ApiError(404, "Document not found");
  }

  return document;
};

export const moveDocumentToTrash = async ({
  documentId,
  userId,
  role,
}: {
  documentId: string;
  userId: string;
  role: UserRole;
}) => {
  if (role === UserRole.VIEWER) {
    throw new ApiError(403, "Viewers cannot delete documents");
  }

  const document = await getDocument(documentId);

  if (!canManageTrash(document, userId, role)) {
    throw new ApiError(403, "You cannot delete this document");
  }

  if (document.isDeleted) {
    throw new ApiError(409, "Document is already in trash");
  }

  // Snapshot direct collaborators and current group members.
  const collaboratorIds = new Set<string>();

  for (const grant of document.directGrants) {
    collaboratorIds.add(grant.userId.toString());
  }

  const groupIds = document.groupGrants.map((grant: any) => grant.groupId);

  if (groupIds.length > 0) {
    const groups = await Group.find({ _id: { $in: groupIds } }).select("members");

    for (const group of groups) {
      for (const member of group.members) {
        collaboratorIds.add(member.toString());
      }
    }
  }

  collaboratorIds.delete(document.owner.toString());

  document.trashCollaborators = Array.from(collaboratorIds).map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  document.isDeleted = true;
  document.deletedAt = new Date();
  document.deletedBy = new mongoose.Types.ObjectId(userId);
  document.purgeAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await document.save();

  // Existing temporary links must stop working once a document is trashed.
  await TemporaryLink.updateMany(
    { document: document._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  return {
    message: "Document moved to trash",
    documentId: document._id,
    deletedAt: document.deletedAt,
    purgeAt: document.purgeAt,
  };
};

export const listTrash = async ({
  userId,
  role,
}: {
  userId: string;
  role: UserRole;
}) => {
  const query =
    role === UserRole.ADMIN
      ? { isDeleted: true }
      : {
          isDeleted: true,
          $or: [
            { owner: new mongoose.Types.ObjectId(userId) },
            { trashCollaborators: new mongoose.Types.ObjectId(userId) },
          ],
        };

  const documents = await DocumentModel.find(query)
    .populate("owner", "name email")
    .populate("deletedBy", "name email")
    .sort({ deletedAt: -1 })
    .lean();

  // Collaborators see metadata only, never file paths, versions or grants.
  return documents.map((document: any) => {
    const isOwner =
      document.owner?._id?.toString() === userId ||
      document.owner?.toString() === userId;

    const isAdmin = role === UserRole.ADMIN;

    const result: any = {
      _id: document._id,
      name: document.name,
      originalName: document.originalName,
      owner: document.owner,
      deletedAt: document.deletedAt,
      deletedBy: document.deletedBy,
      purgeAt: document.purgeAt,
      canRestore: isOwner || isAdmin,
      canPermanentlyDelete: isOwner || isAdmin,
    };

    if (isOwner || isAdmin) {
      result.size = document.size;
      result.mimeType = document.mimeType;
      result.versionCount = document.versionCount;
    }

    return result;
  });
};

export const restoreDocument = async ({
  documentId,
  userId,
  role,
}: {
  documentId: string;
  userId: string;
  role: UserRole;
}) => {
  if (role === UserRole.VIEWER) {
    throw new ApiError(403, "Viewers cannot restore documents");
  }

  const document = await getDocument(documentId);

  if (!document.isDeleted) {
    throw new ApiError(409, "Document is not in trash");
  }

  if (!canManageTrash(document, userId, role)) {
    throw new ApiError(403, "You cannot restore this document");
  }

  document.isDeleted = false;
  document.deletedAt = undefined;
  document.deletedBy = undefined;
  document.purgeAt = undefined;
  document.trashCollaborators = [];

  await document.save();

  return {
    message: "Document restored successfully",
    documentId: document._id,
  };
};

export const permanentlyDeleteDocument = async ({
  documentId,
  userId,
  role,
}: {
  documentId: string;
  userId: string;
  role: UserRole;
}) => {
  if (role === UserRole.VIEWER) {
    throw new ApiError(403, "Viewers cannot permanently delete documents");
  }

  const document = await getDocument(documentId);

  if (!document.isDeleted) {
    throw new ApiError(409, "Move the document to trash before permanently deleting it");
  }

  if (!canManageTrash(document, userId, role)) {
    throw new ApiError(403, "You cannot permanently delete this document");
  }

  const versions = await DocumentVersion.find({
    document: document._id,
  });

  // Remove physical files before removing database records.
  // If file removal fails, keep the database records so deletion can be retried.
  for (const version of versions) {
    await removeStoredFile(version.storagePath);
  }

  await TemporaryLink.deleteMany({ document: document._id });
  await DocumentVersion.deleteMany({ document: document._id });
  await document.deleteOne();

  return {
    message: "Document permanently deleted",
    documentId,
  };
};
