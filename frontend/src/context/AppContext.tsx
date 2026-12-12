
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  getDocumentsApi,
  uploadDocumentApi,
  deleteDocumentApi,
} from "../api/documents.api";
import { getGroupsApi } from "../api/groups.api";
import type { DocumentItem, Group } from "../types";

interface AppContextType {
  documents: DocumentItem[];
  groups: Group[];
  loadingDocuments: boolean;
  refreshDocuments: (params?: {
    search?: string;
    fileType?: string;
  }) => Promise<void>;
  refreshGroups: () => Promise<void>;
  uploadDocument: (file: File) => Promise<void>;
  moveToTrash: (documentId: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);

  const refreshDocuments = useCallback(async (params?: {
  search?: string;
  fileType?: string;
}) => {
  setLoadingDocuments(true);

  try {
    const result = await getDocumentsApi(params);

    console.log("Fetched documents:", result.documents);

    setDocuments(result.documents ?? []);
  } catch (error) {
    console.error("Failed to fetch documents:", error);
  } finally {
    setLoadingDocuments(false);
  }
}, []);

  const refreshGroups = useCallback(async () => {
    const result = await getGroupsApi();
    setGroups(result);
  }, []);

  const uploadDocument = async (file: File) => {
    await uploadDocumentApi(file);
    console.log("Hi")
    await refreshDocuments();
  };

  const moveToTrash = async (documentId: string) => {
    await deleteDocumentApi(documentId);
    setDocuments((current) =>
      current.filter((document) => document._id !== documentId)
    );
  };

  return (
    <AppContext.Provider
      value={{
        documents,
        groups,
        loadingDocuments,
        refreshDocuments,
        refreshGroups,
        uploadDocument,
        moveToTrash,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useApp must be used inside AppProvider");
  }

  return context;
}
