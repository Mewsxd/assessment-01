
import { useEffect, useMemo, useState } from "react";
import { X, UserPlus, Users, Trash2, Search } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  getSharesApi,
  getUsersApi,
  shareWithUserApi,
  revokeUserApi,
  shareWithGroupApi,
  revokeGroupApi,
  type ShareUser,
} from "../../api/sharing.api";

import { getGroupsApi } from "../../api/groups.api";
import { getApiError } from "../../api/client";

import type { AccessLevel, Group } from "../../types";

interface Props {
  documentId: string;
  onClose: () => void;
}

interface Shares {
  directGrants: any[];
  groupGrants: any[];
}

export default function ShareModal({ documentId, onClose }: Props) {
  const { user } = useAuth();

  const [shares, setShares] = useState<Shares>({
    directGrants: [],
    groupGrants: [],
  });

  const [users, setUsers] = useState<ShareUser[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);

  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [access, setAccess] = useState<AccessLevel>("view");
  const [search, setSearch] = useState("");

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const isAdmin = user?.role === "admin";
  const isEditor = user?.role === "editor";
  const isViewer = user?.role === "viewer";

  const refresh = async () => {
    const [shareData, userData, groupData] = await Promise.all([
      getSharesApi(documentId),
      !isViewer ? Promise.all([
  getUsersApi("editor"),
  getUsersApi("viewer"),
]).then(([editors, viewers]) => [...editors, ...viewers]) : Promise.resolve([]),
      isAdmin ? getGroupsApi() : Promise.resolve([]),
    ]);

    setShares({
      directGrants: shareData.directGrants ?? [],
      groupGrants: shareData.groupGrants ?? [],
    });

    setUsers(userData);
    setGroups(groupData);
  };

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        await refresh();
      } catch (err) {
        if (active) {
          setError(getApiError(err, "Could not load sharing details"));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [documentId]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((person) => {
      const matchesSearch =
        !query ||
        person.name.toLowerCase().includes(query) ||
        person.email.toLowerCase().includes(query);

      return matchesSearch;
    });
  }, [users, search]);

  const selectedUser = users.find(
    (person) => person._id === selectedUserId
  );

  const availableAccess: AccessLevel[] =
    isAdmin && selectedUser?.role === "editor"
      ? ["view", "edit"]
      : ["view"];

  const runAction = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");

    try {
      await action();
      setSelectedUserId("");
      setSelectedGroupId("");
      setSearch("");
      setAccess("view");
      await refresh();
    } catch (err) {
      setError(getApiError(err, "Sharing operation failed"));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!availableAccess.includes(access)) {
      setAccess("view");
    }
  }, [selectedUserId, access]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">

        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Manage access
            </h3>
            <p className="text-sm text-slate-500">
              Manage individual and group permissions
            </p>
          </div>

          <button onClick={onClose} aria-label="Close">
            <X className="text-slate-400" />
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading sharing information...
          </p>
        ) : (
          <>
            {!isViewer && (
              <>
                <section className="rounded-xl border border-slate-200 p-4">
                  <h4 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
                    <UserPlus size={17} />
                    Share with user
                  </h4>

                  <div className="space-y-3">
                    <div className="relative">
                      <Search
                        size={16}
                        className="absolute left-3 top-3 text-slate-400"
                      />

                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search users by name or email..."
                        className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
                      />
                    </div>

                    <select
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="">Select a user</option>

                      {filteredUsers.map((person) => (
                        <option key={person._id} value={person._id}>
                          {person.name} — {person.role} ({person.email})
                        </option>
                      ))}
                    </select>

                    {selectedUser && (
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-sm font-medium text-slate-800">
                          {selectedUser.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {selectedUser.email}
                        </p>
                        <p className="mt-1 text-xs capitalize text-indigo-600">
                          {selectedUser.role}
                        </p>
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                      <select
                        value={access}
                        onChange={(e) =>
                          setAccess(e.target.value as AccessLevel)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="view">View access</option>
                        {availableAccess.includes("edit") && (
                          <option value="edit">Edit access</option>
                        )}
                      </select>

                      <button
                        disabled={!selectedUserId || busy}
                        onClick={() =>
                          runAction(() =>
                            shareWithUserApi(
                              documentId,
                              selectedUserId,
                              access
                            )
                          )
                        }
                        className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {busy ? "Please wait..." : "Grant access"}
                      </button>
                    </div>
                  </div>
                </section>

                {isAdmin && (
                  <section className="mt-4 rounded-xl border border-slate-200 p-4">
                    <h4 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
                      <Users size={17} />
                      Share with group
                    </h4>

                    <div className="grid gap-3 sm:grid-cols-[1fr_130px_auto]">
                      <select
                        value={selectedGroupId}
                        onChange={(e) =>
                          setSelectedGroupId(e.target.value)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="">Select group</option>

                        {groups.map((group) => (
                          <option key={group._id} value={group._id}>
                            {group.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={access}
                        onChange={(e) =>
                          setAccess(e.target.value as AccessLevel)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="view">View</option>
                        <option value="edit">Edit</option>
                      </select>

                      <button
                        disabled={!selectedGroupId || busy}
                        onClick={() =>
                          runAction(() =>
                            shareWithGroupApi(
                              documentId,
                              selectedGroupId,
                              access
                            )
                          )
                        }
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        Add
                      </button>
                    </div>
                  </section>
                )}
              </>
            )}

            <section className="mt-6">
              <h4 className="mb-3 font-semibold text-slate-800">
                People with access
              </h4>

              {shares.directGrants.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No individual shares.
                </p>
              ) : (
                <div className="space-y-2">
                  {shares.directGrants.map((grant: any) => {
                    const person =
                      typeof grant.userId === "object"
                        ? grant.userId
                        : null;

                    const id = person?._id || grant.userId;

                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-800">
                            {person?.name || id}
                          </p>
                          <p className="text-xs text-slate-500">
                            {person?.email || ""} · {grant.access}
                          </p>
                        </div>

                        {!isViewer && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              runAction(() =>
                                revokeUserApi(documentId, id)
                              )
                            }
                            className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Revoke user access"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="mt-6">
              <h4 className="mb-3 font-semibold text-slate-800">
                Groups with access
              </h4>

              {shares.groupGrants.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No group shares.
                </p>
              ) : (
                <div className="space-y-2">
                  {shares.groupGrants.map((grant: any) => {
                    const group =
                      typeof grant.groupId === "object"
                        ? grant.groupId
                        : null;

                    const id = group?._id || grant.groupId;

                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-800">
                            {group?.name || id}
                          </p>
                          <p className="text-xs text-slate-500">
                            {grant.access}
                          </p>
                        </div>

                        {isAdmin && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              runAction(() =>
                                revokeGroupApi(documentId, id)
                              )
                            }
                            className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Revoke group access"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
