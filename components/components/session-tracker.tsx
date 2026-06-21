"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveSessionAction, abandonSessionAction } from "@/app/training/actions";
import { isBodyweight } from "@/lib/intensity";
import { ActionButton } from "./action-button";

interface SetLog { done: boolean; actual_weight: number | string; actual_reps: number | string }
interface Exercise {
  name: string;
  target_sets: number;
  target_reps: string;
  target_weight?: string;
  set_logs: SetLog[];
}

export function SessionTracker({ session, onChanged }: { session: any; onChanged?: () => void }) {
  const router = useRouter();
  const initialExs: Exercise[] = JSON.parse(session.exercisesData);
  const [exercises, setExercises] = useState<Exercise[]>(initialExs);
  const [notes, setNotes] = useState<string>(session.notes ?? "");
  const [busy, setBusy] = useState<null | "save" | "finish">(null);
  const [toast, setToast] = useState<string | null>(null);

  const updateSet = (ei: number, si: number, patch: Partial<SetLog>) => {
    const next = exercises.map((ex, i) => {
      if (i !== ei) return ex;
      return { ...ex, set_logs: ex.set_logs.map((sl, j) => (j === si ? { ...sl, ...patch } : sl)) };
    });
    setExercises(next);
  };

  const totalSets = exercises.reduce((a, e) => a + e.set_logs.length, 0);
  const doneSets = exercises.reduce((a, e) => a + e.set_logs.filter((s) => s.done).length, 0);

  const doSave = async (finish: boolean) => {
    if (busy) return;
    setBusy(finish ? "finish" : "save");
    try {
      const fd = new FormData();
      fd.set("sessionId", String(session.id));
      if (finish) fd.set("finish", "1");
      fd.set("notes", notes);
      exercises.forEach((ex, ei) => ex.set_logs.forEach((sl, si) => {
        if (sl.done) fd.set(`done_${ei}_${si}`, "on");
        fd.set(`w_${ei}_${si}`, String(sl.actual_weight ?? ""));
        fd.set(`r_${ei}_${si}`, String(sl.actual_reps ?? ""));
      }));
      await saveSessionAction(fd);
      if (finish) {
        onChanged?.();
        router.push("/training?tab=report");
      } else {
        setToast("✅ 进度已保存");
        setTimeout(() => setToast(null), 2000);
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg p-3 bg-cyan-brand/5 border border-cyan-brand/30 text-cyan-brand">
        🎯 <b>正在进行:{session.planName ?? "训练"}</b> · 部位:{session.targetMuscle ?? "—"} · 开始于 {new Date(session.createdAt).toISOString().slice(0, 16).replace("T", " ")}
      </div>
      <div className="text-slate-400 text-sm">进度 {doneSets}/{totalSets} 组</div>

      <div className="space-y-4" style={busy ? { opacity: 0.7, pointerEvents: "none" } : undefined}>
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
                          checked={sl.done}
                          onChange={(e) => updateSet(ei, si, { done: e.target.checked })}
                          className="accent-mint-brand w-5 h-5"
                        />
                      </label>
                      <div className="col-span-2 text-slate-400">第 {si + 1} 组</div>
                      {bw ? (
                        <>
                          <input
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
                            value={String(sl.actual_weight) === "0" ? "" : String(sl.actual_weight)}
                            onChange={(e) => updateSet(ei, si, { actual_weight: e.target.value })}
                            className="input col-span-3"
                            placeholder="重量 (kg)"
                          />
                          <input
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
          <textarea rows={2} className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="今天感觉如何?" />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => doSave(false)} disabled={!!busy} className="btn-ghost">
          {busy === "save" ? "保存中…" : "💾 保存进度(继续训练)"}
        </button>
        <button type="button" onClick={() => doSave(true)} disabled={!!busy} className="btn-primary">
          {busy === "finish" ? "结算中…" : "🎉 完成本次训练"}
        </button>
      </div>

      {toast && (
        <div className="text-center text-mint-brand text-sm">{toast}</div>
      )}

      <div className="text-center">
        <ActionButton
          action={abandonSessionAction}
          fields={{ id: session.id }}
          confirm="确定放弃本次训练?所有打卡数据会被清除"
          onDone={onChanged}
          className="text-rose-brand/80 text-xs"
        >
          ❌ 放弃本次训练(清除所有打卡数据)
        </ActionButton>
      </div>
    </div>
  );
}
