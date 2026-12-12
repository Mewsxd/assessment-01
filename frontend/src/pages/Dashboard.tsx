
import { useEffect } from "react";
import { Files, Users, HardDrive, Clock3, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { formatFileSize } from "../utils/format";

export default function Dashboard() {
  const { documents, groups, refreshDocuments, refreshGroups } = useApp();
  const { user } = useAuth();

  useEffect(() => {
    refreshDocuments();
    if (user?.role === "admin") refreshGroups();
  }, [refreshDocuments, refreshGroups, user?.role]);

  const totalSize = documents.reduce((sum, doc) => sum + doc.size, 0);
  const recent = [...documents]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const stats = [
    { label: "Accessible documents", value: documents.length, icon: Files, color: "bg-indigo-50 text-indigo-600" },
    { label: "Storage used", value: formatFileSize(totalSize), icon: HardDrive, color: "bg-emerald-50 text-emerald-600" },
    ...(user?.role === "admin" ? [{ label: "Groups", value: groups.length, icon: Users, color: "bg-amber-50 text-amber-600" }] : []),
  ];

  return (
    <div>
      <div className="mb-8">
        <p className="text-sm font-medium text-indigo-600">Welcome back</p>
        <h2 className="mt-1 text-3xl font-bold text-slate-900">{user?.name}</h2>
        <p className="mt-2 text-sm text-slate-500">Here's an overview of your secure document workspace.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">{stat.label}</span>
                <div className={`rounded-lg p-2.5 ${stat.color}`}><Icon size={19} /></div>
              </div>
              <p className="mt-4 text-3xl font-bold text-slate-900">{stat.value}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h3 className="font-bold text-slate-900">Recently updated</h3>
            <p className="mt-1 text-xs text-slate-500">Your latest accessible documents</p>
          </div>
          <Link to="/documents" className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
            View all <ArrowRight size={15} />
          </Link>
        </div>

        {recent.length ? recent.map((doc) => (
          <div key={doc._id} className="flex items-center justify-between border-b border-slate-100 px-5 py-4 last:border-0">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Files size={18} /></div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{doc.name}</p>
                <p className="text-xs text-slate-400">{doc.extension} · Version {doc.currentVersion}</p>
              </div>
            </div>
            <span className="text-xs text-slate-500">{new Date(doc.updatedAt).toLocaleDateString()}</span>
          </div>
        )) : (
          <div className="p-10 text-center">
            <Clock3 className="mx-auto mb-3 text-slate-300" size={28} />
            <p className="text-sm text-slate-500">No documents available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
