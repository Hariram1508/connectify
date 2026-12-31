import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import AIAssistantModal from "../components/AIAssistantModal";
import CallModal from "../components/CallModal";
import ChatWindow from "../components/ChatWindow";
import CreateGroupModal from "../components/CreateGroupModal";
import ImageLightbox from "../components/ImageLightbox";
import ProfileModal from "../components/ProfileModal";
import RightSidebar from "../components/RightSidebar";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";
import { API_URL, api, getError } from "../services/api";
import { playMessageSound } from "../utils/chat";

const RTC_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ]
};

const IDLE_CALL = {
  status: "idle", // idle | calling | incoming | connected
  callType: "audio",
  peerId: null,
  peerUser: null,
  offer: null,
  localStream: null,
  remoteStream: null,
  muted: false,
  videoOff: false,
  duration: 0
};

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
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
  const [notice, setNotice] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [lightboxAttachment, setLightboxAttachment] = useState(null);
  const [callState, setCallState] = useState(IDLE_CALL);

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("connectify-theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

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
  const pcRef = useRef(null);
  const callStateRef = useRef(callState);
  const callTimerRef = useRef(null);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  useEffect(() => {
    const html = document.documentElement;
    if (theme === "light") {
      html.classList.add("light");
      html.classList.remove("dark");
    } else {
      html.classList.remove("light");
      html.classList.add("dark");
    }
    try {
      localStorage.setItem("connectify-theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    soundRef.current = soundEnabled;
    try {
      localStorage.setItem("connectify-sound", soundEnabled ? "on" : "off");
    } catch {
      // ignore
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

  const cleanupCall = useCallback(() => {
    clearInterval(callTimerRef.current);
    callTimerRef.current = null;
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    const current = callStateRef.current;
    current.localStream?.getTracks().forEach((t) => t.stop());
    setCallState(IDLE_CALL);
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

  // Persistent Socket.IO connection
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
          !c.isGroup && c.user?._id === userId
            ? { ...c, user: { ...c.user, lastSeen } }
            : c
        )
      );
      setSelected((current) =>
        current && !current.isGroup && current.user?._id === userId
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
            unreadCount:
              active?._id === conversationId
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
          if (seenByUserId === userIdRef.current) next.unreadCount = 0;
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

    connection.on("chat-cleared", ({ conversationId }) => {
      if (selectedRef.current?._id === conversationId) setMessages([]);
      setConversations((current) =>
        current.map((c) =>
          c._id === conversationId ? { ...c, lastMessage: null, unreadCount: 0 } : c
        )
      );
    });

    connection.on("group-added", (conversation) => {
      setConversations((current) => {
        if (current.some((c) => c._id === conversation._id)) return current;
        return [conversation, ...current];
      });
    });

    connection.on("group-updated", (conversation) => {
      setConversations((current) =>
        current.map((c) => (c._id === conversation._id ? { ...c, ...conversation } : c))
      );
      if (selectedRef.current?._id === conversation._id) {
        setSelected((current) => ({ ...current, ...conversation }));
      }
    });

    connection.on("typing", ({ conversationId, userId, isTyping }) => {
      if (userId === userIdRef.current) return;
      setTypingMap((current) => ({
        ...current,
        [conversationId]: Boolean(isTyping)
      }));
    });

    // WebRTC signaling events
    connection.on("incoming-call", ({ from, fromUser, offer, callType }) => {
      if (callStateRef.current.status !== "idle") {
        connection.emit("call-rejected", { to: from });
        return;
      }
      if (soundRef.current) playMessageSound();
      setCallState({
        ...IDLE_CALL,
        status: "incoming",
        callType,
        peerId: from,
        peerUser: fromUser,
        offer
      });
    });

    connection.on("call-accepted", async ({ answer }) => {
      if (!pcRef.current) return;
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        setCallState((prev) => ({ ...prev, status: "connected", duration: 0 }));
        clearInterval(callTimerRef.current);
        callTimerRef.current = setInterval(() => {
          setCallState((prev) => ({ ...prev, duration: prev.duration + 1 }));
        }, 1000);
      } catch {
        cleanupCall();
      }
    });

    connection.on("call-rejected", () => {
      showNotice("Call declined", "info");
      cleanupCall();
    });

    connection.on("call-ended", () => {
      showNotice("Call ended", "info");
      cleanupCall();
    });

    connection.on("ice-candidate", async ({ candidate }) => {
      try {
        if (pcRef.current && candidate) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch {
        // ignore stale ICE
      }
    });

    connection.on("connect_error", (error) => {
      showNotice(error.message || "Socket connection failed", "error");
    });

    return () => {
      connection.disconnect();
      clearTimeout(noticeTimerRef.current);
      cleanupCall();
    };
  }, [cleanupCall, loadConversations, showNotice]);

  // WebRTC actions
  const createPeerConnection = (peerId, localStream) => {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));

    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream) {
        setCallState((prev) => ({ ...prev, remoteStream }));
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit("ice-candidate", { to: peerId, candidate: event.candidate });
      }
    };

    pcRef.current = pc;
    return pc;
  };

  const startCall = async (callType = "audio") => {
    if (!socket || !selected || selected.isGroup || !selected.user?._id) return;
    const peer = selected.user;
    if (!onlineUsers.includes(peer._id)) {
      showNotice(`${peer.name} is offline`, "error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video"
      });
      const pc = createPeerConnection(peer._id, stream);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      setCallState({
        ...IDLE_CALL,
        status: "calling",
        callType,
        peerId: peer._id,
        peerUser: peer,
        localStream: stream
      });

      socket.emit("call-user", {
        to: peer._id,
        offer,
        callType,
        fromUser: { _id: user._id, name: user.name, avatar: user.avatar }
      });
    } catch {
      showNotice("Could not access microphone/camera", "error");
      cleanupCall();
    }
  };

  const acceptCall = async () => {
    const current = callStateRef.current;
    if (!socket || current.status !== "incoming" || !current.offer) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: current.callType === "video"
      });
      const pc = createPeerConnection(current.peerId, stream);
      await pc.setRemoteDescription(new RTCSessionDescription(current.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      setCallState((prev) => ({
        ...prev,
        status: "connected",
        localStream: stream,
        duration: 0
      }));

      clearInterval(callTimerRef.current);
      callTimerRef.current = setInterval(() => {
        setCallState((prev) => ({ ...prev, duration: prev.duration + 1 }));
      }, 1000);

      socket.emit("call-accepted", { to: current.peerId, answer });
    } catch {
      showNotice("Could not access microphone/camera", "error");
      socket.emit("call-rejected", { to: current.peerId });
      cleanupCall();
    }
  };

  const rejectCall = () => {
    const peerId = callStateRef.current.peerId;
    if (peerId && socket) socket.emit("call-rejected", { to: peerId });
    cleanupCall();
  };

  const endCall = () => {
    const peerId = callStateRef.current.peerId;
    if (peerId && socket) socket.emit("call-ended", { to: peerId });
    cleanupCall();
  };

  const toggleMute = () => {
    const stream = callStateRef.current.localStream;
    if (!stream) return;
    const nextMuted = !callStateRef.current.muted;
    stream.getAudioTracks().forEach((t) => (t.enabled = !nextMuted));
    setCallState((prev) => ({ ...prev, muted: nextMuted }));
  };

  const toggleVideo = () => {
    const stream = callStateRef.current.localStream;
    if (!stream) return;
    const nextOff = !callStateRef.current.videoOff;
    stream.getVideoTracks().forEach((t) => (t.enabled = !nextOff));
    setCallState((prev) => ({ ...prev, videoOff: nextOff }));
  };

  // Chat actions
  const openSelected = async (conversation) => {
    setSelected(conversation);
    setMessages([]);
    setMobileOpen(false);
    setTypingMap((current) => ({ ...current, [conversation._id]: false }));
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
      const item = { ...data, lastMessage: null, unreadCount: 0 };
      setConversations((current) => [item, ...current.filter((c) => c._id !== item._id)]);
      await openSelected(item);
    } catch (error) {
      showNotice(getError(error), "error");
    }
  };

  const handleGroupCreated = async (conversation) => {
    setConversations((current) => [
      conversation,
      ...current.filter((c) => c._id !== conversation._id)
    ]);
    socket?.emit("group-created", { conversation });
    await openSelected(conversation);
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

  const sendMessage = (text, replyTo = null, attachment = null) => {
    if (!socket || !selected) return;
    socket.emit(
      "send-message",
      { conversationId: selected._id, text, replyTo, attachment },
      (result) => {
        if (!result?.ok) showNotice(result?.error || "Message could not be sent", "error");
      }
    );
  };

  const reactMessage = (messageId, emoji) => {
    socket?.emit("react-message", { messageId, emoji }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Could not react", "error");
    });
  };

  const editMessage = (messageId, text) => {
    socket?.emit("edit-message", { messageId, text }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Could not edit message", "error");
    });
  };

  const deleteMessage = (messageId) => {
    socket?.emit("delete-message", { messageId }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Could not delete message", "error");
    });
  };

  const pinMessage = (messageId) => {
    socket?.emit("pin-message", { messageId }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Could not pin message", "error");
    });
  };

  const starMessage = (messageId) => {
    socket?.emit("star-message", { messageId }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Could not star message", "error");
    });
  };

  const clearChat = () => {
    if (!selected || !window.confirm("Clear all messages in this chat for everyone?")) return;
    socket?.emit("clear-chat", { conversationId: selected._id }, (result) => {
      if (!result?.ok) showNotice(result?.error || "Could not clear chat", "error");
      else showNotice("Chat history cleared", "info");
    });
  };

  const jumpToMessage = (messageId) => {
    const el = document.getElementById(`msg-${messageId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleLogout = () => {
    cleanupCall();
    socket?.disconnect();
    logout();
  };

  return (
    <main className="ping-bg fixed inset-0 overflow-hidden sm:p-4 md:px-[5%] lg:px-[7%] xl:px-[10%] sm:py-4 lg:py-[3%]">
      {notice && (
        <button
          onClick={() => setNotice(null)}
          className={`fixed left-1/2 top-4 z-[80] -translate-x-1/2 rounded-xl border px-4 py-2.5 text-sm shadow-2xl backdrop-blur-md transition ${
            notice.type === "error"
              ? "border-rose-500/30 bg-rose-950/90 text-rose-200"
              : "border-emerald-500/30 bg-emerald-950/90 text-emerald-200"
          }`}
        >
          {notice.text}
        </button>
      )}

      {/* Ping-Chat style floating glassmorphic container */}
      <div className="relative flex h-full w-full overflow-hidden rounded-none border-gray-600/70 bg-panel/70 shadow-2xl shadow-black/50 backdrop-blur-xl sm:rounded-2xl sm:border-2">
        {/* Left Sidebar */}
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
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            onOpenNewGroup={() => setNewGroupOpen(true)}
            onOpenAI={() => setAiOpen(true)}
            onOpenProfile={() => setProfileOpen(true)}
            onLogout={handleLogout}
          />
        </div>

        {/* Main Chat Window */}
        <div className={`${mobileOpen ? "hidden" : "flex"} min-w-0 flex-1 md:flex`}>
          <ChatWindow
            user={user}
            conversation={selected}
            messages={messages}
            onSend={sendMessage}
            onReact={reactMessage}
            onEdit={editMessage}
            onDelete={deleteMessage}
            onPin={pinMessage}
            onStar={starMessage}
            onStartCall={startCall}
            onOpenImage={setLightboxAttachment}
            onNotify={showNotice}
            socket={socket}
            onlineUsers={onlineUsers}
            typingUser={Boolean(selected && typingMap[selected._id])}
            onToggleRightSidebar={() => setRightSidebarOpen((v) => !v)}
            rightSidebarOpen={rightSidebarOpen}
            onBack={() => setMobileOpen(true)}
          />
        </div>

        {/* Ping-Chat style Right Sidebar (Contact/Group Info + Shared Media/Files/Starred) */}
        {rightSidebarOpen && selected && (
          <div className="hidden lg:flex">
            <RightSidebar
              user={user}
              conversation={selected}
              messages={messages}
              onlineUsers={onlineUsers}
              onClose={() => setRightSidebarOpen(false)}
              onOpenImage={setLightboxAttachment}
              onClearChat={clearChat}
              onStartCall={startCall}
              onJumpToMessage={jumpToMessage}
            />
          </div>
        )}
      </div>

      {/* Modals */}
      {profileOpen && (
        <ProfileModal
          user={user}
          onClose={() => setProfileOpen(false)}
          onSaved={updateUser}
          onNotify={(msg) => showNotice(msg, "info")}
        />
      )}

      {newGroupOpen && (
        <CreateGroupModal
          onClose={() => setNewGroupOpen(false)}
          onCreated={handleGroupCreated}
          onNotify={(msg) => showNotice(msg, "info")}
        />
      )}

      {aiOpen && <AIAssistantModal onClose={() => setAiOpen(false)} />}

      <ImageLightbox
        attachment={lightboxAttachment}
        onClose={() => setLightboxAttachment(null)}
      />

      <CallModal
        callState={callState}
        onAccept={acceptCall}
        onReject={rejectCall}
        onEnd={endCall}
        onToggleMute={toggleMute}
        onToggleVideo={toggleVideo}
      />
    </main>
  );
}
