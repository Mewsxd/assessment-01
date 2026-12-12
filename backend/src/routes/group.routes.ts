
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  createGroupController,
  listGroupsController,
  getGroupController,
  updateGroupController,
  addGroupMemberController,
  removeGroupMemberController,
  deleteGroupController,
} from "../controllers/groups/group.controller.js";

const router = Router();

router.use(authenticate);

router.post("/", createGroupController);
router.get("/", listGroupsController);
router.get("/:groupId", getGroupController);
router.patch("/:groupId", updateGroupController);
router.post("/:groupId/members", addGroupMemberController);
router.delete("/:groupId/members/:userId", removeGroupMemberController);
router.delete("/:groupId", deleteGroupController);

export default router;
