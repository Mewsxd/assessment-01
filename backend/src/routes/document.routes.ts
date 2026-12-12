
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { uploadDocument } from "../middlewares/uploads/multer.middleware";

import {
  uploadDocumentController,
  uploadNewVersionController,
} from "../controllers/document.controller";

import {
  listDocumentsController,
  downloadCurrentDocumentController,
  getDocumentVersionHistoryController,
  downloadDocumentVersionController,
} from "../controllers/document-read.controller";

const router = Router();

// Listing, search and filtering
router.get("/", authenticate, listDocumentsController);

// Download the current version
router.get(
  "/:documentId/download",
  authenticate,
  downloadCurrentDocumentController
);

// Version history
router.get(
  "/:documentId/versions",
  authenticate,
  getDocumentVersionHistoryController
);

// Download a particular version
router.get(
  "/:documentId/versions/:versionNumber/download",
  authenticate,
  downloadDocumentVersionController
);

// Existing upload endpoints
router.post("/upload", authenticate, uploadDocument, uploadDocumentController);

router.post(
  "/:documentId/versions",
  authenticate,
  uploadDocument,
  uploadNewVersionController
);

export default router;
