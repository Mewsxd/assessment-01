
import { useEffect, useState } from "react";
import {
  Search, Upload, Download, Share2, History,
  Trash2, FileText, FileSpreadsheet, File,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import UploadModal from "../components/documents/UploadModal";
import ShareModal from "../components/documents/ShareModal";
import VersionModal from "../components/documents/VersionModal";
import { downloadDocumentApi } from "../api/documents.api";
import { getApiError } from "../api/client";
import { formatDate, formatFileSize } from "../utils/format";
import type { DocumentItem } from "../types";

const fileIcon = (extension: string) => {
  if (extension?.includes("csv")) return FileSpreadsheet;
  if (extension?.includes("pdf") || extension?.includes(".txt")) return FileText;
  return File;
};

export default function Documents() {
  const { documents, refreshDocuments, loadingDocuments, moveToTrash } = useApp();
  const { user } = useAuth();

  const [search, setSearch] = useState("");
  const [fileType, setFileType] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [shareDocument, setShareDocument] = useState<string | null>(null);
  const [versionDocument, setVersionDocument] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    refreshDocuments({ search, fileType }).catch((err) =>
      setError(getApiError(err, "Could not load documents"))
    );
  }, [search, fileType, refreshDocuments]);

  const download = async (doc: DocumentItem) => {
  setBusyId(doc._id);

  try {
    const blob = await downloadDocumentApi(doc._id);
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement("a");

    link.href = url;
    link.download = doc.originalName;
    link.click();

    URL.revokeObjectURL(url);
  } catch (err) {
    setError(getApiError(err, "Download failed"));
  } finally {
    setBusyId(null);
  }
};

  const canEdit = user?.role !== "viewer";

  const handleTrash = async (documentId: string) => {
    if (!window.confirm("Move this document to trash?")) return;

    try {
      await moveToTrash(documentId);
    } catch (err) {
      setError(getApiError(err, "Could not delete document"));
    }
  };

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">All documents</h2>
          <p className="mt-1 text-sm text-slate-500">Browse and manage your accessible files.</p>
        </div>
        {canEdit && (
          <button onClick={() => setUploadOpen(true)} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            <Upload size={17} /> Upload document
          </button>
        )}
      </div>

      <div className="mb-5 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex min-w-60 flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3">
          <Search size={17} className="text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search documents..." className="w-full py-2.5 text-sm outline-none" />
        </div>
        <select value={fileType} onChange={(e) => setFileType(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600">
          <option value="">All file types</option>
          <option value="pdf">PDF</option>
          <option value="csv">CSV</option>
          <option value="txt">TXT</option>
        </select>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="grid grid-cols-[minmax(0,1fr)_130px_130px_150px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <span>Document</span><span>Size</span><span>Updated</span><span className="text-right">Actions</span>
        </div>

        {loadingDocuments ? (
          <p className="p-10 text-center text-sm text-slate-500">Loading documents...</p>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={30} className="mx-auto mb-3 text-slate-300" />
            <p className="font-semibold text-slate-800">No documents found</p>
            <p className="mt-1 text-sm text-slate-500">Try another search or upload a document.</p>
          </div>
        ) : (
          documents.map((doc) => {
            const Icon = fileIcon(doc.extension);
            return (
              <div key={doc._id} className="grid grid-cols-[minmax(0,1fr)_130px_130px_150px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 hover:bg-slate-50/70">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600"><Icon size={19} /></div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{doc.name}</p>
                    <p className="text-xs text-slate-400">Version {doc.currentVersion} · {doc.extension}</p>
                  </div>
                </div>
                <span className="text-sm text-slate-500">{formatFileSize(doc.size)}</span>
                <span className="text-sm text-slate-500">{formatDate(doc.updatedAt)}</span>
                <div className="flex justify-end gap-1">
                  <button title="Download" disabled={busyId === doc._id} onClick={() => download(doc)} className="rounded-md p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><Download size={16} /></button>
                  <button title="Version history" onClick={() => setVersionDocument(doc._id)} className="rounded-md p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><History size={16} /></button>
                  {/* <button title="Sharing" onClick={() => setShareDocument(doc._id)} className="rounded-md p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><Share2 size={16} /></button> */}
                  {doc.permissions?.canShare && (
                        <button
                            title="Sharing"
                            onClick={() => setShareDocument(doc._id)}
                            className="rounded-md p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                            <Share2 size={16} />
                        </button>
                        )}
                  {canEdit && (
                    <button title="Move to trash" onClick={() => handleTrash(doc._id)} className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {uploadOpen && <UploadModal onClose={() => setUploadOpen(false)} onUploaded={() => refreshDocuments({ search, fileType })} />}
      {shareDocument && <ShareModal documentId={shareDocument} onClose={() => setShareDocument(null)} />}
      {versionDocument && <VersionModal documentId={versionDocument} onClose={() => setVersionDocument(null)} />}
    </div>
  );
}
