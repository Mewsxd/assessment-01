
import { NavLink } from "react-router-dom";
import {
  Files,
  LayoutDashboard,
  Users,
  Trash2,
  ShieldCheck,
  LogOut,
  FolderKanban,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Sidebar() {
  const { user, logout } = useAuth();

  const links = [
    { to: "/", label: "Overview", icon: LayoutDashboard },
    { to: "/documents", label: "Documents", icon: Files },
    ...(user?.role === "admin"
      ? [{ to: "/groups", label: "Groups", icon: Users }]
      : []),
    { to: "/trash", label: "Trash", icon: Trash2 },
  ];

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
          <FolderKanban size={21} />
        </div>
        <div>
          <h1 className="font-bold tracking-tight text-slate-900">
            DocSpace
          </h1>
          <p className="text-xs text-slate-500">Secure workspace</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-4 py-6">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>

        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="mb-3 flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
            {user?.name?.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">
              {user?.name}
            </p>
            <p className="text-xs capitalize text-slate-500">
              {user?.role}
            </p>
          </div>
          <ShieldCheck size={17} className="text-slate-400" />
        </div>

        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
