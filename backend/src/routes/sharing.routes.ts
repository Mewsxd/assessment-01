
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  shareUserController,
  revokeUserController,
  shareGroupController,
  revokeGroupController,
  getSharesController,
} from "../controllers/sharing/sharing.controller.js";

const router = Router();

router.use(authenticate);

router.get("/:documentId", getSharesController);

router.post("/:documentId/users", shareUserController);
router.delete("/:documentId/users/:userId", revokeUserController);

router.post("/:documentId/groups", shareGroupController);
router.delete("/:documentId/groups/:groupId", revokeGroupController);

export default router;
