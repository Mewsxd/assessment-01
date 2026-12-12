import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  Trash2,
  UserPlus,
  X,
  Loader2,
} from "lucide-react";

import {
  getGroupsApi,
  getGroupApi,
  createGroupApi,
  addGroupMemberApi,
  removeGroupMemberApi,
  deleteGroupApi,
} from "../../api/groups.api";

import { getUsersApi } from "../../api/sharing.api";
import { getApiError } from "../../api/client";
import type { Group } from "../../types";

interface GroupMember {
  _id: string;
  name: string;
  email: string;
  role: string;
}

interface GroupDetails extends Group {
  members: GroupMember[];
}

export default function Groups() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] =
    useState<GroupDetails | null>(null);

  const [users, setUsers] = useState<GroupMember[]>([]);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDescription, setNewGroupDescription] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refreshGroups = async () => {
    const data = await getGroupsApi();
    setGroups(data);
  };

  const loadUsers = async () => {
    const [editors, viewers] = await Promise.all([
      getUsersApi("editor"),
      getUsersApi("viewer"),
    ]);

    setUsers([...editors, ...viewers]);
  };

  useEffect(() => {
    const load = async () => {
      try {
        await Promise.all([refreshGroups(), loadUsers()]);
      } catch (err) {
        setError(getApiError(err, "Could not load groups"));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const openGroup = async (groupId: string) => {
    try {
      setError("");
      const group = await getGroupApi(groupId);
      setSelectedGroup(group);
    } catch (err) {
      setError(getApiError(err, "Could not load group details"));
    }
  };

  const handleCreate = async () => {
    if (!newGroupName.trim()) {
      setError("Enter a group name.");
      return;
    }

    try {
      setBusy(true);
      setError("");

      await createGroupApi({
        name: newGroupName.trim(),
        description: newGroupDescription.trim(),
      });

      setNewGroupName("");
      setNewGroupDescription("");
      await refreshGroups();
    } catch (err) {
      setError(getApiError(err, "Could not create group"));
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedGroup || !selectedUserId) return;

    try {
      setBusy(true);
      setError("");

      await addGroupMemberApi(selectedGroup._id, selectedUserId);

      const updated = await getGroupApi(selectedGroup._id);
      setSelectedGroup(updated);
      setSelectedUserId("");
      await refreshGroups();
    } catch (err) {
      setError(getApiError(err, "Could not add member"));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!selectedGroup) return;

    try {
      setBusy(true);
      setError("");

      await removeGroupMemberApi(selectedGroup._id, userId);

      const updated = await getGroupApi(selectedGroup._id);
      setSelectedGroup(updated);
      await refreshGroups();
    } catch (err) {
      setError(getApiError(err, "Could not remove member"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    if (!window.confirm("Delete this group? Its group-based document access will be removed.")) {
      return;
    }

    try {
      setBusy(true);
      setError("");

      await deleteGroupApi(groupId);

      setSelectedGroup(null);
      await refreshGroups();
    } catch (err) {
      setError(getApiError(err, "Could not delete group"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Groups
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Organize users and manage shared document access.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
          <Plus size={18} />
          Create a group
        </h2>

        <div className="grid gap-3 md:grid-cols-2">
          <input
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="Group name"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <input
            value={newGroupDescription}
            onChange={(e) => setNewGroupDescription(e.target.value)}
            placeholder="Description (optional)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          onClick={handleCreate}
          disabled={busy || !newGroupName.trim()}
          className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Create group
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
            <Users size={18} />
            All groups ({groups.length})
          </h2>

          {groups.length === 0 ? (
            <p className="text-sm text-slate-500">
              No groups created yet.
            </p>
          ) : (
            <div className="space-y-2">
              {groups.map((group) => (
                <button
                  key={group._id}
                  onClick={() => openGroup(group._id)}
                  className={`w-full rounded-lg border p-3 text-left ${
                    selectedGroup?._id === group._id
                      ? "border-indigo-300 bg-indigo-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <p className="font-medium text-slate-800">
                    {group.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {group.description || "No description"}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          {!selectedGroup ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Select a group to manage its members.
            </div>
          ) : (
            <>
              <div className="mb-5 flex items-start justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    {selectedGroup.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedGroup.description || "No description"}
                  </p>
                </div>

                <button
                  onClick={() => handleDeleteGroup(selectedGroup._id)}
                  disabled={busy}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                  title="Delete group"
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="mb-5 rounded-lg bg-slate-50 p-3">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <UserPlus size={16} />
                  Add a member
                </h3>

                <div className="flex gap-2">
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Select a user</option>
                    {users
                      .filter(
                        (user) =>
                          !selectedGroup.members.some(
                            (member) => member._id === user._id
                          )
                      )
                      .map((user) => (
                        <option key={user._id} value={user._id}>
                          {user.name} ({user.role})
                        </option>
                      ))}
                  </select>

                  <button
                    onClick={handleAddMember}
                    disabled={!selectedUserId || busy}
                    className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Add
                  </button>
                </div>
              </div>

              <h3 className="mb-3 text-sm font-semibold text-slate-700">
                Members ({selectedGroup.members.length})
              </h3>

              {selectedGroup.members.length === 0 ? (
                <p className="text-sm text-slate-500">
                  This group has no members.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedGroup.members.map((member) => (
                    <div
                      key={member._id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-800">
                          {member.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {member.email} · {member.role}
                        </p>
                      </div>

                      <button
                        onClick={() => handleRemoveMember(member._id)}
                        disabled={busy}
                        className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Remove member"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}