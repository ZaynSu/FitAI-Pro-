"use client";

import { useState, useMemo, type FormEvent } from "react";
import { savePlanFromAiAction } from "@/app/training/actions";

const WEEKDAY_NAMES = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

interface DayData { muscle_group: string; is_rest: boolean; exercises: { name: string; sets: number; reps: string }[] }

export function AiPlanSaver({ aiText, userQuestion, parsed, onSaved }: {
  aiText: string;
  userQuestion: string;
  parsed: { plan_type: string; days_data: Record<string, DayData> };
  /** 保存成功后通知父页面刷新（计划库才能看到新计划） */
  onSaved?: () => void;
}) {
  const totalEx = useMemo(() => Object.values(parsed.days_data).reduce((a, d) => a + (d.exercises?.length ?? 0), 0), [parsed]);
  const [keep, setKeep] = useState<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    if (parsed.plan_type === "weekly") {
      for (const [k, d] of Object.entries(parsed.days_data)) {
        d.exercises?.forEach((_, i) => { m[`${k}_${i}`] = true; });
      }
    } else {
      parsed.days_data.single?.exercises?.forEach((_, i) => { m[`single_${i}`] = true; });
    }
    return m;
  });
  const [planType, setPlanType] = useState(parsed.plan_type);
  const [name, setName] = useState(() => {
    const d = new Date();
    return `AI计划_${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}_${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;
  });

  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);

  const toggleAll = (v: boolean) => {
    const m: Record<string, boolean> = {};
    for (const k of Object.keys(keep)) m[k] = v;
    setKeep(m);
  };
  const keepStr = Object.keys(keep).filter((k) => keep[k]).join(",");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending || saved) return;
    const fd = new FormData(e.currentTarget);
    setPending(true);
    Promise.resolve(savePlanFromAiAction(fd))
      .then(() => { setSaved(true); onSaved?.(); })
      .catch(() => setSaved(false))
      .finally(() => setPending(false));
  };

  if (!totalEx) {
    return (
      <div className="card text-amber-300 text-sm">
        ⚠️ AI 回复中没识别出训练动作,请重新让 AI 生成更明确的计划
      </div>
    );
  }

  const renderDay = (key: string, day: DayData, label?: string) => {
    if (day.is_rest || !day.exercises?.length) return null;
    return (
      <div key={key}>
        {label && <p className="text-cyan-brand font-bold text-sm mt-3">{label}({day.muscle_group})</p>}
        <ul className="space-y-1 mt-1">
          {day.exercises.map((ex, i) => {
            const id = `${key}_${i}`;
            return (
              <li key={i} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!keep[id]}
                  onChange={(e) => setKeep({ ...keep, [id]: e.target.checked })}
                  className="accent-cyan-brand"
                />
                <span className={keep[id] ? "text-slate-200" : "text-slate-500 line-through"}>
                  {ex.name} · {ex.sets}组 × {ex.reps}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-3 border-mint-brand/30">
      <p className="text-mint-brand font-bold">💾 把最新 AI 计划保存到模板库</p>

      <input type="hidden" name="aiText" value={aiText} />
      <input type="hidden" name="userQuestion" value={userQuestion} />
      <input type="hidden" name="keepSet" value={keepStr} />
      <input type="hidden" name="planType" value={planType} />

      {/* 概览 */}
      {parsed.plan_type === "weekly" ? (
        <div className="text-sm text-slate-300">
          📅 一周计划 · 共 <span className="text-mint-brand font-bold">{totalEx}</span> 个动作
        </div>
      ) : (
        <div className="text-sm text-slate-300">
          📋 单日计划 · 部位:<span className="text-mint-brand">{parsed.days_data.single?.muscle_group ?? "未指定"}</span> · 共 <span className="text-mint-brand font-bold">{totalEx}</span> 个动作
        </div>
      )}

      <details>
        <summary className="cursor-pointer text-slate-300 text-sm">👀 查看 / 编辑动作列表(不勾的将剔除)</summary>
        <div className="mt-2">
          <div className="flex gap-2 mb-2">
            <button type="button" onClick={() => toggleAll(true)} className="text-xs px-2 py-1 rounded border border-cyan-brand/40 text-cyan-brand">☑ 全部勾选</button>
            <button type="button" onClick={() => toggleAll(false)} className="text-xs px-2 py-1 rounded border border-ink-600 text-slate-300">☐ 全部取消</button>
          </div>
          {parsed.plan_type === "weekly"
            ? Array.from({ length: 7 }).map((_, w) => renderDay(String(w), parsed.days_data[String(w)] ?? { muscle_group: "休息", is_rest: true, exercises: [] }, WEEKDAY_NAMES[w]))
            : renderDay("single", parsed.days_data.single ?? { muscle_group: "训练", is_rest: false, exercises: [] })}
        </div>
      </details>

      <div className="grid md:grid-cols-2 gap-3 items-end">
        <label>
          <span className="label">计划名称</span>
          <input className="input" name="planName" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div>
          <span className="label">计划类型</span>
          <div className="flex gap-1">
            <button type="button" onClick={() => setPlanType("single")} className={`flex-1 px-3 py-2 rounded text-sm ${planType === "single" ? "bg-cyan-brand/20 text-cyan-brand border border-cyan-brand/40" : "bg-ink-700/40 text-slate-300 border border-ink-600"}`}>📋 单日</button>
            <button type="button" onClick={() => setPlanType("weekly")} className={`flex-1 px-3 py-2 rounded text-sm ${planType === "weekly" ? "bg-cyan-brand/20 text-cyan-brand border border-cyan-brand/40" : "bg-ink-700/40 text-slate-300 border border-ink-600"}`}>📅 一周</button>
          </div>
        </div>
      </div>

      {saved ? (
        <div className="w-full text-center py-2.5 rounded-xl border border-mint-brand/50 bg-mint-brand/10 text-mint-brand font-bold">
          ✅ 已保存到计划库 · 去「📋 计划库」查看
        </div>
      ) : (
        <button className="btn-primary w-full" disabled={pending}>
          {pending ? "保存中…" : "💾 保存为计划模板"}
        </button>
      )}
    </form>
  );
}
