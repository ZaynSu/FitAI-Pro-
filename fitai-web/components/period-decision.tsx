"use client";

import { useState, useEffect } from "react";
import { periodDecisionAction } from "@/app/training/actions";
import { localTodayIso } from "@/lib/dates";

/** 经期决策卡 — 仅女性用户、今日有训练时显示 */
export function PeriodDecisionCard({ status }: { status: string }) {
  const today = localTodayIso();
  const storageKey = `period_dismissed_${today}`;
  const [dismissed, setDismissed] = useState<boolean | null>(null); // null = 未初始化(避免 SSR 闪烁)

  useEffect(() => {
    setDismissed(sessionStorage.getItem(storageKey) === "1");
  }, [storageKey]);

  if (dismissed !== false) return null;
  const dismiss = () => {
    sessionStorage.setItem(storageKey, "1");
    setDismissed(true);
  };

  if (status === "in_period") {
    return (
      <section className="rounded-xl border border-pink-400/40 bg-pink-400/5 p-4">
        <p className="text-pink-300 font-bold">🌸 今天处于预测经期内</p>
        <p className="text-slate-300 text-sm mt-2 leading-relaxed">
          建议：根据自己身体状态决定是否训练。如经期反应较强烈（痛经、头晕、量大），建议休息或只做轻度瑜伽/拉伸。如状态良好，可降低训练强度（重量减少 30%）继续。
        </p>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <form action={periodDecisionAction} onSubmit={dismiss}>
            <input type="hidden" name="decision" value="rest" />
            <button className="btn-ghost w-full">✅ 我决定休息（今天）</button>
          </form>
          <button onClick={dismiss} className="btn-primary w-full">💪 状态良好，继续训练</button>
        </div>
      </section>
    );
  }
  if (status.startsWith("pre_")) {
    const d = status.split("_")[1];
    return (
      <section className="rounded-xl border border-pink-400/40 bg-pink-400/5 p-4">
        <p className="text-pink-300 font-bold">🌸 预测经期将在 {d} 天内开始</p>
        <p className="text-slate-300 text-sm mt-2">如果经期已提前到来，可以点击下方按钮记录并把今天改为休息。</p>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <form action={periodDecisionAction} onSubmit={dismiss}>
            <input type="hidden" name="decision" value="started" />
            <button className="btn-ghost w-full">🌸 经期已开始（今天）</button>
          </form>
          <button onClick={dismiss} className="btn-primary w-full">继续训练</button>
        </div>
      </section>
    );
  }
  if (status.startsWith("post_")) {
    const d = status.split("_")[1];
    return (
      <section className="rounded-xl border border-cyan-brand/30 bg-cyan-brand/5 p-4">
        <p className="text-cyan-brand font-bold">🌸 预测经期已结束 {d} 天</p>
        <p className="text-slate-300 text-sm mt-2">如果经期还没结束，可以记录。如已结束，建议本周从轻量训练开始。</p>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <form action={periodDecisionAction} onSubmit={dismiss}>
            <input type="hidden" name="decision" value="rest" />
            <button className="btn-ghost w-full">🌸 经期还在进行</button>
          </form>
          <form action={periodDecisionAction} onSubmit={dismiss}>
            <input type="hidden" name="decision" value="ended" />
            <input type="hidden" name="days" value={d} />
            <button className="btn-primary w-full">已结束，继续训练</button>
          </form>
        </div>
      </section>
    );
  }
  return null;
}
