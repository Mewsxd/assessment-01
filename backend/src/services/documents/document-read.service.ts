
import mongoose from "mongoose";
import DocumentModel from "../../models/documents/Document.js";
import DocumentVersion from "../../models/documents/DocumentVersion.js";
import Group from "../../models/groups/Group.js";
import { UserRole } from "../../models/User.js";
import { getDocumentAccess } from "../permissions/permission.service.js";
import { ApiError } from "../../utils/ApiError.js";

interface ListDocumentsParams {
  userId: string;
  role: UserRole;
  search?: string;
  fileType?: string;
  page?: number;
  limit?: number;
}

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getVisibleDocument = async (
  documentId: string,
  userId: string,
  role: UserRole
) => {
  if (!mongoose.Types.ObjectId.isValid(documentId)) {
    throw new ApiError(404, "Document not found");
  }

  const document = await DocumentModel.findById(documentId);

  if (!document || document.isDeleted) {
    throw new ApiError(404, "Document not found");
  }

  const access = await getDocumentAccess(document, userId, role);

  if (!access.canView) {
    // Use 404 so unauthorized users cannot confirm that an ID exists.
    throw new ApiError(404, "Document not found");
  }

  return document;
};

export const listDocuments = async ({
  userId,
  role,
  search = "",
  fileType = "",
  page = 1,
  limit = 10,
}: ListDocumentsParams) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(50, Math.max(1, limit));

  const userObjectId = new mongoose.Types.ObjectId(userId);

  // Find groups the current user belongs to. Group membership is checked
  // dynamically, so removing a user from a group takes effect immediately.
  const groups = await Group.find({ members: userObjectId }).select("_id");
  const groupIds = groups.map((group) => group._id);

  const visibilityFilter =
    role === UserRole.ADMIN
      ? {}
      : {
          $or: [
            { owner: userObjectId },
            { "directGrants.userId": userObjectId },
            { "groupGrants.groupId": { $in: groupIds } },
          ],
        };

  const filters: Record<string, unknown>[] = [
    visibilityFilter,
    { isDeleted: false },
  ];

  if (search.trim()) {
    const searchRegex = new RegExp(escapeRegex(search.trim()), "i");
    filters.push({
      $or: [
        { name: searchRegex },
        { originalName: searchRegex },
      ],
    });
  }

  if (fileType.trim()) {
    const normalizedType = fileType.trim().toLowerCase().replace(".", "");
    filters.push({ extension: normalizedType });
  }

  // Fetch candidates first, then apply the permission service to each one.
  // Pagination and totals happen only after authorization.
  const candidates = await DocumentModel.find({ $and: filters })
    .populate("owner", "name email")
    .sort({ updatedAt: -1 })
    .lean();

  const visibleDocuments = [];

  for (const document of candidates) {
    const access = await getDocumentAccess(document, userId, role);

    if (access.canView) {
      visibleDocuments.push({
        ...document,
        permissions: {
          canView: access.canView,
          canEdit: access.canEdit,
          canShare: access.canShare,
          canDelete: access.canDelete,
        },
      });
    }
  }

  const total = visibleDocuments.length;
  const startIndex = (safePage - 1) * safeLimit;
  const documents = visibleDocuments.slice(
    startIndex,
    startIndex + safeLimit
  );

  return {
    documents,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
      hasNextPage: startIndex + safeLimit < total,
      hasPreviousPage: safePage > 1,
    },
  };
};

export const getDocumentVersionHistory = async (
  documentId: string,
  userId: string,
  role: UserRole
) => {
  const document = await getVisibleDocument(documentId, userId, role);

  const versions = await DocumentVersion.find({ document: document._id })
    .populate("uploadedBy", "name email")
    .sort({ versionNumber: -1 })
    .select(
      "versionNumber originalName mimeType size checksum uploadedBy createdAt"
    )
    .lean();

  return {
    documentId: document._id,
    documentName: document.name,
    currentVersion: document.currentVersion,
    totalVersions: versions.length,
    versions,
  };
};

export const getDocumentVersionForDownload = async (
  documentId: string,
  userId: string,
  role: UserRole,
  versionNumber?: number
) => {
  const document = await getVisibleDocument(documentId, userId, role);

  const selectedVersion = versionNumber ?? document.currentVersion;

  if (!Number.isInteger(selectedVersion) || selectedVersion < 1) {
    throw new ApiError(400, "Invalid version number");
  }

  const version = await DocumentVersion.findOne({
    document: document._id,
    versionNumber: selectedVersion,
  });

  if (!version) {
    throw new ApiError(404, "Document version not found");
  }

  return {
    document,
    version,
  };
};
