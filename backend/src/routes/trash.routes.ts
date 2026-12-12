
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  moveToTrashController,
  listTrashController,
  restoreDocumentController,
  permanentlyDeleteController,
} from "../controllers/trash/trash.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", listTrashController);
router.delete("/:documentId", moveToTrashController);
router.post("/:documentId/restore", restoreDocumentController);
router.delete("/:documentId/permanent", permanentlyDeleteController);

export default router;
