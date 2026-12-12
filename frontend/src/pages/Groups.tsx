
import { useEffect, useState } from "react";
import { Users, Plus, Pencil, Trash2 } from "lucide-react";
import { useApp } from "../context/AppContext";
import GroupModal from "../components/groups/GroupModal";
import { deleteGroupApi } from "../api/groups.api";
import { getApiError } from "../api/client";
import type { Group } from "../types";

export default function Groups() {
  const { groups, refreshGroups } = useApp();
  const [selected, setSelected] = useState<Group | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    refreshGroups().catch((err) => setError(getApiError(err)));
  }, [refreshGroups]);

  const remove = async (groupId: string) => {
    if (!window.confirm("Delete this group? Its document grants will also be removed.")) return;

    try {
      await deleteGroupApi(groupId);
      await refreshGroups();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Groups</h2>
          <p className="mt-1 text-sm text-slate-500">Organize users and manage group membership.</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
          <Plus size={17} /> Create group
        </button>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => (
          <div key={group._id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between">
              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600"><Users size={21} /></div>
              <div className="flex gap-1">
                <button onClick={() => setSelected(group)} title="Manage group" className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"><Pencil size={16} /></button>
                <button onClick={() => remove(group._id)} title="Delete group" className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
              </div>
            </div>
            <h3 className="mt-4 font-bold text-slate-900">{group.name}</h3>
            <p className="mt-1 min-h-10 text-sm text-slate-500">{group.description || "No description provided."}</p>
            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="text-sm font-semibold text-slate-800">{group.members?.length || 0} members</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {group.members?.slice(0, 5).map((member) => (
                  <span key={member._id} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{member.name}</span>
                ))}
                {(group.members?.length || 0) > 5 && <span className="text-xs text-slate-400">+{group.members.length - 5} more</span>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {!groups.length && <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">No groups created yet.</div>}

      {createOpen && <GroupModal onClose={() => setCreateOpen(false)} onSaved={refreshGroups} />}
      {selected && <GroupModal group={selected} onClose={() => setSelected(null)} onSaved={refreshGroups} />}
    </div>
  );
}
