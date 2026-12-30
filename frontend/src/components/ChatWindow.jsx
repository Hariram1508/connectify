import {
  ArrowDown,
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  ChevronDown,
  Info,
  Pencil,
  Reply,
  Search,
  Send,
  Smile,
  Sparkles,
  Trash2,
  X
} from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  EMOJI_LIST,
  QUICK_REACTIONS,
  formatDateSeparator,
  formatLastSeen,
  formatTime,
  groupReactions,
  isDifferentDay
} from "../utils/chat";
import Avatar from "./Avatar";

export default function ChatWindow({
  user,
  conversation,
  messages,
  onSend,
  onReact,
  onEdit,
  onDelete,
  socket,
  onlineUsers,
  typingUser,
  onOpenUserInfo,
  onBack
}) {
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeReactionMenu, setActiveReactionMenu] = useState(null);
  const [highlightedId, setHighlightedId] = useState(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const scrollContainerRef = useRef(null);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const otherUser = conversation?.user;
  const isOnline = onlineUsers.includes(otherUser?._id);

  // Reset composer state when switching conversations
  useEffect(() => {
    setReplyTo(null);
    setEditingMsg(null);
    setText("");
    setSearchOpen(false);
    setSearchQuery("");
    setShowEmoji(false);
    setActiveReactionMenu(null);
  }, [conversation?._id]);

  // Auto-scroll when near bottom or sending a new message
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 220 || messages.length <= 2) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, typingUser]);

  // Track scroll position for scroll-to-bottom floating button
  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distanceFromBottom > 260);
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const jumpToMessage = (messageId) => {
    const el = document.getElementById(`msg-${messageId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedId(messageId);
    setTimeout(() => setHighlightedId(null), 1300);
  };

  const emitTyping = (isTyping) => {
    if (!socket || !conversation?._id) return;
    socket.emit("typing", { conversationId: conversation._id, isTyping });
  };

  const updateText = (value) => {
    setText(value);
    if (!editingMsg) {
      emitTyping(Boolean(value.trim()));
      clearTimeout(typingTimeoutRef.current);
      if (value.trim()) {
        typingTimeoutRef.current = setTimeout(() => emitTyping(false), 2500);
      }
    }
  };

  const handleStartEdit = (msg) => {
    setReplyTo(null);
    setEditingMsg(msg);
    setText(msg.text);
    setActiveReactionMenu(null);
    textareaRef.current?.focus();
  };

  const handleCancelComposerMode = () => {
    setReplyTo(null);
    if (editingMsg) {
      setEditingMsg(null);
      setText("");
    }
  };

  const handleDelete = (msg) => {
    setActiveReactionMenu(null);
    if (window.confirm("Delete this message for everyone?")) {
      onDelete(msg._id);
    }
  };

  const submit = (event) => {
    event?.preventDefault();
    const clean = text.trim();
    if (!clean || !conversation) return;

    if (editingMsg) {
      onEdit(editingMsg._id, clean);
      setEditingMsg(null);
      setText("");
      return;
    }

    onSend(clean, replyTo?._id || null);
    setText("");
    setReplyTo(null);
    setShowEmoji(false);
    clearTimeout(typingTimeoutRef.current);
    emitTyping(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
    if (e.key === "Escape") {
      handleCancelComposerMode();
      setShowEmoji(false);
    }
  };

  const insertEmoji = (emoji) => {
    setText((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  const visibleMessages = useMemo(() => {
    if (!searchQuery.trim()) return messages;
    const q = searchQuery.toLowerCase();
    return messages.filter((m) => !m.deletedForEveryone && m.text.toLowerCase().includes(q));
  }, [messages, searchQuery]);

  if (!conversation) {
    return (
      <div className="chat-wallpaper hidden flex-1 flex-col items-center justify-center px-6 text-center md:flex">
        <div className="mb-6 grid h-24 w-24 place-items-center rounded-3xl border border-violet-500/20 bg-violet-500/10 text-violet-300 shadow-2xl shadow-violet-950/40">
          <Sparkles size={42} />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Connectify Web</h2>
        <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
          Pick a conversation from the sidebar or search for someone to start messaging with read receipts, reactions, replies & more.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2 text-[11px] text-slate-500">
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">Real-time Socket.IO</span>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">Read Receipts</span>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">Replies & Reactions</span>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">Edit & Delete</span>
        </div>
      </div>
    );
  }

  return (
    <section className="chat-wallpaper relative flex min-w-0 flex-1 flex-col">
      {/* Header */}
      <header className="z-10 flex items-center gap-3 border-b border-white/10 bg-panel/85 px-4 py-3.5 backdrop-blur-md md:px-6">
        <button
          onClick={onBack}
          className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white md:hidden"
        >
          <ArrowLeft size={19} />
        </button>

        <button
          onClick={onOpenUserInfo}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <Avatar user={otherUser} online={isOnline} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">{otherUser?.name}</p>
            <p className={`truncate text-xs ${typingUser ? "font-medium text-emerald-400" : isOnline ? "text-emerald-400/90" : "text-slate-400"}`}>
              {typingUser
                ? "typing..."
                : isOnline
                  ? "Online"
                  : formatLastSeen(otherUser?.lastSeen)}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setSearchOpen((v) => !v);
              setSearchQuery("");
            }}
            title="Search in chat"
            className={`rounded-lg p-2 transition ${searchOpen ? "bg-violet-500/20 text-violet-300" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
          >
            <Search size={18} />
          </button>
          <button
            onClick={onOpenUserInfo}
            title="Contact info"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <Info size={18} />
          </button>
        </div>
      </header>

      {/* In-chat search bar */}
      {searchOpen && (
        <div className="flex items-center gap-2 border-b border-white/10 bg-panel/90 px-4 py-2.5 md:px-6">
          <Search size={15} className="text-slate-500" />
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search messages in this chat..."
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
          {searchQuery && (
            <span className="text-xs text-slate-400">{visibleMessages.length} found</span>
          )}
          <button
            onClick={() => {
              setSearchOpen(false);
              setSearchQuery("");
            }}
            className="rounded p-1 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Messages area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        onClick={() => setActiveReactionMenu(null)}
        className="scrollbar-thin flex-1 overflow-y-auto px-3 py-5 md:px-7"
      >
        <div className="mx-auto mb-6 max-w-sm rounded-2xl border border-white/5 bg-panel/70 px-4 py-2.5 text-center text-[11px] text-slate-400 backdrop-blur-sm">
          Messages with <span className="font-semibold text-slate-200">{otherUser?.name}</span> are delivered in real time.
        </div>

        {visibleMessages.map((message, idx) => {
          const senderId = message.sender?._id || message.sender;
          const isMine = senderId === user._id;
          const prev = visibleMessages[idx - 1];
          const prevSenderId = prev?.sender?._id || prev?.sender;
          const showDate = !prev || isDifferentDay(prev.createdAt, message.createdAt);
          const isGrouped = !showDate && prevSenderId === senderId;
          const isSeenByOther = message.seenBy?.some((id) => id !== user._id);
          const groupedReactions = groupReactions(message.reactions);

          return (
            <Fragment key={message._id}>
              {showDate && (
                <div className="my-5 flex justify-center">
                  <span className="rounded-full border border-white/10 bg-panel/90 px-3.5 py-1 text-[11px] font-medium text-slate-400 shadow">
                    {formatDateSeparator(message.createdAt)}
                  </span>
                </div>
              )}

              <div
                id={`msg-${message._id}`}
                className={`animate-msg-in group flex ${isMine ? "justify-end" : "justify-start"} ${isGrouped ? "mt-1" : "mt-3.5"}`}
              >
                <div className={`relative max-w-[85%] md:max-w-[68%] ${isMine ? "items-end" : "items-start"} flex flex-col`}>
                  {/* Hover action toolbar */}
                  {!message.deletedForEveryone && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute -top-8 z-20 hidden items-center gap-0.5 rounded-full border border-white/10 bg-panel px-1.5 py-1 shadow-xl group-hover:flex ${
                        activeReactionMenu === message._id ? "!flex" : ""
                      } ${isMine ? "right-0" : "left-0"}`}
                    >
                      {QUICK_REACTIONS.slice(0, 4).map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => {
                            onReact(message._id, emoji);
                            setActiveReactionMenu(null);
                          }}
                          className="grid h-6 w-6 place-items-center rounded-full text-sm transition hover:scale-125 hover:bg-white/10"
                          title={`React ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                      <button
                        onClick={() =>
                          setActiveReactionMenu(
                            activeReactionMenu === message._id ? null : message._id
                          )
                        }
                        className="grid h-6 w-6 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
                        title="More reactions"
                      >
                        <ChevronDown size={13} />
                      </button>
                      <div className="mx-0.5 h-3.5 w-px bg-white/10" />
                      <button
                        onClick={() => {
                          setEditingMsg(null);
                          setReplyTo(message);
                          setActiveReactionMenu(null);
                          textareaRef.current?.focus();
                        }}
                        className="grid h-6 w-6 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
                        title="Reply"
                      >
                        <Reply size={13} />
                      </button>
                      {isMine && (
                        <>
                          <button
                            onClick={() => handleStartEdit(message)}
                            className="grid h-6 w-6 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
                            title="Edit"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            onClick={() => handleDelete(message)}
                            className="grid h-6 w-6 place-items-center rounded-full text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                            title="Delete for everyone"
                          >
                            <Trash2 size={12} />
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {/* Extra reaction picker popup */}
                  {activeReactionMenu === message._id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute -top-[72px] z-30 flex items-center gap-1 rounded-full border border-white/10 bg-[#17233b] px-2 py-1 shadow-2xl ${isMine ? "right-0" : "left-0"}`}
                    >
                      {QUICK_REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => {
                            onReact(message._id, emoji);
                            setActiveReactionMenu(null);
                          }}
                          className="grid h-7 w-7 place-items-center rounded-full text-base transition hover:scale-125 hover:bg-white/10"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Message bubble */}
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 shadow-md transition ${
                      highlightedId === message._id ? "animate-flash" : ""
                    } ${
                      message.deletedForEveryone
                        ? "border border-white/10 bg-panel/60 text-slate-400"
                        : isMine
                          ? "rounded-br-sm bg-gradient-to-br from-violet-600 to-indigo-600 text-white"
                          : "rounded-bl-sm border border-white/10 bg-panel text-slate-100"
                    }`}
                  >
                    {/* Quoted reply block */}
                    {message.replyTo && !message.deletedForEveryone && (
                      <button
                        type="button"
                        onClick={() => jumpToMessage(message.replyTo._id)}
                        className={`mb-2 block w-full rounded-lg border-l-2 px-2.5 py-1.5 text-left text-xs transition ${
                          isMine
                            ? "border-white/70 bg-black/20 hover:bg-black/30"
                            : "border-violet-400 bg-ink/60 hover:bg-ink/90"
                        }`}
                      >
                        <p className={`font-semibold ${isMine ? "text-violet-100" : "text-violet-300"}`}>
                          {message.replyTo.sender?._id === user._id
                            ? "You"
                            : message.replyTo.sender?.name || "Message"}
                        </p>
                        <p className={`truncate ${message.replyTo.deletedForEveryone ? "italic opacity-70" : "opacity-85"}`}>
                          {message.replyTo.text}
                        </p>
                      </button>
                    )}

                    {/* Message text */}
                    {message.deletedForEveryone ? (
                      <p className="flex items-center gap-1.5 text-sm italic">
                        <Ban size={13} className="shrink-0 opacity-70" />
                        <span>This message was deleted</span>
                      </p>
                    ) : (
                      <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.48]">
                        {message.text}
                      </p>
                    )}

                    {/* Timestamp & read receipt */}
                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                        isMine && !message.deletedForEveryone
                          ? "text-violet-100/75"
                          : "text-slate-500"
                      }`}
                    >
                      {message.edited && !message.deletedForEveryone && (
                        <span className="italic opacity-80">edited</span>
                      )}
                      <span>{formatTime(message.createdAt)}</span>
                      {isMine && !message.deletedForEveryone && (
                        isSeenByOther ? (
                          <CheckCheck size={14} className="text-sky-300" title="Seen" />
                        ) : (
                          <Check size={13} className="opacity-75" title="Sent" />
                        )
                      )}
                    </div>
                  </div>

                  {/* Reaction pills below bubble */}
                  {groupedReactions.length > 0 && (
                    <div className={`mt-1 flex flex-wrap gap-1 ${isMine ? "justify-end" : "justify-start"}`}>
                      {groupedReactions.map((r) => {
                        const reactedByMe = r.users.includes(user._id);
                        return (
                          <button
                            key={r.emoji}
                            onClick={() => onReact(message._id, r.emoji)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs shadow-sm transition ${
                              reactedByMe
                                ? "border-violet-400/60 bg-violet-500/20 text-white"
                                : "border-white/10 bg-panel text-slate-200 hover:bg-white/10"
                            }`}
                          >
                            <span>{r.emoji}</span>
                            {r.count > 1 && <span className="text-[10px] font-semibold">{r.count}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </Fragment>
          );
        })}

        {searchQuery && !visibleMessages.length && (
          <p className="py-12 text-center text-sm text-slate-500">
            No messages matched "{searchQuery}"
          </p>
        )}

        {/* Animated typing indicator */}
        {typingUser && (
          <div className="mt-3 flex justify-start">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-white/10 bg-panel px-4 py-3 shadow-md">
              <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.25s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.12s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Scroll to bottom floating button */}
      {showScrollBtn && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-24 right-6 z-20 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-panel text-slate-200 shadow-xl transition hover:bg-accent hover:text-white"
          title="Scroll to bottom"
        >
          <ArrowDown size={18} />
        </button>
      )}

      {/* Composer */}
      <div className="relative border-t border-white/10 bg-panel/85 px-3 py-3 backdrop-blur-md md:px-5">
        {/* Emoji picker popover */}
        {showEmoji && (
          <div className="absolute bottom-[calc(100%+8px)] left-3 z-30 w-72 rounded-2xl border border-white/10 bg-[#152036] p-3 shadow-2xl md:left-5">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-slate-300">Pick an emoji</span>
              <button onClick={() => setShowEmoji(false)} className="text-slate-500 hover:text-white">
                <X size={14} />
              </button>
            </div>
            <div className="scrollbar-thin grid max-h-48 grid-cols-8 gap-1 overflow-y-auto">
              {EMOJI_LIST.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => insertEmoji(emoji)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-lg transition hover:bg-white/10"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Reply / Edit preview bar */}
        {(replyTo || editingMsg) && (
          <div className="mb-2.5 flex items-center gap-3 rounded-xl border-l-4 border-violet-500 bg-ink/80 px-3.5 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-violet-300">
                {editingMsg
                  ? "Editing message"
                  : `Replying to ${replyTo.sender?._id === user._id ? "yourself" : replyTo.sender?.name || otherUser?.name}`}
              </p>
              <p className="truncate text-xs text-slate-400">
                {editingMsg ? editingMsg.text : replyTo.text}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCancelComposerMode}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <form onSubmit={submit} className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => setShowEmoji((v) => !v)}
            title="Emoji"
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition ${
              showEmoji ? "bg-violet-500/20 text-violet-300" : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Smile size={21} />
          </button>

          <div className="flex min-w-0 flex-1 items-end rounded-2xl border border-white/10 bg-ink px-3.5 py-2 focus-within:border-violet-500/70">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => updateText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={editingMsg ? "Update your message..." : "Type a message..."}
              maxLength={4000}
              rows={1}
              className="scrollbar-thin max-h-32 min-h-[24px] w-full resize-none bg-transparent text-sm leading-6 text-white outline-none placeholder:text-slate-500"
            />
          </div>

          <button
            type="submit"
            disabled={!text.trim()}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-950/50 transition hover:brightness-110"
            title={editingMsg ? "Save edit" : "Send message"}
          >
            {editingMsg ? <Check size={19} /> : <Send size={18} />}
          </button>
        </form>
      </div>
    </section>
  );
}
