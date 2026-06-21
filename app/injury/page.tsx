"use client";
// 伤病筛查 — 复刻 pages/3_伤病筛查.py
// 填写症状(表单直接出结果) / 深度筛查(继承症状评估上下文继续多轮对话)
// 数据层改手机本地 IndexedDB，页面改客户端组件 (useLocalData)
import { loadChat } from "@/lib/chat";
import { ChatBox } from "@/components/chat-box";
import { InjuryForm } from "@/components/injury-form";
import { Tabs } from "@/components/tabs";
import { useLocalData, LoadingShell } from "@/lib/use-local-data";

const QUICK_QS = [
  "🦵 膝盖深蹲时疼痛怎么办？", "🧊 RICE 原则是什么？", "💪 肩袖损伤如何康复？",
  "🔙 腰痛能继续训练吗？", "🩹 拉伸能缓解酸痛吗？", "⏱️ 受伤后多久能恢复训练？",
];

export default function InjuryPage() {
  const { data, loading } = useLocalData(async () => {
    const history = await loadChat("injury", 100);
    return { history };
  });

  if (loading || !data) return <LoadingShell />;
  const history = data.history;
  const hasContext = history.length > 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-rose-brand to-amber-400 bg-clip-text text-transparent">
          🩺 伤病筛查
        </h1>
        <p className="text-slate-400 text-sm mt-2">填写症状 → 直接出 AI 评估 → 需要时进「深度筛查」继续追问（不替代医生诊断）</p>
      </header>

      <Tabs
        defaultValue="form"
        items={[
          { value: "form", label: "📋 填写症状" },
          { value: "deep", label: "💬 深度筛查" },
        ]}
      >
        {{
          form: <InjuryForm />,
          deep: (
            <ChatBox
              module="injury"
              initial={history as any}
              starters={QUICK_QS}
              placeholder="基于你的症状评估继续追问…"
              height={440}
              intro={{
                title: "💬 深度筛查 · 多轮对话",
                desc: hasContext
                  ? "已读取你在「填写症状」里的评估，可基于它继续追问康复细节、替代动作、何时复查等。"
                  : "先在「填写症状」里做一次评估，这里就能基于结果继续深入；也可以直接提问通用伤病问题。注意：不替代医生诊断。",
              }}
            />
          ),
        }}
      </Tabs>
    </div>
  );
}
