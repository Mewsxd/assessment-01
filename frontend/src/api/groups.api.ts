import api from "./client";
import type { Group } from "../types";

export const getGroupsApi = async (): Promise<Group[]> => {
  const response = await api.get("/groups");
  return response.data.data;
};

export const getGroupApi = async (groupId: string) => {
  const response = await api.get(`/groups/${groupId}`);
  return response.data.data;
};

export const createGroupApi = async (data: {
  name: string;
  description?: string;
}) => {
  const response = await api.post("/groups", data);
  return response.data.data;
};

export const updateGroupApi = async (
  groupId: string,
  data: { name?: string; description?: string }
) => {
  const response = await api.patch(`/groups/${groupId}`, data);
  return response.data.data;
};

export const addGroupMemberApi = async (
  groupId: string,
  userId: string
) => {
  const response = await api.post(`/groups/${groupId}/members`, {
    userId,
  });
  return response.data.data;
};

export const removeGroupMemberApi = async (
  groupId: string,
  userId: string
) => {
  const response = await api.delete(
    `/groups/${groupId}/members/${userId}`
  );
  return response.data.data;
};

export const deleteGroupApi = async (groupId: string) => {
  const response = await api.delete(`/groups/${groupId}`);
  return response.data;
};