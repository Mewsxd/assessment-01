
import { Request, Response, NextFunction } from "express";
import { AccessLevel } from "../../models/documents/Document.js";
import {
  shareWithUser,
  revokeUserAccess,
  shareWithGroup,
  revokeGroupAccess,
  getDocumentShares,
} from "../../services/sharing/sharing.service.js";
import { ApiError } from "../../utils/ApiError.js";

const getActor = (req: Request) => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  return {
    actorId: req.user.id,
    actorRole: req.user.role,
  };
};

const getDocumentId = (req: Request): string => {
  const id = req.params.documentId;
  if (!id || Array.isArray(id)) {
    throw new ApiError(400, "Invalid document ID");
  }
  return id;
};

const getTargetId = (req: Request, param: string): string => {
  const id = req.params[param];
  if (!id || Array.isArray(id)) {
    throw new ApiError(400, `Invalid ${param}`);
  }
  return id;
};

export const shareUserController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { actorId, actorRole } = getActor(req);
    const { userId, access } = req.body;

    if (!userId || !Object.values(AccessLevel).includes(access)) {
      throw new ApiError(400, "userId and a valid access level are required");
    }

    const result = await shareWithUser({
      documentId: getDocumentId(req),
      actorId,
      actorRole,
      targetId: userId,
      access,
    });

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const revokeUserController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { actorId, actorRole } = getActor(req);

    const result = await revokeUserAccess({
      documentId: getDocumentId(req),
      actorId,
      actorRole,
      targetId: getTargetId(req, "userId"),
    });

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const shareGroupController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { actorId, actorRole } = getActor(req);
    const { groupId, access } = req.body;

    if (!groupId || !Object.values(AccessLevel).includes(access)) {
      throw new ApiError(400, "groupId and a valid access level are required");
    }

    const result = await shareWithGroup({
      documentId: getDocumentId(req),
      actorId,
      actorRole,
      targetId: groupId,
      access,
    });

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const revokeGroupController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { actorId, actorRole } = getActor(req);

    const result = await revokeGroupAccess({
      documentId: getDocumentId(req),
      actorId,
      actorRole,
      targetId: getTargetId(req, "groupId"),
    });

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getSharesController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { actorId, actorRole } = getActor(req);

    const result = await getDocumentShares({
      documentId: getDocumentId(req),
      actorId,
      actorRole,
    });

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
