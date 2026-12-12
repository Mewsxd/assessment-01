
import { useEffect, useState } from "react";
import { RotateCcw, Trash2, FileText, Loader2 } from "lucide-react";

interface TrashedDocument {
  _id: string;
  filename: string;
  mimetype: string;
  size: number;
  deletedAt: string;
  deletedBy?: {
    name: string;
  };
}

export default function Trash() {
  const [documents, setDocuments] = useState<TrashedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // API integration comes next.
    setLoading(false);
  }, []);

  const formatSize = (bytes: number) => {
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Trash</h1>
        <p className="mt-1 text-sm text-slate-500">
          Deleted documents are automatically removed after 7 days.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {documents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 py-16 text-center">
          <Trash2 className="mx-auto mb-3 text-slate-400" size={32} />
          <h3 className="font-semibold text-slate-800">Trash is empty</h3>
          <p className="mt-1 text-sm text-slate-500">
            Deleted documents will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {documents.map((doc) => (
            <div
              key={doc._id}
              className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-4 last:border-0"
            >
              <div className="flex items-center gap-3">
                <FileText className="text-slate-400" size={22} />
                <div>
                  <p className="font-medium text-slate-800">
                    {doc.filename}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatSize(doc.size)} · Deleted by{" "}
                    {doc.deletedBy?.name ?? "Unknown"} ·{" "}
                    {new Date(doc.deletedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                  onClick={() => {}}
                >
                  <RotateCcw size={15} />
                  Restore
                </button>

                <button
                  className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
                  onClick={() => {}}
                >
                  <Trash2 size={15} />
                  Delete permanently
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
