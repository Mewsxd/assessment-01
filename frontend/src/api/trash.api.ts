
import api from "./client";
import type { TrashDocument } from "../types";

export const getTrashApi = async (): Promise<TrashDocument[]> => {
  const response = await api.get("/trash");
  return response.data.data;
};

export const restoreDocumentApi = async (documentId: string) => {
  const response = await api.post(`/trash/${documentId}/restore`);
  return response.data;
};

export const permanentlyDeleteApi = async (documentId: string) => {
  const response = await api.delete(`/trash/${documentId}/permanent`);
  return response.data;
};
