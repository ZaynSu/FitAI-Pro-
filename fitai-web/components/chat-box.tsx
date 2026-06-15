"use client";

import { useState, useRef, useEffect } from "react";

interface Msg { role: "user" | "assistant"; content: string }

export function ChatBox({
  module,
  initial,
  starters,
  placeholder,
  height = 460,
  intro,
  onResponse,
}: {
  module: string;
  initial: Msg[];
  starters?: string[];
  placeholder?: string;
  height?: number;
  /** 功能说明 — 空对话时作为引导 banner 显示 */
  intro?: { title: string; desc: string };
  /** 流式完成后回调(最新一轮用户提问 + AI 回复) — 给训练页即时解析计划用 */
  onResponse?: (assistantText: string, userText: string) => void;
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
      // 流式完成 → 通知父组件最新一轮(用于训练页即时解析计划)
      if (acc) onResponse?.(acc, content);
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
          <div className="py-6">
            {intro ? (
              <div className="text-center px-4">
                <p className="text-cyan-brand font-bold">{intro.title}</p>
                <p className="text-slate-400 text-sm mt-2 leading-relaxed">{intro.desc}</p>
                <p className="text-slate-500 text-xs mt-4">👇 点下方快捷提问，或直接输入问题</p>
              </div>
            ) : (
              <div className="text-slate-500 text-sm text-center">暂无对话，可点击下方快捷提问或输入问题</div>
            )}
          </div>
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

      {/* 快捷提问 — 始终可见，既是功能提示又是一键提问 */}
      {starters && starters.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] text-slate-500 mb-1.5">💡 快捷提问（点击直接问）</p>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" style={{ scrollbarWidth: "thin" }}>
            {starters.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                disabled={loading}
                className="pill border border-ink-600 hover:border-cyan-brand/60 active:border-cyan-brand text-slate-300 text-xs whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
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
