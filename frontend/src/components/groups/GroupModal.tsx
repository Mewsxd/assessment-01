
import { useState } from "react";
import { X, Plus, UserMinus } from "lucide-react";
import {
  createGroupApi,
  addGroupMemberApi,
  removeGroupMemberApi,
  updateGroupApi,
  deleteGroupApi,
} from "../../api/groups.api";
import { getApiError } from "../../api/client";
import type { Group } from "../../types";

interface Props {
  group?: Group | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export default function GroupModal({ group, onClose, onSaved }: Props) {
  const [name, setName] = useState(group?.name || "");
  const [description, setDescription] = useState(group?.description || "");
  const [userId, setUserId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");

    try {
      await action();
      await onSaved();
      onClose();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">
            {group ? "Manage group" : "Create group"}
          </h3>
          <button onClick={onClose}><X className="text-slate-400" /></button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            run(() =>
              group
                ? updateGroupApi(group._id, { name, description })
                : createGroupApi(name, description)
            );
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Group name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <button disabled={busy} className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "Saving..." : group ? "Save changes" : "Create group"}
          </button>
        </form>

        {group && (
          <section className="mt-7 border-t border-slate-100 pt-5">
            <h4 className="mb-3 font-semibold text-slate-800">Members</h4>
            <div className="mb-4 flex gap-2">
              <input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="User ID" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button
                disabled={!userId.trim() || busy}
                onClick={() => run(() => addGroupMemberApi(group._id, userId.trim()))}
                className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm text-white disabled:opacity-50"
              >
                <Plus size={15} /> Add
              </button>
            </div>

            <div className="space-y-2">
              {group.members?.map((member) => (
                <div key={member._id || member.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{member.name}</p>
                    <p className="text-xs text-slate-500">{member.email}</p>
                  </div>
                  <button
                    disabled={busy}
                    onClick={() => run(() => removeGroupMemberApi(group._id, member._id || member.id))}
                    className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove member"
                  >
                    <UserMinus size={16} />
                  </button>
                </div>
              ))}
              {!group.members?.length && <p className="text-sm text-slate-500">No members yet.</p>}
            </div>

            <button
              disabled={busy}
              onClick={() => {
                if (window.confirm("Delete this group and remove its document grants?")) {
                  run(() => deleteGroupApi(group._id));
                }
              }}
              className="mt-5 w-full rounded-lg border border-red-200 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              Delete group
            </button>
          </section>
        )}

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
