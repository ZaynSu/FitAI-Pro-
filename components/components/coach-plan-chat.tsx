"use client";

import { useState } from "react";
import { ChatBox } from "./chat-box";
import { AiPlanSaver } from "./ai-plan-saver";
import { parseAiPlanSmart } from "@/lib/plan-parser";

interface Msg { role: "user" | "assistant"; content: string }

/**
 * AI 教练 tab — ChatBox + 即时计划解析。
 * AI 流式回复完成后,立刻在客户端解析,若含训练计划就显示「保存为计划模板」,
 * 不再需要跳页/刷新才识别。
 */
export function CoachPlanChat({
  initial,
  starters,
  initialLatest,
  onSaved,
}: {
  initial: Msg[];
  starters: string[];
  /** 服务端预解析的最近一轮(页面加载时若历史里已有计划) */
  initialLatest?: { aiText: string; userText: string } | null;
  /** 保存计划成功后刷新页面数据(计划库) */
  onSaved?: () => void;
}) {
  const [latest, setLatest] = useState<{ aiText: string; userText: string } | null>(initialLatest ?? null);

  const parsed = latest ? parseAiPlanSmart(latest.aiText, latest.userText) : null;
  const hasPlan = parsed && Object.values(parsed.days_data).some((d) => d.exercises?.length);

  return (
    <div className="space-y-4">
      <ChatBox
        module="training"
        initial={initial}
        starters={starters}
        placeholder="例如：我是新手，每周练3天，目标增肌"
        height={440}
        intro={{
          title: "🤖 AI 私人教练 · 流式对话",
          desc: "已自动记住你的档案 / PR / 在用补剂 / 伤病史，可问训练计划、动作要点、增肌减脂、突破瓶颈等任何问题。当回复里含完整训练计划时，下方会自动出现「保存为计划模板」按钮，一键存进计划库。",
        }}
        onResponse={(aiText, userText) => setLatest({ aiText, userText })}
      />
      {/* AiPlanSaver 用 latest 作 key — 每轮新回复重建,重置内部勾选/保存状态 */}
      {hasPlan && parsed && (
        <AiPlanSaver key={latest!.aiText.slice(0, 32)} aiText={latest!.aiText} userQuestion={latest!.userText} parsed={parsed} onSaved={onSaved} />
      )}
    </div>
  );
}
