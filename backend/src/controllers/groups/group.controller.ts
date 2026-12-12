
import { Request, Response, NextFunction } from "express";
import { ApiError } from "../../utils/ApiError.js";
import {
  createGroup,
  listGroups,
  getGroup,
  updateGroup,
  addGroupMember,
  removeGroupMember,
  deleteGroup,
} from "../../services/groups/group.service.js";

const actor = (req: Request) => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  return {
    actorId: req.user.id,
    actorRole: req.user.role,
  };
};

const param = (req: Request, key: string) => {
  const value = req.params[key];
  if (!value || Array.isArray(value)) {
    throw new ApiError(400, `Invalid ${key}`);
  }
  return value;
};

export const createGroupController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { actorId, actorRole } = actor(req);
    const group = await createGroup({
      name: req.body.name,
      description: req.body.description,
      actorId,
      actorRole,
    });
    res.status(201).json({ success: true, data: group });
  } catch (error) { next(error); }
};

export const listGroupsController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { actorRole } = actor(req);
    const groups = await listGroups(actorRole);
    res.status(200).json({ success: true, data: groups });
  } catch (error) { next(error); }
};

export const getGroupController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { actorRole } = actor(req);
    const group = await getGroup(param(req, "groupId"), actorRole);
    res.status(200).json({ success: true, data: group });
  } catch (error) { next(error); }
};

export const updateGroupController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { actorRole } = actor(req);
    const group = await updateGroup({
      groupId: param(req, "groupId"),
      name: req.body.name,
      description: req.body.description,
      actorRole,
    });
    res.status(200).json({ success: true, data: group });
  } catch (error) { next(error); }
};

export const addGroupMemberController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { actorRole } = actor(req);
    const result = await addGroupMember({
      groupId: param(req, "groupId"),
      userId: req.body.userId,
      actorRole,
    });
    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
};

export const removeGroupMemberController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { actorRole } = actor(req);
    const result = await removeGroupMember({
      groupId: param(req, "groupId"),
      userId: param(req, "userId"),
      actorRole,
    });
    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
};

export const deleteGroupController = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { actorRole } = actor(req);
    const result = await deleteGroup({
      groupId: param(req, "groupId"),
      actorRole,
    });
    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
};
