"use client";

import { useState, useRef, useEffect } from "react";

interface Msg { role: "user" | "assistant"; content: string }

export function ChatBox({
  module,
  initial,
  starters,
  placeholder,
  height = 460,
}: {
  module: string;
  initial: Msg[];
  starters?: string[];
  placeholder?: string;
  height?: number;
}) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ module, messages: next, save: true }),
      });
      if (!res.body) throw new Error("无响应体");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: acc }]);
      }
    } catch (e: any) {
      setMessages([...next, { role: "assistant", content: `[请求失败] ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const clearAll = async () => {
    if (!confirm("清空全部对话?")) return;
    await fetch(`/api/chat/clear?module=${module}`, { method: "POST" });
    setMessages([]);
  };

  return (
    <div className="card flex flex-col" style={{ minHeight: height + 60 }}>
      <div className="flex-1 overflow-y-auto space-y-3 pr-1" style={{ maxHeight: height }}>
        {messages.length === 0 ? (
          <div className="text-slate-500 text-sm text-center py-12">暂无对话,可点击下方快速提问或输入问题</div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
              <div
                className={`inline-block max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-cyan-brand/20 border border-cyan-brand/40 text-slate-100"
                    : "bg-ink-900/60 border border-ink-600 text-slate-200"
                }`}
              >
                {m.content || (loading && i === messages.length - 1 ? "思考中…" : "")}
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {starters && messages.length === 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {starters.map((s) => (
            <button key={s} onClick={() => send(s)} className="pill border border-ink-600 hover:border-cyan-brand/60 text-slate-300 text-xs">
              {s}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mt-3 flex gap-2">
        <input
          className="input flex-1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder ?? "向 AI 提问..."}
          disabled={loading}
        />
        <button className="btn-primary" disabled={loading}>{loading ? "..." : "发送"}</button>
        {messages.length > 0 && (
          <button type="button" onClick={clearAll} className="btn-ghost text-rose-brand/80">🗑</button>
        )}
      </form>
    </div>
  );
}
