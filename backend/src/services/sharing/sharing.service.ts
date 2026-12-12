
import mongoose from "mongoose";
import DocumentModel, {
  AccessLevel,
} from "../../models/documents/Document.js";
import User, { UserRole } from "../../models/User.js";
import Group from "../../models/groups/Group.js";
import { ApiError } from "../../utils/ApiError.js";
import { requireDocumentAccess } from "../permissions/permission.service.js";

type ShareInput = {
  documentId: string;
  actorId: string;
  actorRole: UserRole;
  targetId: string;
  access: AccessLevel;
};

const isValidId = (id: string): boolean =>
  mongoose.Types.ObjectId.isValid(id);

// const getDocumentForSharing = async (
//   documentId: string,
//   actorId: string,
//   actorRole: UserRole
// ) => {
//   if (!isValidId(documentId)) {
//     throw new ApiError(400, "Invalid document ID");
//   }

//   const document = await DocumentModel.findById(documentId);

//   if (!document || document.isDeleted) {
//     throw new ApiError(404, "Document not found");
//   }

//   const isAdmin = actorRole === UserRole.ADMIN;
//   const isOwner = document.owner.toString() === actorId;

//   if (!isAdmin && !isOwner) {
//     throw new ApiError(403, "You cannot manage sharing for this document");
//   }

//   if (actorRole === UserRole.VIEWER) {
//     throw new ApiError(403, "Viewers cannot share documents");
//   }

//   return document;
// };

const getDocumentForSharing = async (
  documentId: string,
  actorId: string,
  actorRole: UserRole
) => {
  const { document } = await requireDocumentAccess(
    documentId,
    actorId,
    actorRole,
    "share"
  );

  if (document.isDeleted) {
    throw new ApiError(400, "Cannot share a deleted document");
  }

  return document;
};

const validateSharePermission = (
  actorRole: UserRole,
  access: AccessLevel
) => {
  if (![AccessLevel.VIEW, AccessLevel.EDIT].includes(access)) {
    throw new ApiError(400, "Invalid access level");
  }

  if (
    actorRole === UserRole.EDITOR &&
    access === AccessLevel.EDIT
  ) {
    throw new ApiError(403, "Editors can only grant view access");
  }

  if (actorRole === UserRole.VIEWER) {
    throw new ApiError(403, "Viewers cannot share documents");
  }
};

export const shareWithUser = async ({
  documentId,
  actorId,
  actorRole,
  targetId,
  access,
}: ShareInput) => {
  if (!isValidId(targetId)) {
    throw new ApiError(400, "Invalid user ID");
  }

  validateSharePermission(actorRole, access);

  const [document, targetUser] = await Promise.all([
    getDocumentForSharing(documentId, actorId, actorRole),
    User.findById(targetId),
  ]);

  if (!targetUser || !targetUser.isActive) {
    throw new ApiError(404, "Active user not found");
  }
  if (
  targetUser.role === UserRole.VIEWER &&
  access === AccessLevel.EDIT
) {
  throw new ApiError(
    403,
    "Viewers can only receive view access"
  );
}

  // The owner already has access. Avoid creating a redundant grant.
  if (document.owner.toString() === targetId) {
    throw new ApiError(400, "The document owner already has access");
  }

  const existingGrant = document.directGrants.find(
    (grant: any) => grant.userId.toString() === targetId
  );

  if (existingGrant) {
    existingGrant.access = access;
    existingGrant.grantedBy = new mongoose.Types.ObjectId(actorId);
    existingGrant.grantedAt = new Date();
  } else {
    document.directGrants.push({
      userId: new mongoose.Types.ObjectId(targetId),
      access,
      grantedBy: new mongoose.Types.ObjectId(actorId),
      grantedAt: new Date(),
    } as any);
  }

  await document.save();

  return {
    message: "Document shared successfully",
    documentId: document._id,
    user: {
      id: targetUser._id,
      name: targetUser.name,
      email: targetUser.email,
    },
    access,
  };
};

export const revokeUserAccess = async ({
  documentId,
  actorId,
  actorRole,
  targetId,
}: Omit<ShareInput, "access">) => {
  if (!isValidId(targetId)) {
    throw new ApiError(400, "Invalid user ID");
  }

  const document = await getDocumentForSharing(
    documentId,
    actorId,
    actorRole
  );

  const previousLength = document.directGrants.length;

  document.directGrants = document.directGrants.filter(
    (grant: any) => grant.userId.toString() !== targetId
  ) as any;

  if (document.directGrants.length === previousLength) {
    throw new ApiError(404, "Direct access grant not found");
  }

  await document.save();

  return { message: "User access revoked successfully" };
};

export const shareWithGroup = async ({
  documentId,
  actorId,
  actorRole,
  targetId: groupId,
  access,
}: ShareInput) => {
  if (!isValidId(groupId)) {
    throw new ApiError(400, "Invalid group ID");
  }

  validateSharePermission(actorRole, access);

  const [document, group] = await Promise.all([
    getDocumentForSharing(documentId, actorId, actorRole),
    Group.findById(groupId),
  ]);

  if (!group) {
    throw new ApiError(404, "Group not found");
  }

  const existingGrant = document.groupGrants.find(
    (grant: any) => grant.groupId.toString() === groupId
  );

  if (existingGrant) {
    existingGrant.access = access;
    existingGrant.grantedBy = new mongoose.Types.ObjectId(actorId);
    existingGrant.grantedAt = new Date();
  } else {
    document.groupGrants.push({
      groupId: new mongoose.Types.ObjectId(groupId),
      access,
      grantedBy: new mongoose.Types.ObjectId(actorId),
      grantedAt: new Date(),
    } as any);
  }

  await document.save();

  return {
    message: "Document shared with group successfully",
    documentId: document._id,
    group: {
      id: group._id,
      name: group.name,
    },
    access,
  };
};

export const revokeGroupAccess = async ({
  documentId,
  actorId,
  actorRole,
  targetId: groupId,
}: Omit<ShareInput, "access">) => {
  if (!isValidId(groupId)) {
    throw new ApiError(400, "Invalid group ID");
  }

  const document = await getDocumentForSharing(
    documentId,
    actorId,
    actorRole
  );

  const previousLength = document.groupGrants.length;

  document.groupGrants = document.groupGrants.filter(
    (grant: any) => grant.groupId.toString() !== groupId
  ) as any;

  if (document.groupGrants.length === previousLength) {
    throw new ApiError(404, "Group access grant not found");
  }

  await document.save();

  return { message: "Group access revoked successfully" };
};

export const getDocumentShares = async ({
  documentId,
  actorId,
  actorRole,
}: {
  documentId: string;
  actorId: string;
  actorRole: UserRole;
}) => {
  const document = await getDocumentForSharing(
    documentId,
    actorId,
    actorRole
  );

  await document.populate([
    { path: "directGrants.userId", select: "name email role" },
    { path: "groupGrants.groupId", select: "name description" },
  ]);

  return {
    directGrants: document.directGrants,
    groupGrants: document.groupGrants,
  };
};
