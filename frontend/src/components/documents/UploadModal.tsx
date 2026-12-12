
import { useState } from "react";
import { Upload, X, FileText } from "lucide-react";
import { uploadDocumentApi } from "../../api/documents.api";
import { getApiError } from "../../api/client";
import { formatFileSize } from "../../utils/format";

interface Props {
  onClose: () => void;
  onUploaded: () => Promise<void>;
}

export default function UploadModal({ onClose, onUploaded }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File cannot exceed 5 MB");
      return;
    }

    setBusy(true);
    setError("");

    try {
      await uploadDocumentApi(file);
      await onUploaded();
      onClose();
    } catch (err) {
      setError(getApiError(err, "Upload failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Upload document
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              PDF, CSV or TXT · Maximum 5 MB
            </p>
          </div>
          <button onClick={onClose} aria-label="Close">
            <X className="text-slate-400" />
          </button>
        </div>

        <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center hover:border-indigo-400">
          <div className="mb-3 rounded-full bg-indigo-100 p-3 text-indigo-700">
            <Upload size={23} />
          </div>
          <span className="font-semibold text-slate-800">
            Choose a file
          </span>
          <span className="mt-1 text-xs text-slate-500">
            Select a document from your computer
          </span>
          <input
            type="file"
            accept=".pdf,.csv,.txt"
            className="hidden"
            onChange={(event) => {
              setFile(event.target.files?.[0] || null);
              setError("");
            }}
          />
        </label>

        {file && (
          <div className="mt-4 flex items-center gap-3 rounded-lg border border-slate-200 p-3">
            <FileText className="text-indigo-600" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                {file.name}
              </p>
              <p className="text-xs text-slate-500">
                {formatFileSize(file.size)}
              </p>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-3 text-sm text-red-600">{error}</p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700"
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={!file || busy}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {busy ? "Uploading..." : "Upload document"}
          </button>
        </div>
      </div>
    </div>
  );
}
