
import { Request, Response, NextFunction } from "express";
import { ApiError } from "../../utils/ApiError.js";
import {
  moveDocumentToTrash,
  listTrash,
  restoreDocument,
  permanentlyDeleteDocument,
} from "../../services/trash/trash.service.js";

const actor = (req: Request) => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  return {
    userId: req.user.id,
    role: req.user.role,
  };
};

const documentId = (req: Request) => {
  const id = req.params.documentId;

  if (!id || Array.isArray(id)) {
    throw new ApiError(400, "Invalid document ID");
  }

  return id;
};

export const moveToTrashController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { userId, role } = actor(req);

    const result = await moveDocumentToTrash({
      documentId: documentId(req),
      userId,
      role,
    });

    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
};

export const listTrashController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { userId, role } = actor(req);
    const documents = await listTrash({ userId, role });

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents,
    });
  } catch (error) { next(error); }
};

export const restoreDocumentController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { userId, role } = actor(req);

    const result = await restoreDocument({
      documentId: documentId(req),
      userId,
      role,
    });

    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
};

export const permanentlyDeleteController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { userId, role } = actor(req);

    const result = await permanentlyDeleteDocument({
      documentId: documentId(req),
      userId,
      role,
    });

    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
};
