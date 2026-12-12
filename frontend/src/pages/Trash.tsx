
import { useEffect, useState } from "react";
import { Trash2, RotateCcw, FileText, AlertTriangle } from "lucide-react";
import { getTrashApi, restoreDocumentApi, permanentlyDeleteApi } from "../api/trash.api";
import { getApiError } from "../api/client";
import type { TrashDocument } from "../types";
import { formatDate } from "../utils/format";

export default function Trash() {
  const [documents, setDocuments] = useState<TrashDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      setDocuments(await getTrashApi());
    } catch (err) {
      setError(getApiError(err, "Could not load trash"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const restore = async (id: string) => {
    setBusyId(id);
    setError("");
    try {
      await restoreDocumentApi(id);
      setDocuments((current) => current.filter((doc) => doc._id !== id));
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const permanentlyDelete = async (id: string) => {
    if (!window.confirm("Permanently delete this document and all its versions? This cannot be undone.")) return;

    setBusyId(id);
    setError("");
    try {
      await permanentlyDeleteApi(id);
      setDocuments((current) => current.filter((doc) => doc._id !== id));
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="mb-7">
        <h2 className="text-2xl font-bold text-slate-900">Trash</h2>
        <p className="mt-1 text-sm text-slate-500">Deleted documents are automatically scheduled for removal after seven days.</p>
      </div>

      <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <AlertTriangle size={18} className="mt-0.5 text-amber-600" />
        <p className="text-sm text-amber-800">Only the document owner and administrators can restore or permanently delete a document. Previous collaborators can see its trash metadata.</p>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500">Loading trash...</p>
        ) : documents.length ? documents.map((doc) => (
          <div key={doc._id} className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
            <div className="flex min-w-0 items-center gap-3">
              <div className="rounded-lg bg-red-50 p-2.5 text-red-500"><FileText size={19} /></div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">{doc.name}</p>
                <p className="mt-1 text-xs text-slate-500">Deleted {formatDate(doc.deletedAt)} · Purge date {formatDate(doc.purgeAt)}</p>
                <p className="text-xs text-slate-400">Deleted by {typeof doc.deletedBy === "object" ? doc.deletedBy.name : "a user"}</p>
              </div>
            </div>

            <div className="flex gap-2">
              {doc.canRestore && (
                <button disabled={busyId === doc._id} onClick={() => restore(doc._id)} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                  <RotateCcw size={15} /> Restore
                </button>
              )}
              {doc.canPermanentlyDelete && (
                <button disabled={busyId === doc._id} onClick={() => permanentlyDelete(doc._id)} className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
                  <Trash2 size={15} /> Delete forever
                </button>
              )}
            </div>
          </div>
        )) : (
          <div className="p-12 text-center">
            <Trash2 size={28} className="mx-auto mb-3 text-slate-300" />
            <p className="font-semibold text-slate-800">Trash is empty</p>
            <p className="mt-1 text-sm text-slate-500">Deleted documents will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
