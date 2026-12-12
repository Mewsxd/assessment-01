
export type UserRole = "admin" | "editor" | "viewer";
export type AccessLevel = "view" | "edit";

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface DocumentGrant {
  userId: User | string;
  access: AccessLevel;
  grantedAt: string;
  grantedBy?: User | string;
}

export interface GroupGrant {
  groupId: Group | string;
  access: AccessLevel;
  grantedAt: string;
}

export interface DocumentItem {
  _id: string;
  name: string;
  originalName: string;
  mimeType: string;
  extension: string;
  size: number;
  owner: User | string;
  currentVersion: number;
  versionCount: number;
  isDeleted: boolean;
  updatedAt: string;
  createdAt: string;
  directGrants?: DocumentGrant[];
  groupGrants?: GroupGrant[];
  permissions?: {
  canView: boolean;
  canEdit: boolean;
  canShare: boolean;
  canDelete: boolean;
};
}

export interface DocumentListResponse {
  documents: DocumentItem[];
  total: number;
  page: number;
  limit: number;
}

export interface DocumentVersion {
  _id: string;
  versionNumber: number;
  originalName: string;
  mimeType: string;
  size: number;
  checksum: string;
  uploadedBy: User | string;
  createdAt: string;
}

export interface Group {
  _id: string;
  name: string;
  description?: string;
  members: User[];
  createdBy?: User;
  createdAt: string;
}

export interface TrashDocument {
  _id: string;
  name: string;
  originalName: string;
  owner: User | string;
  deletedAt: string;
  deletedBy: User | string;
  purgeAt: string;
  canRestore: boolean;
  canPermanentlyDelete: boolean;
  size?: number;
  versionCount?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}
