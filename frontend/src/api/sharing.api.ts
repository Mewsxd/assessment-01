
import api from "./client";
import type { AccessLevel } from "../types";

export interface ShareUser {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "editor" | "viewer";
}

export const getUsersApi = async (role?: string): Promise<ShareUser[]> => {
  const response = await api.get("/users", {
    params: role ? { role } : {},
  });

  return response.data.users ?? [];
};

export const getSharesApi = async (documentId: string) => {
  const response = await api.get(`/sharing/${documentId}`);

  return response.data.data ?? response.data;
};

export const shareWithUserApi = async (
  documentId: string,
  userId: string,
  access: AccessLevel
) => {
  const response = await api.post(`/sharing/${documentId}/users`, {
    userId,
    access,
  });

  return response.data;
};

export const revokeUserApi = async (
  documentId: string,
  userId: string
) => {
  const response = await api.delete(
    `/sharing/${documentId}/users/${userId}`
  );

  return response.data;
};

export const shareWithGroupApi = async (
  documentId: string,
  groupId: string,
  access: AccessLevel
) => {
  const response = await api.post(`/sharing/${documentId}/groups`, {
    groupId,
    access,
  });

  return response.data;
};

export const revokeGroupApi = async (
  documentId: string,
  groupId: string
) => {
  const response = await api.delete(
    `/sharing/${documentId}/groups/${groupId}`
  );

  return response.data;
};
