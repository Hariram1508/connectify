import { LogOut, MessageCircle, Search, Users } from "lucide-react";
import { useState } from "react";
import Avatar from "./Avatar";

export default function Sidebar({ user, conversations, selectedId, onSelect, onSearch, results, onStart, onlineUsers, onLogout, mobileOpen, onClose }) {
  const [query, setQuery] = useState("");
  const change = (value) => { setQuery(value); onSearch(value); };

  return (
    <aside className={`${mobileOpen ? "flex" : "hidden"} md:flex w-full md:w-[340px] shrink-0 flex-col border-r border-white/10 bg-panel`}>
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-accent"><MessageCircle size={21}/></div><div><p className="font-bold text-white">Connectify</p><p className="text-xs text-slate-400">Your conversations</p></div></div>
        <button onClick={onLogout} title="Logout" className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><LogOut size={18}/></button>
      </div>
      <div className="p-4">
        <div className="relative"><Search className="absolute left-3 top-3 text-slate-500" size={17}/><input value={query} onChange={e=>change(e.target.value)} placeholder="Search people..." className="w-full rounded-xl border border-white/10 bg-ink py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-violet-500"/></div>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin px-3 pb-3">
        {query.trim() ? <>
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">People</p>
          {results.map(person=><button key={person._id} onClick={()=>{onStart(person);setQuery("");onSearch("");onClose();}} className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-white/5"><Avatar user={person}/><div className="min-w-0"><p className="truncate font-medium text-white">{person.name}</p><p className="truncate text-xs text-slate-400">{person.email}</p></div></button>)}
          {!results.length && <p className="px-3 py-6 text-center text-sm text-slate-500">No people found</p>}
        </> : <>
          <div className="flex items-center gap-2 px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500"><Users size={14}/> Recent chats</div>
          {conversations.map(item=><button key={item._id} onClick={()=>{onSelect(item);onClose();}} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${selectedId===item._id?"bg-violet-500/15":"hover:bg-white/5"}`}><Avatar user={item.user} online={onlineUsers.includes(item.user?._id)}/><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate font-medium text-white">{item.user?.name || "Unknown user"}</p><span className="text-[10px] text-slate-500">{item.lastMessage ? new Date(item.lastMessage.createdAt).toLocaleDateString() : ""}</span></div><p className="truncate text-xs text-slate-400">{item.lastMessage?.text || "Start a conversation"}</p></div></button>)}
          {!conversations.length && <p className="px-3 py-8 text-center text-sm leading-6 text-slate-500">No conversations yet.<br/>Search for someone to start chatting.</p>}
        </>}
      </div>
      <div className="flex items-center gap-3 border-t border-white/10 p-4"><Avatar user={user}/><div className="min-w-0"><p className="truncate text-sm font-semibold text-white">{user?.name}</p><p className="text-xs text-emerald-400">My account</p></div></div>
    </aside>
  );
}
