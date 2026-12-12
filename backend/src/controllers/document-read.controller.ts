
import { Request, Response, NextFunction } from "express";
import {
  listDocuments,
  getDocumentVersionHistory,
  getDocumentVersionForDownload,
} from "../services/documents/document-read.service";
import { ApiError } from "../utils/ApiError";

export const listDocumentsController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1
    ) {
      throw new ApiError(400, "Page and limit must be positive integers");
    }

    const result = await listDocuments({
      userId: req.user.id,
      role: req.user.role,
      search: typeof req.query.search === "string" ? req.query.search : "",
      fileType:
        typeof req.query.fileType === "string" ? req.query.fileType : "",
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getDocumentVersionHistoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const { documentId } = req.params;

    if (!documentId || Array.isArray(documentId)) {
      throw new ApiError(400, "Invalid document ID");
    }

    const result = await getDocumentVersionHistory(
      documentId,
      req.user.id,
      req.user.role
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const sendVersionDownload = async (
  req: Request,
  res: Response,
  next: NextFunction,
  versionNumber?: number
): Promise<void> => {
  try {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const { documentId } = req.params;

    if (!documentId || Array.isArray(documentId)) {
      throw new ApiError(400, "Invalid document ID");
    }

    const result = await getDocumentVersionForDownload(
      documentId,
      req.user.id,
      req.user.role,
      versionNumber
    );

    res.download(
      result.version.storagePath,
      result.version.originalName,
      (error) => {
        if (error) {
          // If the response has already started, Express cannot send
          // another JSON error response.
          if (!res.headersSent) {
            next(new ApiError(404, "File could not be downloaded"));
          }
        }
      }
    );
  } catch (error) {
    next(error);
  }
};

export const downloadCurrentDocumentController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await sendVersionDownload(req, res, next);
};

export const downloadDocumentVersionController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { versionNumber } = req.params;

  if (
    !versionNumber ||
    Array.isArray(versionNumber) ||
    !/^[1-9]\d*$/.test(versionNumber)
  ) {
    next(new ApiError(400, "Invalid version number"));
    return;
  }

  await sendVersionDownload(req, res, next, Number(versionNumber));
};
