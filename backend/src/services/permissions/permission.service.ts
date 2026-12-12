
import { Types } from "mongoose";
import DocumentModel, {
  AccessLevel,
  IDocument,
} from "../../models/documents/Document";
import Group from "../../models/groups/Group";
import { UserRole } from "../../models/User";
import { ApiError } from "../../utils/ApiError";

export interface DocumentAccess {
  canView: boolean;
  canEdit: boolean;
  canShare: boolean;
  canDelete: boolean;
  canRestore: boolean;
  canPermanentlyDelete: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isTrashed: boolean;
  canSeeTrashMetadata: boolean;
}

const objectId = (id: string | Types.ObjectId) =>
  id instanceof Types.ObjectId ? id : new Types.ObjectId(id);

export const getDocumentAccess = async (
  document: IDocument,
  userId: string,
  role: UserRole
): Promise<DocumentAccess> => {
  const isAdmin = role === UserRole.ADMIN;
  const isOwner = document.owner.toString() === userId;
  const isTrashed = document.isDeleted;

  const denied: DocumentAccess = {
    canView: false,
    canEdit: false,
    canShare: false,
    canDelete: false,
    canRestore: false,
    canPermanentlyDelete: false,
    isOwner,
    isAdmin,
    isTrashed,
    canSeeTrashMetadata: false,
  };

  // Admins have full oversight, including trashed documents.
  if (isAdmin) {
    return {
      ...denied,
      canView: true,
      canEdit: true,
      canShare: true,
      canDelete: !isTrashed,
      canRestore: isTrashed,
      canPermanentlyDelete: isTrashed,
      canSeeTrashMetadata: true,
    };
  }

  // The owner retains full control over their own document.
  if (isOwner) {
    return {
      ...denied,
      canView: true,
      canEdit: true,
      canShare: true,
      canDelete: !isTrashed,
      canRestore: isTrashed,
      canPermanentlyDelete: isTrashed,
      canSeeTrashMetadata: true,
    };
  }

  // Determine the user's direct grant.
  const directGrant = document.directGrants.find(
    grant => grant.userId.toString() === userId
  );

  // Determine the user's current group memberships.
  const memberships = await Group.find({
    members: objectId(userId),
  }).select("_id").lean();

  const groupIds = new Set(memberships.map(group => group._id.toString()));

  const hasGroupView = document.groupGrants.some(
    grant =>
      groupIds.has(grant.groupId.toString()) &&
      grant.access === AccessLevel.VIEW
  );

  const hasGroupEdit = document.groupGrants.some(
    grant =>
      groupIds.has(grant.groupId.toString()) &&
      grant.access === AccessLevel.EDIT
  );

  const hasView =
    directGrant?.access === AccessLevel.VIEW ||
    directGrant?.access === AccessLevel.EDIT ||
    hasGroupView ||
    hasGroupEdit;

  const hasEdit =
    directGrant?.access === AccessLevel.EDIT ||
    hasGroupEdit;

  // A Viewer can never edit, even if an invalid grant exists.
  const canEdit =
    role === UserRole.EDITOR && hasEdit;

  const canView =
    (role === UserRole.EDITOR || role === UserRole.VIEWER) && hasView;

  // Trashed documents are not available to ordinary collaborators.
  // They can see only the name and deletion information.
  if (isTrashed) {
    return {
      ...denied,
      canSeeTrashMetadata: hasView,
    };
  }

  return {
  ...denied,
  canView,
  canEdit,
  canShare: role === UserRole.EDITOR && hasView,
  canDelete: false,
  canSeeTrashMetadata: false,
};
};


export const requireDocumentAccess = async (
  documentId: string,
  userId: string,
  role: UserRole,
  action:
    | "view"
    | "edit"
    | "share"
    | "delete"
    | "restore"
    | "permanentDelete"
): Promise<{ document: IDocument; access: DocumentAccess }> => {
  if (!Types.ObjectId.isValid(documentId)) {
    throw new ApiError(404, "Document not found");
  }

  const document = await DocumentModel.findById(documentId);

  if (!document) {
    throw new ApiError(404, "Document not found");
  }

  const access = await getDocumentAccess(document, userId, role);

  const allowed = {
    view: access.canView,
    edit: access.canEdit,
    share: access.canShare,
    delete: access.canDelete,
    restore: access.canRestore,
    permanentDelete: access.canPermanentlyDelete,
  }[action];

  if (!allowed) {
    throw new ApiError(403, "You are not authorized to perform this action");
  }

  return { document, access };
};
