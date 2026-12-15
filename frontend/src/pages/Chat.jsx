import { useCallback, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import { useAuth } from "../context/AuthContext";
import { API_URL, api, getError } from "../services/api";

export default function Chat() {
  const { user, logout } = useAuth();
  const [conversations,setConversations] = useState([]);
  const [selected,setSelected] = useState(null);
  const [messages,setMessages] = useState([]);
  const [results,setResults] = useState([]);
  const [onlineUsers,setOnlineUsers] = useState([]);
  const [typingUser,setTypingUser] = useState(false);
  const [socket,setSocket] = useState(null);
  const [mobileOpen,setMobileOpen] = useState(true);
  const [notice,setNotice] = useState("");

  const loadConversations = useCallback(async () => {
    try { const {data}=await api.get("/conversations"); setConversations(data); }
    catch(error) { setNotice(getError(error)); }
  },[]);

  useEffect(()=>{ loadConversations(); },[loadConversations]);

  useEffect(()=>{
    const token=localStorage.getItem("connectify-token");
    const connection=io(API_URL,{auth:{token},transports:["websocket","polling"]});
    setSocket(connection);
    connection.on("online-users",setOnlineUsers);
    connection.on("new-message",(message)=>{
      setMessages(current=>{
        if (current.some(item=>item._id===message._id)) return current;
        if (selected?._id===message.conversation) return [...current,message];
        return current;
      });
      loadConversations();
    });
    connection.on("typing",({userId,isTyping})=>{
      if (selected?.user?._id===userId) setTypingUser(isTyping);
    });
    connection.on("connect_error",(error)=>setNotice(error.message || "Socket connection failed"));
    return ()=>connection.disconnect();
  },[loadConversations,selected?._id,selected?.user?._id]);

  const openSelected = async (conversation) => {
    setSelected(conversation); setMessages([]); setTypingUser(false); setMobileOpen(false);
    try {
      const {data}=await api.get(`/messages/${conversation._id}`);
      setMessages(data);
    } catch(error) { setNotice(getError(error)); }
  };

  const startChat = async (person) => {
    try {
      const {data}=await api.post(`/conversations/${person._id}`);
      const other=data.participants.find(p=>p._id!==user._id);
      const item={_id:data._id,user:other,lastMessage:null};
      setConversations(current=>[item,...current.filter(c=>c._id!==item._id)]);
      await openSelected(item);
    } catch(error) { setNotice(getError(error)); }
  };

  const searchUsers = async (query) => {
    if (!query.trim()) { setResults([]); return; }
    try { const {data}=await api.get(`/users?search=${encodeURIComponent(query)}`); setResults(data); }
    catch(error) { setNotice(getError(error)); }
  };

  const sendMessage = (text) => {
    if (!socket || !selected) return;
    socket.emit("send-message",{conversationId:selected._id,text},(result)=>{
      if (!result?.ok) setNotice(result?.error || "Message could not be sent");
      else loadConversations();
    });
  };

  const handleLogout = () => { socket?.disconnect(); logout(); };

  return (
    <main className="flex h-screen overflow-hidden bg-ink">
      {notice && <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-xl border border-rose-500/20 bg-rose-950 px-4 py-3 text-sm text-rose-200 shadow-xl" onClick={()=>setNotice("")}>{notice} · dismiss</div>}
      <div className={`${mobileOpen?"flex":"hidden"} h-full w-full md:flex md:w-auto`}>
        <Sidebar user={user} conversations={conversations} selectedId={selected?._id} onSelect={openSelected} onSearch={searchUsers} results={results} onStart={startChat} onlineUsers={onlineUsers} onLogout={handleLogout} mobileOpen={mobileOpen} onClose={()=>setMobileOpen(false)}/>
      </div>
      <div className={`${mobileOpen?"hidden":"flex"} min-w-0 flex-1 md:flex`}>
        <ChatWindow user={user} conversation={selected} messages={messages} onSend={sendMessage} socket={socket} onlineUsers={onlineUsers} typingUser={typingUser} onBack={()=>setMobileOpen(true)}/>
      </div>
    </main>
  );
}
