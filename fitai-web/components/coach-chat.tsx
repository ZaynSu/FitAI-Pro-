"use client";

import { useState, useRef, useEffect } from "react";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

const STARTERS = [
  "我下个月想突破卧推 PR，给我一份训练计划",
  "我的肩部容易疲劳，下次推日要怎么调整？",
  "结合我的补剂清单，训后该怎么吃？",
  "我状态一般，今天训练强度怎么定？",
];

export function CoachChat() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "你好，我已经读了你的档案、PR、补剂和最近的训练记录。直接问我吧。" },
  ]);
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
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (!res.body) throw new Error("无响应体");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: acc }]);
      }
    } catch (e: any) {
      setMessages([...next, { role: "assistant", content: `[请求失败] ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card flex flex-col" style={{ minHeight: 520 }}>
      <div className="flex-1 overflow-y-auto space-y-3 pr-1" style={{ maxHeight: 460 }}>
        {messages.map((m, i) => (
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
        ))}
        <div ref={endRef} />
      </div>

      {messages.length <= 2 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {STARTERS.map((s) => (
            <button key={s} onClick={() => send(s)} className="pill border border-ink-600 hover:border-cyan-brand/60 text-slate-300 text-xs">
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          className="input flex-1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="问 AI 教练任何问题..."
          disabled={loading}
        />
        <button className="btn-primary" disabled={loading}>
          {loading ? "..." : "发送"}
        </button>
      </form>
    </section>
  );
}
