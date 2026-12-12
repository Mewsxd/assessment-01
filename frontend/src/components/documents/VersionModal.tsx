
import { useEffect, useState } from "react";
import { X, Download, History } from "lucide-react";
import { getVersionsApi, downloadDocumentApi } from "../../api/documents.api";
import { getApiError } from "../../api/client";
import type { DocumentVersion } from "../../types";
import { formatDate, formatFileSize } from "../../utils/format";

export default function VersionModal({
  documentId,
  onClose,
}: {
  documentId: string;
  onClose: () => void;
}) {
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [error, setError] = useState("");
  const [busyVersion, setBusyVersion] = useState<number | null>(null);

  useEffect(() => {
    getVersionsApi(documentId)
      .then(setVersions)
      .catch((err) => setError(getApiError(err)));
  }, [documentId]);

  const download = async (version: number) => {
    setBusyVersion(version);
    setError("");

    try {
      const blob = await downloadDocumentApi(documentId, version);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `version-${version}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiError(err, "Download failed"));
    } finally {
      setBusyVersion(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <History className="text-indigo-600" />
            <div>
              <h3 className="font-bold text-slate-900">Version history</h3>
              <p className="text-xs text-slate-500">All uploaded versions</p>
            </div>
          </div>
          <button onClick={onClose}><X className="text-slate-400" /></button>
        </div>

        {versions.map((version) => (
          <div key={version._id} className="flex items-center justify-between border-b border-slate-100 py-4">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Version {version.versionNumber}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {formatDate(version.createdAt)} · {formatFileSize(version.size)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {typeof version.uploadedBy === "object"
                  ? version.uploadedBy.name
                  : "Uploaded by user"}
              </p>
            </div>
            <button
              onClick={() => download(version.versionNumber)}
              disabled={busyVersion === version.versionNumber}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download size={15} />
              {busyVersion === version.versionNumber ? "Downloading" : "Download"}
            </button>
          </div>
        ))}

        {!versions.length && !error && (
          <p className="py-8 text-center text-sm text-slate-500">No versions found.</p>
        )}

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
