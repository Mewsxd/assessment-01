
import mongoose from "mongoose";
import Group from "../../models/groups/Group.js";
import User, { UserRole } from "../../models/User.js";
import { ApiError } from "../../utils/ApiError.js";
import DocumentModel from "../../models/documents/Document.js";

const validateId = (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid ID");
  }
};

const requireAdmin = (role: UserRole) => {
  if (role !== UserRole.ADMIN) {
    throw new ApiError(403, "Only administrators can manage groups");
  }
};

export const createGroup = async ({
  name,
  description,
  actorId,
  actorRole,
}: {
  name: string;
  description?: string;
  actorId: string;
  actorRole: UserRole;
}) => {
  requireAdmin(actorRole);

  const normalizedName = name?.trim();

  if (!normalizedName) {
    throw new ApiError(400, "Group name is required");
  }

  if (normalizedName.length > 100) {
    throw new ApiError(400, "Group name cannot exceed 100 characters");
  }

  const existing = await Group.findOne({
    name: { $regex: `^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
  });

  if (existing) {
    throw new ApiError(409, "A group with this name already exists");
  }

  const group = await Group.create({
    name: normalizedName,
    description: description?.trim() || "",
    members: [],
    createdBy: new mongoose.Types.ObjectId(actorId),
  });

  return group;
};

export const listGroups = async (role: UserRole) => {
  requireAdmin(role);

  return Group.find()
    .populate("members", "name email role")
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 });
};

export const getGroup = async (groupId: string, role: UserRole) => {
  requireAdmin(role);
  validateId(groupId);

  const group = await Group.findById(groupId)
    .populate("members", "name email role")
    .populate("createdBy", "name email");

  if (!group) throw new ApiError(404, "Group not found");

  return group;
};

export const updateGroup = async ({
  groupId,
  name,
  description,
  actorRole,
}: {
  groupId: string;
  name?: string;
  description?: string;
  actorRole: UserRole;
}) => {
  requireAdmin(actorRole);
  validateId(groupId);

  const group = await Group.findById(groupId);
  if (!group) throw new ApiError(404, "Group not found");

  if (name !== undefined) {
    const normalizedName = name.trim();

    if (!normalizedName || normalizedName.length > 100) {
      throw new ApiError(400, "Group name must be between 1 and 100 characters");
    }

    const duplicate = await Group.findOne({
      _id: { $ne: groupId },
      name: { $regex: `^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    });

    if (duplicate) {
      throw new ApiError(409, "A group with this name already exists");
    }

    group.name = normalizedName;
  }

  if (description !== undefined) {
    group.description = description.trim();
  }

  await group.save();
  return group;
};

export const addGroupMember = async ({
  groupId,
  userId,
  actorRole,
}: {
  groupId: string;
  userId: string;
  actorRole: UserRole;
}) => {
  requireAdmin(actorRole);
  validateId(groupId);
  validateId(userId);

  const [group, user] = await Promise.all([
    Group.findById(groupId),
    User.findById(userId),
  ]);

  if (!group) throw new ApiError(404, "Group not found");
  if (!user || !user.isActive) throw new ApiError(404, "Active user not found");

  const alreadyMember = group.members.some(
    (member: any) => member.toString() === userId
  );

  if (alreadyMember) {
    throw new ApiError(409, "User is already a group member");
  }

  group.members.push(new mongoose.Types.ObjectId(userId));
  await group.save();

  return {
    message: "Member added successfully",
    groupId,
    user: { id: user._id, name: user.name, email: user.email },
  };
};

export const removeGroupMember = async ({
  groupId,
  userId,
  actorRole,
}: {
  groupId: string;
  userId: string;
  actorRole: UserRole;
}) => {
  requireAdmin(actorRole);
  validateId(groupId);
  validateId(userId);

  const group = await Group.findById(groupId);
  if (!group) throw new ApiError(404, "Group not found");

  const previousLength = group.members.length;

  group.members = group.members.filter(
    (member: any) => member.toString() !== userId
  ) as any;

  if (group.members.length === previousLength) {
    throw new ApiError(404, "User is not a member of this group");
  }

  await group.save();

  return { message: "Member removed successfully" };
};

export const deleteGroup = async ({
  groupId,
  actorRole,
}: {
  groupId: string;
  actorRole: UserRole;
}) => {
  requireAdmin(actorRole);
  validateId(groupId);

  const group = await Group.findById(groupId);
  if (!group) throw new ApiError(404, "Group not found");

  // Remove this group's grants from every document before deleting it.
//   const DocumentModel = (await import("../../models/documents/Document.js")).default;

  await DocumentModel.updateMany(
  { "groupGrants.groupId": group._id },
  {
    $pull: {
      groupGrants: {
        groupId: group._id,
      },
    },
  } as any
);

  await group.deleteOne();

  return { message: "Group deleted successfully" };
};
