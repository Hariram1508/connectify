import { Check, Loader2, X } from "lucide-react";
import { useState } from "react";
import { api, getError } from "../services/api";
import Avatar from "./Avatar";

export default function ProfileModal({ user, onClose, onSaved, onNotify }) {
  const [name, setName] = useState(user?.name || "");
  const [about, setAbout] = useState(user?.about || "Hey there! I am using Connectify.");
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Name cannot be empty");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.patch("/users/me", {
        name: cleanName,
        about: about.trim(),
        avatar: avatar.trim()
      });
      onSaved(data);
      onNotify?.("Profile updated");
      onClose();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl border border-white/10 bg-panel p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Profile Settings</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="mb-6 flex items-center gap-4 rounded-xl border border-white/5 bg-ink/60 p-4">
          <Avatar user={{ name, avatar }} size="lg" online />
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">{name || "Your name"}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
            <p className="mt-1 truncate text-xs text-violet-300/90">{about || "No bio yet"}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Display Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              className="w-full rounded-xl border border-white/10 bg-ink px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
              placeholder="Enter your name"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              About <span className="text-slate-600">({about.length}/140)</span>
            </label>
            <textarea
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              maxLength={140}
              rows={2}
              className="w-full resize-none rounded-xl border border-white/10 bg-ink px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
              placeholder="Write a short bio..."
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Avatar Image URL (optional)</label>
            <input
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-ink px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
              placeholder="https://example.com/photo.jpg"
            />
          </div>

          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
