import { Loader2, Send, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, getError } from "../services/api";

const INITIAL_MESSAGE = {
  id: "welcome",
  role: "assistant",
  text: "Hi! I'm Connectify AI ✨ Ask me anything, draft a message, translate text, or brainstorm ideas!"
};

const QUICK_PROMPTS = [
  "Write a friendly birthday wish",
  "Summarize a project update",
  "Translate 'How are you?' to Tamil"
];

export default function AIAssistantModal({ onClose }) {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendPrompt = async (promptText) => {
    const clean = (promptText ?? input).trim();
    if (!clean || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: "user", text: clean };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const { data } = await api.post("/ai/chat", {
        message: clean,
        history: nextHistory
          .filter((m) => m.id !== "welcome")
          .map(({ role, text }) => ({ role, text }))
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: data.reply }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: `⚠️ ${getError(err)}`
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendPrompt();
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-[600px] max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-violet-500/30 bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-violet-600/25 to-indigo-600/25 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-purple-400 to-violet-600 text-white shadow-lg">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="font-bold text-white">Connectify AI</h2>
              <p className="text-[11px] text-violet-200/80">Powered by Gemini</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMessages([INITIAL_MESSAGE])}
              title="Clear AI chat"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <Trash2 size={16} />
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "rounded-br-sm bg-gradient-to-br from-violet-600 to-indigo-600 text-white"
                    : "rounded-bl-sm border border-white/10 bg-ink/80 text-slate-100"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-white/10 bg-ink/80 px-4 py-2.5 text-xs text-violet-300">
                <Loader2 size={14} className="animate-spin" />
                Thinking...
              </div>
            </div>
          )}

          {messages.length === 1 && !loading && (
            <div className="flex flex-wrap gap-2 pt-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendPrompt(q)}
                  className="rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-xs text-violet-200 transition hover:bg-violet-500/20"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-white/10 p-3.5">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Connectify AI..."
            maxLength={2000}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-ink px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-400 to-violet-600 text-white transition hover:opacity-90"
          >
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}
