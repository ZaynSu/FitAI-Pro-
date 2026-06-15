"use client";

import { useState } from "react";
import { saveSessionAction, abandonSessionAction } from "@/app/training/actions";
import { isBodyweight } from "@/lib/intensity";

interface SetLog { done: boolean; actual_weight: number | string; actual_reps: number | string }
interface Exercise {
  name: string;
  target_sets: number;
  target_reps: string;
  target_weight?: string;
  set_logs: SetLog[];
}

export function SessionTracker({ session }: { session: any }) {
  const initialExs: Exercise[] = JSON.parse(session.exercisesData);
  const [exercises, setExercises] = useState<Exercise[]>(initialExs);
  const [notes, setNotes] = useState<string>(session.notes ?? "");

  const updateSet = (ei: number, si: number, patch: Partial<SetLog>) => {
    const next = exercises.map((ex, i) => {
      if (i !== ei) return ex;
      return { ...ex, set_logs: ex.set_logs.map((sl, j) => (j === si ? { ...sl, ...patch } : sl)) };
    });
    setExercises(next);
  };

  const totalSets = exercises.reduce((a, e) => a + e.set_logs.length, 0);
  const doneSets = exercises.reduce((a, e) => a + e.set_logs.filter((s) => s.done).length, 0);

  return (
    <div className="space-y-4">
      <div className="rounded-lg p-3 bg-cyan-brand/5 border border-cyan-brand/30 text-cyan-brand">
        🎯 <b>正在进行:{session.planName ?? "训练"}</b> · 部位:{session.targetMuscle ?? "—"} · 开始于 {new Date(session.createdAt).toISOString().slice(0, 16).replace("T", " ")}
      </div>
      <div className="text-slate-400 text-sm">进度 {doneSets}/{totalSets} 组</div>

      <form action={saveSessionAction} className="space-y-4">
        <input type="hidden" name="sessionId" value={session.id} />
        {exercises.map((ex, ei) => {
          const exDone = ex.set_logs.filter((s) => s.done).length;
          const bw = isBodyweight(ex.name); // 徒手动作 → 不填重量
          return (
            <div key={ei} className="card">
              <div className="font-display text-lg text-slate-100">
                💪 {ex.name}
                {bw && <span className="text-xs text-mint-brand ml-2 font-normal">徒手</span>}
              </div>
              <div className="text-xs text-slate-500">
                目标:{ex.target_sets} 组 × {ex.target_reps}{!bw && ex.target_weight ? ` · ${ex.target_weight}kg` : ""} · 已完成 {exDone}/{ex.set_logs.length}
              </div>
              {/* 列头引导 */}
              <div className="grid grid-cols-12 gap-2 text-[10px] text-slate-500 mt-2 px-1">
                <span className="col-span-1 text-center">完成</span>
                <span className="col-span-2">组次</span>
                {bw ? (
                  <span className="col-span-6">次数 / 秒数</span>
                ) : (
                  <>
                    <span className="col-span-3">重量(kg)</span>
                    <span className="col-span-3">次数</span>
                  </>
                )}
              </div>
              <div className="mt-1 space-y-2">
                {ex.set_logs.map((sl, si) => {
                  const w = Number(sl.actual_weight) || 0;
                  const r = Number(sl.actual_reps) || 0;
                  return (
                    <div key={si} className="grid grid-cols-12 gap-2 items-center text-sm">
                      <label className="col-span-1 flex justify-center">
                        <input
                          type="checkbox"
                          name={`done_${ei}_${si}`}
                          checked={sl.done}
                          onChange={(e) => updateSet(ei, si, { done: e.target.checked })}
                          className="accent-mint-brand w-5 h-5"
                        />
                      </label>
                      <div className="col-span-2 text-slate-400">第 {si + 1} 组</div>
                      {bw ? (
                        // 徒手: 隐藏重量,重量值固定为 0,只填次数(占更宽)
                        <>
                          <input type="hidden" name={`w_${ei}_${si}`} value="0" />
                          <input
                            name={`r_${ei}_${si}`}
                            value={String(sl.actual_reps) === "0" ? "" : String(sl.actual_reps)}
                            onChange={(e) => updateSet(ei, si, { actual_reps: e.target.value })}
                            className="input col-span-6"
                            placeholder="次数 / 秒数"
                          />
                          <div className="col-span-3 text-mint-brand text-xs">
                            {sl.done && r > 0 ? `✓ ${r} 次` : ""}
                          </div>
                        </>
                      ) : (
                        <>
                          <input
                            name={`w_${ei}_${si}`}
                            value={String(sl.actual_weight) === "0" ? "" : String(sl.actual_weight)}
                            onChange={(e) => updateSet(ei, si, { actual_weight: e.target.value })}
                            className="input col-span-3"
                            placeholder="重量 (kg)"
                          />
                          <input
                            name={`r_${ei}_${si}`}
                            value={String(sl.actual_reps) === "0" ? "" : String(sl.actual_reps)}
                            onChange={(e) => updateSet(ei, si, { actual_reps: e.target.value })}
                            className="input col-span-3"
                            placeholder="次数"
                          />
                          <div className="col-span-3 text-mint-brand text-xs">
                            {sl.done && w > 0 && r > 0 ? `✓ ${w * r} kg` : ""}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        <label className="block">
          <span className="label">训练备注(可选)</span>
          <textarea name="notes" rows={2} className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="今天感觉如何?" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button type="submit" className="btn-ghost">💾 保存进度(继续训练)</button>
          <button type="submit" name="finish" value="1" className="btn-primary">🎉 完成本次训练</button>
        </div>
      </form>

      <form action={abandonSessionAction} className="text-center">
        <input type="hidden" name="id" value={session.id} />
        <button className="text-rose-brand/80 text-xs">❌ 放弃本次训练(清除所有打卡数据)</button>
      </form>
    </div>
  );
}
