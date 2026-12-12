
import api from "./client";
import type {
  ApiResponse,
  DocumentItem,
  DocumentVersion,
} from "../types";

export const getDocumentsApi = async (params?: {
  search?: string;
  fileType?: string;
  page?: number;
  limit?: number;
}) => {
  const response = await api.get("/documents", { params });
  return response.data;
};

export const uploadDocumentApi = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post("/documents/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data;
};

export const uploadVersionApi = async (
  documentId: string,
  file: File
) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post(
    `/documents/${documentId}/versions`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );

  return response.data;
};

export const downloadDocumentApi = async (
  documentId: string,
  versionNumber?: number
) => {
  const url = versionNumber
    ? `/documents/${documentId}/versions/${versionNumber}/download`
    : `/documents/${documentId}/download`;

  const response = await api.get(url, { responseType: "blob" });
  return response.data as Blob;
};

export const getVersionsApi = async (
  documentId: string
): Promise<DocumentVersion[]> => {
  const response = await api.get(`/documents/${documentId}/versions`);
  return response.data.data.versions;
};

export const deleteDocumentApi = async (documentId: string) => {
  const response = await api.delete(`/trash/${documentId}`);
  return response.data;
};
