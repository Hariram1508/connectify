import { ArrowLeft, Send, Smile } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";

export default function ChatWindow({ user, conversation, messages, onSend, socket, onlineUsers, typingUser, onBack }) {
  const [text, setText] = useState("");
  const bottomRef = useRef(null);
  const otherUser = conversation?.user;

  useEffect(()=>{ bottomRef.current?.scrollIntoView({ behavior: "smooth" }); },[messages,typingUser]);

  useEffect(()=>{
    if (!socket || !conversation?._id) return;
    socket.emit("join-conversation", conversation._id);
    return () => socket.emit("typing", { conversationId: conversation._id, isTyping: false });
  },[socket,conversation?._id]);

  const updateText = (value) => {
    setText(value);
    if (socket && conversation?._id) socket.emit("typing", { conversationId: conversation._id, isTyping: Boolean(value.trim()) });
  };

  const submit = (event) => {
    event.preventDefault();
    const clean = text.trim();
    if (!clean || !conversation) return;
    onSend(clean);
    setText("");
    socket?.emit("typing", { conversationId: conversation._id, isTyping: false });
  };

  if (!conversation) return (
    <div className="hidden flex-1 flex-col items-center justify-center bg-ink px-6 text-center md:flex">
      <div className="mb-5 grid h-20 w-20 place-items-center rounded-3xl bg-violet-500/10 text-violet-300"><Smile size={38}/></div>
      <h2 className="text-xl font-bold text-white">Your messages, all in one place</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">Choose a conversation or search for someone to start chatting in real time.</p>
    </div>
  );

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-ink">
      <header className="flex items-center gap-3 border-b border-white/10 bg-panel/70 px-4 py-4 md:px-6">
        <button onClick={onBack} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 md:hidden"><ArrowLeft size={19}/></button>
        <Avatar user={otherUser} online={onlineUsers.includes(otherUser?._id)}/>
        <div><p className="font-semibold text-white">{otherUser?.name}</p><p className="text-xs text-slate-400">{onlineUsers.includes(otherUser?._id)?"Online":"Offline"}</p></div>
        <div className="ml-auto h-2 w-2 rounded-full bg-emerald-400/80"/>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-6 scrollbar-thin md:px-8">
        <div className="mx-auto mb-6 max-w-xs rounded-full bg-white/5 px-4 py-2 text-center text-[11px] text-slate-500">This is the beginning of your conversation with {otherUser?.name}.</div>
        {messages.map((message)=>
          <div key={message._id} className={`flex ${message.sender?._id===user._id?"justify-end":"justify-start"}`}>
            <div className={`max-w-[82%] rounded-2xl px-4 py-3 shadow-lg md:max-w-[65%] ${message.sender?._id===user._id?"rounded-br-md bg-accent text-white":"rounded-bl-md border border-white/10 bg-panel text-slate-100"}`}>
              <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.text}</p>
              <p className={`mt-1 text-right text-[10px] ${message.sender?._id===user._id?"text-violet-100/70":"text-slate-500"}`}>{new Date(message.createdAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</p>
            </div>
          </div>
        )}
        {typingUser && <div className="text-xs italic text-slate-500">{otherUser?.name} is typing...</div>}
        <div ref={bottomRef}/>
      </div>

      <form onSubmit={submit} className="border-t border-white/10 bg-panel/70 p-4 md:px-6">
        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-ink p-2 focus-within:border-violet-500/60">
          <input value={text} onChange={e=>updateText(e.target.value)} placeholder="Write a message..." maxLength={4000} className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-slate-600"/>
          <span className="hidden text-[10px] text-slate-600 sm:block">{text.length}/4000</span>
          <button disabled={!text.trim()} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-white transition hover:bg-violet-500"><Send size={17}/></button>
        </div>
      </form>
    </section>
  );
}
