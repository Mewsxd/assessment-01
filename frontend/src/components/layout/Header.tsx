
import { Bell, Search } from "lucide-react";
import { useLocation } from "react-router-dom";

const titles: Record<string, string> = {
  "/": "Overview",
  "/documents": "Documents",
  "/groups": "Groups",
  "/trash": "Trash",
};

export default function Header() {
  const location = useLocation();

  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {titles[location.pathname] || "Workspace"}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Manage your documents and access
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 sm:flex">
          <Search size={16} className="text-slate-400" />
          <span className="text-xs text-slate-400">
            Secure document workspace
          </span>
        </div>
        <button
          aria-label="Notifications"
          className="rounded-lg border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
        >
          <Bell size={18} />
        </button>
      </div>
    </header>
  );
}
