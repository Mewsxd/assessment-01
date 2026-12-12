
import { Request, Response, NextFunction } from "express";
import {
  createDocument,
  uploadNewVersion,
} from "../services/documents.service";
import { ApiError } from "../utils/ApiError";

export const uploadDocumentController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    if (!req.file) {
      throw new ApiError(400, "Please select a file to upload");
    }

    const result = await createDocument({
      file: req.file,
      userId: req.user.id,
      role: req.user.role,
    });

    res.status(201).json({
      success: true,
      message: "Document uploaded successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const uploadNewVersionController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    if (!req.file) {
      throw new ApiError(400, "Please select a file to upload");
    }

    const documentId = req.params.documentId;

    if (!documentId || Array.isArray(documentId)) {
      throw new ApiError(400, "Invalid document ID");
    }

    const result = await uploadNewVersion({
      file: req.file,
      documentId,
      userId: req.user.id,
      role: req.user.role,
    });

    res.status(201).json({
      success: true,
      message: "New document version uploaded successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};