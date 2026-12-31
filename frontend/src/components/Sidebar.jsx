import {
  Check,
  CheckCheck,
  LogOut,
  MessageCircle,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
  X
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  formatSidebarTime,
  getConversationName,
  getConversationPreview
} from "../utils/chat";
import Avatar from "./Avatar";

export default function Sidebar({
  user,
  conversations,
  selectedId,
  onSelect,
  onSearch,
  results,
  onStart,
  onlineUsers,
  typingMap,
  soundEnabled,
  onToggleSound,
  theme,
  onToggleTheme,
  onOpenNewGroup,
  onOpenAI,
  onOpenProfile,
  onLogout
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all"); // all | unread | groups | online

  const change = (value) => {
    setQuery(value);
    onSearch(value);
  };

  const clearSearch = () => {
    setQuery("");
    onSearch("");
  };

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    if (filter === "unread") return conversations.filter((c) => (c.unreadCount || 0) > 0);
    if (filter === "groups") return conversations.filter((c) => c.isGroup);
    if (filter === "online") {
      return conversations.filter((c) =>
        c.isGroup
          ? c.participants?.some((p) => p._id !== user._id && onlineUsers.includes(p._id))
          : onlineUsers.includes(c.user?._id)
      );
    }
    return conversations;
  }, [conversations, filter, onlineUsers, user._id]);

  const onlineCount = useMemo(
    () => conversations.filter((c) => !c.isGroup && onlineUsers.includes(c.user?._id)).length,
    [conversations, onlineUsers]
  );

  return (
    <aside className="flex h-full w-full shrink-0 flex-col border-r border-white/10 bg-panel md:w-[340px] lg:w-[360px]">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-950/50">
            <MessageCircle size={20} className="text-white" />
          </div>
          <div>
            <p className="font-bold tracking-tight text-white">Connectify</p>
            <p className="text-[11px] text-emerald-400">
              {onlineCount > 0 ? `${onlineCount} online` : "Real-time chat"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            onClick={onOpenAI}
            title="Connectify AI Assistant"
            className="rounded-lg p-2 text-violet-400 transition hover:bg-violet-500/15 hover:text-violet-300"
          >
            <Sparkles size={17} />
          </button>
          <button
            onClick={onOpenNewGroup}
            title="New group chat"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <Users size={17} />
          </button>
          <button
            onClick={onToggleTheme}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            onClick={onToggleSound}
            title={soundEnabled ? "Mute sound" : "Unmute sound"}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <button
            onClick={onLogout}
            title="Logout"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className="space-y-3 p-4 pb-2">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <input
            value={query}
            onChange={(e) => change(e.target.value)}
            placeholder="Search or start new chat..."
            className="w-full rounded-xl border border-white/10 bg-ink py-2.5 pl-10 pr-9 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-500"
          />
          {query && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Filter chips */}
        {!query.trim() && (
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: "All" },
              { id: "unread", label: `Unread${totalUnread ? ` (${totalUnread})` : ""}` },
              { id: "groups", label: "Groups" },
              { id: "online", label: "Online" }
            ].map((chip) => (
              <button
                key={chip.id}
                onClick={() => setFilter(chip.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  filter === chip.id
                    ? "bg-accent text-white shadow-sm shadow-violet-900/50"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* List */}
      <div className="scrollbar-thin flex-1 overflow-y-auto px-3 py-2">
        {query.trim() ? (
          <>
            <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              People ({results.length})
            </p>
            {results.map((person) => (
              <button
                key={person._id}
                onClick={() => {
                  onStart(person);
                  clearSearch();
                }}
                className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-white/5"
              >
                <Avatar user={person} online={onlineUsers.includes(person._id)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-white">{person.name}</p>
                  <p className="truncate text-xs text-slate-400">{person.about || person.email}</p>
                </div>
              </button>
            ))}
            {!results.length && (
              <p className="px-3 py-8 text-center text-sm text-slate-500">
                No people found for "{query}"
              </p>
            )}
          </>
        ) : (
          <div className="space-y-1">
            {filteredConversations.map((item) => {
              const isSelected = selectedId === item._id;
              const isGroup = Boolean(item.isGroup);
              const isOnline = !isGroup && onlineUsers.includes(item.user?._id);
              const isTyping = Boolean(typingMap[item._id]);
              const lastMsg = item.lastMessage;
              const isMine = lastMsg?.sender?._id === user._id || lastMsg?.sender === user._id;
              const isSeenByOther = isMine && lastMsg?.seenBy?.some((id) => id !== user._id);

              return (
                <button
                  key={item._id}
                  onClick={() => onSelect(item)}
                  className={`group flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                    isSelected
                      ? "bg-violet-500/15 ring-1 ring-violet-500/30"
                      : "hover:bg-white/[0.04]"
                  }`}
                >
                  {isGroup ? (
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-inner ring-1 ring-white/10">
                      <Users size={18} />
                    </div>
                  ) : (
                    <Avatar user={item.user} online={isOnline} />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`truncate text-sm font-semibold ${isSelected ? "text-white" : "text-slate-100"}`}>
                        {getConversationName(item)}
                      </p>
                      <span
                        className={`shrink-0 text-[10px] ${
                          item.unreadCount > 0 ? "font-semibold text-violet-400" : "text-slate-500"
                        }`}
                      >
                        {formatSidebarTime(lastMsg?.createdAt || item.updatedAt)}
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      {isTyping ? (
                        <p className="truncate text-xs font-medium italic text-emerald-400">
                          typing...
                        </p>
                      ) : (
                        <p className="flex min-w-0 items-center gap-1 truncate text-xs text-slate-400">
                          {isMine && lastMsg && !lastMsg.deletedForEveryone && (
                            <span className="shrink-0">
                              {isSeenByOther ? (
                                <CheckCheck size={13} className="text-sky-400" />
                              ) : (
                                <Check size={13} className="text-slate-500" />
                              )}
                            </span>
                          )}
                          <span
                            className={`truncate ${
                              lastMsg?.deletedForEveryone
                                ? "italic text-slate-500"
                                : item.unreadCount > 0
                                  ? "font-medium text-slate-200"
                                  : ""
                            }`}
                          >
                            {isGroup && lastMsg && lastMsg.sender?.name && !isMine && !lastMsg.deletedForEveryone
                              ? `${lastMsg.sender.name}: ${getConversationPreview(lastMsg)}`
                              : getConversationPreview(lastMsg)}
                          </span>
                        </p>
                      )}

                      {item.unreadCount > 0 && (
                        <span className="grid h-5 min-w-[20px] shrink-0 place-items-center rounded-full bg-accent px-1.5 text-[10px] font-bold text-white shadow">
                          {item.unreadCount > 99 ? "99+" : item.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {!filteredConversations.length && (
              <div className="px-4 py-12 text-center">
                <p className="text-sm font-medium text-slate-400">
                  {filter === "all" ? "No conversations yet" : `No ${filter} chats`}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {filter === "groups"
                    ? "Tap the groups icon above to create your first group chat."
                    : "Search for someone above to start chatting in real time."}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Own account footer */}
      <button
        onClick={onOpenProfile}
        className="flex items-center gap-3 border-t border-white/10 bg-ink/30 px-4 py-3.5 text-left transition hover:bg-white/[0.04]"
      >
        <Avatar user={user} online />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
          <p className="truncate text-xs text-slate-400">
            {user?.about || "Hey there! I am using Connectify."}
          </p>
        </div>
        <Settings size={16} className="shrink-0 text-slate-500" />
      </button>
    </aside>
  );
}
