import {
  FileText,
  Image as ImageIcon,
  Mail,
  Phone,
  Shield,
  Star,
  Trash2,
  User,
  Users,
  Video,
  X
} from "lucide-react";
import { useMemo, useState } from "react";
import { formatFileSize, formatLastSeen, formatTime, getConversationName } from "../utils/chat";
import Avatar from "./Avatar";

export default function RightSidebar({
  user,
  conversation,
  messages,
  onlineUsers,
  onClose,
  onOpenImage,
  onClearChat,
  onStartCall,
  onJumpToMessage
}) {
  const [tab, setTab] = useState("media"); // media | files | starred

  const isGroup = Boolean(conversation?.isGroup);
  const otherUser = conversation?.user;
  const isOnline = !isGroup && onlineUsers.includes(otherUser?._id);

  const sharedImages = useMemo(
    () =>
      messages.filter(
        (m) => !m.deletedForEveryone && m.attachment?.type === "image"
      ),
    [messages]
  );

  const sharedFiles = useMemo(
    () =>
      messages.filter(
        (m) =>
          !m.deletedForEveryone &&
          (m.attachment?.type === "file" || m.attachment?.type === "audio")
      ),
    [messages]
  );

  const starredMessages = useMemo(
    () =>
      messages.filter(
        (m) =>
          !m.deletedForEveryone &&
          m.starredBy?.some((id) => id === user._id || id?._id === user._id)
      ),
    [messages, user._id]
  );

  if (!conversation) return null;

  return (
    <aside className="flex h-full w-full shrink-0 flex-col border-l border-white/10 bg-panel lg:w-[320px]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <h3 className="text-sm font-bold text-white">
          {isGroup ? "Group Info" : "Contact Info"}
        </h3>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
        >
          <X size={17} />
        </button>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto">
        {/* Profile summary */}
        <div className="flex flex-col items-center border-b border-white/10 px-5 py-6 text-center">
          {isGroup ? (
            <div className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg ring-2 ring-white/10">
              <Users size={34} />
            </div>
          ) : (
            <Avatar user={otherUser} size="xl" online={isOnline} />
          )}

          <h4 className="mt-3.5 text-lg font-bold text-white">
            {getConversationName(conversation)}
          </h4>
          <p className={`mt-0.5 text-xs font-medium ${isOnline ? "text-emerald-400" : "text-slate-400"}`}>
            {isGroup
              ? `${conversation.participants?.length || 0} members`
              : isOnline
                ? "Online now"
                : formatLastSeen(otherUser?.lastSeen)}
          </p>

          {!isGroup && (
            <div className="mt-4 flex items-center gap-3">
              <button
                onClick={() => onStartCall("audio")}
                className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-ink/60 px-4 py-2 text-xs text-slate-200 transition hover:border-violet-500/40 hover:bg-violet-500/15"
              >
                <Phone size={16} className="text-emerald-400" />
                Audio
              </button>
              <button
                onClick={() => onStartCall("video")}
                className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-ink/60 px-4 py-2 text-xs text-slate-200 transition hover:border-violet-500/40 hover:bg-violet-500/15"
              >
                <Video size={16} className="text-sky-400" />
                Video
              </button>
            </div>
          )}
        </div>

        {/* About / Email */}
        <div className="space-y-3 border-b border-white/10 px-5 py-4">
          <div>
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <User size={11} /> {isGroup ? "Description" : "About"}
            </p>
            <p className="text-sm leading-relaxed text-slate-200">
              {isGroup
                ? conversation.groupDescription || "No group description."
                : otherUser?.about || "Hey there! I am using Connectify."}
            </p>
          </div>
          {!isGroup && otherUser?.email && (
            <div>
              <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Mail size={11} /> Email
              </p>
              <p className="truncate text-sm text-slate-300">{otherUser.email}</p>
            </div>
          )}
        </div>

        {/* Group members list */}
        {isGroup && (
          <div className="border-b border-white/10 px-5 py-4">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Members ({conversation.participants?.length || 0})
            </p>
            <div className="space-y-2">
              {conversation.participants?.map((member) => {
                const isAdmin =
                  member._id === conversation.admin ||
                  member._id === conversation.admin?._id;
                const memberOnline = onlineUsers.includes(member._id);
                return (
                  <div key={member._id} className="flex items-center gap-2.5">
                    <Avatar user={member} size="sm" online={memberOnline} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">
                        {member._id === user._id ? "You" : member.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {memberOnline ? "Online" : member.email}
                      </p>
                    </div>
                    {isAdmin && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-300">
                        <Shield size={10} /> Admin
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Shared Media / Files / Starred tabs */}
        <div className="px-5 py-4">
          <div className="mb-3 flex rounded-xl bg-ink/70 p-1">
            {[
              { id: "media", label: `Media (${sharedImages.length})` },
              { id: "files", label: `Files (${sharedFiles.length})` },
              { id: "starred", label: `Starred (${starredMessages.length})` }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  tab === t.id
                    ? "bg-accent text-white shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "media" && (
            sharedImages.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {sharedImages.map((msg) => (
                  <button
                    key={msg._id}
                    onClick={() => onOpenImage(msg.attachment)}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-white/10 bg-ink"
                  >
                    <img
                      src={msg.attachment.url}
                      alt={msg.attachment.name || "Shared media"}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center py-6 text-center text-slate-500">
                <ImageIcon size={24} className="mb-1.5 opacity-50" />
                <p className="text-xs">No shared photos yet</p>
              </div>
            )
          )}

          {tab === "files" && (
            sharedFiles.length > 0 ? (
              <div className="space-y-2">
                {sharedFiles.map((msg) => (
                  <a
                    key={msg._id}
                    href={msg.attachment.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-ink/50 p-2.5 transition hover:bg-white/5"
                  >
                    <FileText size={18} className="shrink-0 text-violet-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-white">
                        {msg.attachment.name || (msg.attachment.type === "audio" ? "Voice note" : "Document")}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatFileSize(msg.attachment.size)} · {formatTime(msg.createdAt)}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center py-6 text-center text-slate-500">
                <FileText size={24} className="mb-1.5 opacity-50" />
                <p className="text-xs">No shared files yet</p>
              </div>
            )
          )}

          {tab === "starred" && (
            starredMessages.length > 0 ? (
              <div className="space-y-2">
                {starredMessages.map((msg) => (
                  <button
                    key={msg._id}
                    onClick={() => onJumpToMessage?.(msg._id)}
                    className="block w-full rounded-xl border border-white/10 bg-ink/50 p-2.5 text-left transition hover:bg-white/5"
                  >
                    <div className="mb-1 flex items-center justify-between text-[10px] text-amber-400">
                      <span className="font-semibold">{msg.sender?.name || "Message"}</span>
                      <span>{formatTime(msg.createdAt)}</span>
                    </div>
                    <p className="line-clamp-2 text-xs text-slate-200">
                      {msg.text || (msg.attachment ? `📎 ${msg.attachment.name || msg.attachment.type}` : "")}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center py-6 text-center text-slate-500">
                <Star size={24} className="mb-1.5 opacity-50" />
                <p className="text-xs">No starred messages yet</p>
              </div>
            )
          )}
        </div>
      </div>

      {/* Danger zone */}
      <div className="border-t border-white/10 p-4">
        <button
          onClick={onClearChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
        >
          <Trash2 size={15} />
          Clear Chat History
        </button>
      </div>
    </aside>
  );
}
