import { Check, Loader2, Search, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api, getError } from "../services/api";
import Avatar from "./Avatar";

export default function CreateGroupModal({ onClose, onCreated, onNotify }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingUsers(true);
      try {
        const { data } = await api.get(`/users?search=${encodeURIComponent(query)}`);
        if (active) setUsers(data);
      } catch (err) {
        if (active) setError(getError(err));
      } finally {
        if (active) setLoadingUsers(false);
      }
    };
    const timer = setTimeout(load, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const toggleMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Please enter a group name");
      return;
    }
    if (selectedIds.length === 0) {
      setError("Select at least 1 member");
      return;
    }
    setCreating(true);
    try {
      const { data } = await api.post("/conversations/group", {
        name: name.trim(),
        description: description.trim(),
        memberIds: selectedIds
      });
      onCreated(data);
      onNotify?.(`Group "${data.groupName}" created`);
      onClose();
    } catch (err) {
      setError(getError(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/10 bg-panel p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent/20 text-violet-300">
              <Users size={18} />
            </div>
            <h2 className="text-lg font-bold text-white">New Group Chat</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Group Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="e.g. Weekend Squad"
              className="w-full rounded-xl border border-white/10 bg-ink px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Description (optional)
            </label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
              placeholder="What's this group about?"
              className="w-full rounded-xl border border-white/10 bg-ink px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-400">Add Members</label>
              <span className="text-xs font-semibold text-violet-400">
                {selectedIds.length} selected
              </span>
            </div>
            <div className="relative mb-2">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search people..."
                className="w-full rounded-xl border border-white/10 bg-ink py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-violet-500"
              />
            </div>

            <div className="scrollbar-thin max-h-48 space-y-1 overflow-y-auto rounded-xl border border-white/5 bg-ink/40 p-2">
              {loadingUsers ? (
                <div className="grid place-items-center py-6 text-slate-400">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              ) : users.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No users found</p>
              ) : (
                users.map((person) => {
                  const selected = selectedIds.includes(person._id);
                  return (
                    <button
                      type="button"
                      key={person._id}
                      onClick={() => toggleMember(person._id)}
                      className={`flex w-full items-center gap-3 rounded-lg p-2 text-left transition ${
                        selected ? "bg-violet-500/20" : "hover:bg-white/5"
                      }`}
                    >
                      <Avatar user={person} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{person.name}</p>
                        <p className="truncate text-[11px] text-slate-400">{person.email}</p>
                      </div>
                      <span
                        className={`grid h-5 w-5 place-items-center rounded-full border ${
                          selected
                            ? "border-violet-400 bg-accent text-white"
                            : "border-white/20"
                        }`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500"
            >
              {creating ? <Loader2 size={15} className="animate-spin" /> : <Users size={15} />}
              Create Group
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
