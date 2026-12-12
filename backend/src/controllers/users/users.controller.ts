
import { Request, Response, NextFunction } from "express";
import User, { UserRole } from "../../models/User.js";
import { ApiError } from "../../utils/ApiError.js";

export const getUsersController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    if (
      req.user.role !== UserRole.ADMIN &&
      req.user.role !== UserRole.EDITOR
    ) {
      throw new ApiError(403, "You cannot view the user directory");
    }

    const requestedRole =
      typeof req.query.role === "string"
        ? req.query.role.toLowerCase()
        : undefined;

    const allowedRoles = [
      UserRole.ADMIN,
      UserRole.EDITOR,
      UserRole.VIEWER,
    ];

    if (
      requestedRole &&
      !allowedRoles.includes(requestedRole as UserRole)
    ) {
      throw new ApiError(400, "Invalid user role");
    }

    const filter: Record<string, unknown> = {
      isActive: true,
      _id: { $ne: req.user.id },
    };

    if (requestedRole) {
      filter.role = requestedRole;
    }

    const users = await User.find(filter)
      .select("_id name email role")
      .sort({ name: 1 })
      .lean();

    res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    next(error);
  }
};
