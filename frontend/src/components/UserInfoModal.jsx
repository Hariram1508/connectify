import { Clock, Mail, User, X } from "lucide-react";
import { formatLastSeen } from "../utils/chat";
import Avatar from "./Avatar";

export default function UserInfoModal({ person, online, onClose }) {
  if (!person) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-panel p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Contact Info</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col items-center text-center">
          <Avatar user={person} size="xl" online={online} />
          <h3 className="mt-4 text-xl font-bold text-white">{person.name}</h3>
          <p className={`mt-1 text-xs font-medium ${online ? "text-emerald-400" : "text-slate-400"}`}>
            {online ? "Online now" : formatLastSeen(person.lastSeen)}
          </p>
        </div>

        <div className="mt-6 space-y-3">
          <div className="rounded-xl border border-white/5 bg-ink/70 p-3.5">
            <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <User size={12} /> About
            </div>
            <p className="text-sm leading-relaxed text-slate-200">
              {person.about || "Hey there! I am using Connectify."}
            </p>
          </div>

          <div className="rounded-xl border border-white/5 bg-ink/70 p-3.5">
            <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Mail size={12} /> Email
            </div>
            <p className="truncate text-sm text-slate-200">{person.email}</p>
          </div>

          {!online && person.lastSeen && (
            <div className="rounded-xl border border-white/5 bg-ink/70 p-3.5">
              <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Clock size={12} /> Activity
              </div>
              <p className="text-sm text-slate-300">{formatLastSeen(person.lastSeen)}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
