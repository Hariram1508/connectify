import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import ChatWindow from "../components/ChatWindow";
import ProfileModal from "../components/ProfileModal";
import Sidebar from "../components/Sidebar";
import UserInfoModal from "../components/UserInfoModal";
import { useAuth } from "../context/AuthContext";
import { API_URL, api, getError } from "../services/api";
import { playMessageSound } from "../utils/chat";

export default function Chat() {
  const { user, logout, updateUser } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [results, setResults] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingMap, setTypingMap] = useState({});
  const [socket, setSocket] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(true);
  const [notice, setNotice] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [userInfoOpen, setUserInfoOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return localStorage.getItem("connectify-sound") !== "off";
    } catch {
      return true;
    }
  });

  const selectedRef = useRef(selected);
  const soundRef = useRef(soundEnabled);
  const userIdRef = useRef(user?._id);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    soundRef.current = soundEnabled;
    try {
      localStorage.setItem("connectify-sound", soundEnabled ? "on" : "off");
    } catch {
      // ignore storage errors
    }
  }, [soundEnabled]);

  useEffect(() => {
    userIdRef.current = user?._id;
  }, [user?._id]);

  const showNotice = useCallback((text, type = "info") => {
    setNotice({ text, type });
    clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 3500);
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get("/conversations");
      setConversations(data);
    } catch (error) {
      showNotice(getError(error), "error");
    }
  }, [showNotice]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Single persistent Socket.IO connection for the entire session
  useEffect(() => {
    const token = localStorage.getItem("connectify-token");
    if (!token) return;

    const connection = io(API_URL, {
      auth: { token },
      transports: ["websocket", "polling"]
    });
    setSocket(connection);

    connection.on("connect", () => {
      const active = selectedRef.current;
      if (active?._id) {
        connection.emit("join-conversation", active._id);
        connection.emit("mark-seen", { conversationId: active._id });
      }
    });

    connection.on("online-users", setOnlineUsers);

    connection.on("user-last-seen", ({ userId, lastSeen }) => {
      setConversations((current) =>
        current.map((c) =>
          c.user?._id === userId ? { ...c, user: { ...c.user, lastSeen } } : c
        )
      );
      setSelected((current) =>
        current?.user?._id === userId
          ? { ...current, user: { ...current.user, lastSeen } }
          : current
      );
    });

    connection.on("new-message", (message) => {
      const active = selectedRef.current;
      const myId = userIdRef.current;
      const senderId = message.sender?._id || message.sender;

      if (active?._id === message.conversation) {
        setMessages((current) => {
          if (current.some((item) => item._id === message._id)) return current;
          return [...current, message];
        });
        if (senderId !== myId) {
          connection.emit("mark-seen", { conversationId: message.conversation });
          if (document.hidden && soundRef.current) playMessageSound();
        }
      }
    });

    connection.on("conversation-updated", ({ conversationId, message }) => {
      const active = selectedRef.current;
      const myId = userIdRef.current;
      const senderId = message.sender?._id || message.sender;
      const isViewing = active?._id === conversationId && !document.hidden;

      if (senderId !== myId && !isViewing && soundRef.current) {
        playMessageSound();
      }

      setConversations((current) => {
        const exists = current.some((c) => c._id === conversationId);
        if (!exists) {
          loadConversations();
          return current;
        }

        const updated = current.map((c) => {
          if (c._id !== conversationId) return c;
          const shouldIncrementUnread = senderId !== myId && active?._id !== conversationId;
          return {
            ...c,
            lastMessage: message,
            updatedAt: message.createdAt,
            unreadCount: active?._id === conversationId
              ? 0
              : shouldIncrementUnread
                ? (c.unreadCount || 0) + 1
                : c.unreadCount || 0
          };
        });

        updated.sort((a, b) => {
          const at = new Date(a.lastMessage?.createdAt || a.updatedAt || 0).getTime();
          const bt = new Date(b.lastMessage?.createdAt || b.updatedAt || 0).getTime();
          return bt - at;
        });

        return updated;
      });
    });

    connection.on("message-updated", (updatedMsg) => {
      setMessages((current) =>
        current.map((item) => (item._id === updatedMsg._id ? updatedMsg : item))
      );
      setConversations((current) =>
        current.map((c) =>
          c._id === updatedMsg.conversation && c.lastMessage?._id === updatedMsg._id
            ? { ...c, lastMessage: updatedMsg }
            : c
        )
      );
    });

    connection.on("messages-seen", ({ conversationId, seenByUserId }) => {
      setMessages((current) =>
        current.map((m) => {
          if (m.conversation !== conversationId) return m;
          const existing = m.seenBy || [];
          if (existing.includes(seenByUserId)) return m;
          return { ...m, seenBy: [...existing, seenByUserId] };
        })
      );

      setConversations((current) =>
        current.map((c) => {
          if (c._id !== conversationId) return c;
          const next = { ...c };
          if (seenByUserId === userIdRef.current) {
            next.unreadCount = 0;
          }
          if (c.lastMessage) {
            const existing = c.lastMessage.seenBy || [];
            if (!existing.includes(seenByUserId)) {
              next.lastMessage = {
                ...c.lastMessage,
                seenBy: [...existing, seenByUserId]
              };
            }
          }
          return next;
        })
      );
    });

    connection.on("typing", ({ conversationId, userId, isTyping }) => {
      if (userId === userIdRef.current) return;
      setTypingMap((current) => ({
        ...current,
        [conversationId]: Boolean(isTyping)
      }));
    });

    connection.on("connect_error", (error) => {
      showNotice(error.message || "Socket connection failed", "error");
    });

    return () => {
      connection.disconnect();
      clearTimeout(noticeTimerRef.current);
    };
  }, [loadConversations, showNotice]);

  const openSelected = async (conversation) => {
    setSelected(conversation);
    setMessages([]);
    setMobileOpen(false);
    setTypingMap((current) => ({ ...current, [conversation._id]: false }));

    // Clear unread badge immediately in UI
    setConversations((current) =>
      current.map((c) => (c._id === conversation._id ? { ...c, unreadCount: 0 } : c))
    );

    socket?.emit("join-conversation", conversation._id);

    try {
      const { data } = await api.get(`/messages/${conversation._id}`);
      setMessages(data);
      socket?.emit("mark-seen", { conversationId: conversation._id });
    } catch (error) {
      showNotice(getError(error), "error");
    }
  };

  const startChat = async (person) => {
    try {
      const { data } = await api.post(`/conversations/${person._id}`);
      const other = data.participants.find((p) => p._id !== user._id);
      const item = {
        _id: data._id,
        user: other,
        lastMessage: null,
        unreadCount: 0,
        updatedAt: data.updatedAt
      };
      setConversations((current) => [item, ...current.filter((c) => c._id !== item._id)]);
      await openSelected(item);
    } catch (error) {
      showNotice(getError(error), "error");
    }
  };

  const searchUsers = async (query) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    try {
      const { data } = await api.get(`/users?search=${encodeURIComponent(query)}`);
      setResults(data);
    } catch (error) {
      showNotice(getError(error), "error");
    }
  };

  const sendMessage = (text, replyTo = null) => {
    if (!socket || !selected) return;
    socket.emit("send-message", { conversationId: selected._id, text, replyTo }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Message could not be sent", "error");
    });
  };

  const reactMessage = (messageId, emoji) => {
    if (!socket) return;
    socket.emit("react-message", { messageId, emoji }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Could not react", "error");
    });
  };

  const editMessage = (messageId, text) => {
    if (!socket) return;
    socket.emit("edit-message", { messageId, text }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Could not edit message", "error");
    });
  };

  const deleteMessage = (messageId) => {
    if (!socket) return;
    socket.emit("delete-message", { messageId }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Could not delete message", "error");
    });
  };

  const handleLogout = () => {
    socket?.disconnect();
    logout();
  };

  return (
    <main className="flex h-screen overflow-hidden bg-ink">
      {notice && (
        <button
          onClick={() => setNotice(null)}
          className={`fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-xl border px-4 py-2.5 text-sm shadow-2xl backdrop-blur-md transition ${
            notice.type === "error"
              ? "border-rose-500/30 bg-rose-950/90 text-rose-200"
              : "border-emerald-500/30 bg-emerald-950/90 text-emerald-200"
          }`}
        >
          {notice.text}
        </button>
      )}

      <div className={`${mobileOpen ? "flex" : "hidden"} h-full w-full md:flex md:w-auto`}>
        <Sidebar
          user={user}
          conversations={conversations}
          selectedId={selected?._id}
          onSelect={openSelected}
          onSearch={searchUsers}
          results={results}
          onStart={startChat}
          onlineUsers={onlineUsers}
          typingMap={typingMap}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onOpenProfile={() => setProfileOpen(true)}
          onLogout={handleLogout}
        />
      </div>

      <div className={`${mobileOpen ? "hidden" : "flex"} min-w-0 flex-1 md:flex`}>
        <ChatWindow
          user={user}
          conversation={selected}
          messages={messages}
          onSend={sendMessage}
          onReact={reactMessage}
          onEdit={editMessage}
          onDelete={deleteMessage}
          socket={socket}
          onlineUsers={onlineUsers}
          typingUser={Boolean(selected && typingMap[selected._id])}
          onOpenUserInfo={() => setUserInfoOpen(true)}
          onBack={() => setMobileOpen(true)}
        />
      </div>

      {profileOpen && (
        <ProfileModal
          user={user}
          onClose={() => setProfileOpen(false)}
          onSaved={updateUser}
          onNotify={(msg) => showNotice(msg, "info")}
        />
      )}

      {userInfoOpen && selected?.user && (
        <UserInfoModal
          person={selected.user}
          online={onlineUsers.includes(selected.user._id)}
          onClose={() => setUserInfoOpen(false)}
        />
      )}
    </main>
  );
}
