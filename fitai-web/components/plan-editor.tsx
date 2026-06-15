"use client";

import { useState } from "react";
import { ExerciseRowEditor, type EditExercise } from "./exercise-row-editor";

const WEEKDAY_NAMES = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
// 常用部位建议(datalist),用户也可自由输入任意组合,如"胸+肩+三头"
const MUSCLE_OPTIONS = ["胸", "背", "腿", "肩", "臂", "二头", "三头", "核心", "臀", "胸+三头", "背+二头", "肩+腹", "腿+臀", "胸+肩", "推", "拉", "上肢", "下肢", "全身", "其他"];

interface DayData { muscle_group: string; is_rest: boolean; exercises: EditExercise[] }

export function PlanEditor({ initialName = "", initialDesc = "", initialType = "single", initialDays }: {
  initialName?: string; initialDesc?: string; initialType?: string; initialDays?: any;
}) {
  const [name, setName] = useState(initialName);
  const [desc, setDesc] = useState(initialDesc);
  const [planType, setPlanType] = useState<string>(initialType);
  const [days, setDays] = useState<Record<string, DayData>>(() => {
    if (initialDays && Object.keys(initialDays).length) return initialDays;
    if (initialType === "single") return { single: { muscle_group: "胸", is_rest: false, exercises: [] } };
    const out: Record<string, DayData> = {};
    for (let w = 0; w < 7; w++) out[String(w)] = { muscle_group: "未指定", is_rest: true, exercises: [] };
    return out;
  });

  const switchType = (t: string) => {
    setPlanType(t);
    if (t === "single") {
      setDays({ single: { muscle_group: "胸", is_rest: false, exercises: [] } });
    } else {
      const out: Record<string, DayData> = {};
      for (let w = 0; w < 7; w++) out[String(w)] = { muscle_group: "未指定", is_rest: true, exercises: [] };
      setDays(out);
    }
  };

  const updateDay = (key: string, patch: Partial<DayData>) => {
    setDays({ ...days, [key]: { ...days[key], ...patch } });
  };

  return (
    <div className="space-y-3">
      <input type="hidden" name="daysData" value={JSON.stringify(days)} />
      <input type="hidden" name="planType" value={planType} />
      <div className="grid md:grid-cols-3 gap-3">
        <label className="md:col-span-2">
          <span className="label">计划名称</span>
          <input className="input" name="planName" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <div>
          <span className="label">计划类型</span>
          <div className="flex gap-1">
            <button type="button" onClick={() => switchType("single")} className={`flex-1 px-3 py-2 rounded ${planType === "single" ? "bg-cyan-brand/20 text-cyan-brand border border-cyan-brand/40" : "bg-ink-700/40 text-slate-300 border border-ink-600"}`}>📋 单日</button>
            <button type="button" onClick={() => switchType("weekly")} className={`flex-1 px-3 py-2 rounded ${planType === "weekly" ? "bg-cyan-brand/20 text-cyan-brand border border-cyan-brand/40" : "bg-ink-700/40 text-slate-300 border border-ink-600"}`}>📅 一周</button>
          </div>
        </div>
      </div>
      <label className="block">
        <span className="label">计划描述(可选)</span>
        <textarea className="input" name="description" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} />
      </label>

      {planType === "single" ? (
        <SingleDayEditor day={days.single} update={(p) => updateDay("single", p)} showRest={false} />
      ) : (
        <div className="space-y-2">
          <p className="text-slate-300 text-sm font-bold">逐日设置:</p>
          {Array.from({ length: 7 }).map((_, w) => {
            const key = String(w);
            const day = days[key];
            return (
              <details key={w} className="card">
                <summary className="cursor-pointer">
                  {WEEKDAY_NAMES[w]}:{day.is_rest ? "休息" : day.muscle_group}
                </summary>
                <SingleDayEditor day={day} update={(p) => updateDay(key, p)} prefix={`w${w}`} />
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SingleDayEditor({ day, update, prefix = "single", showRest = true }: { day: DayData; update: (p: Partial<DayData>) => void; prefix?: string; showRest?: boolean }) {
  return (
    <div className="space-y-2 mt-2">
      <div className={`grid ${showRest ? "grid-cols-3" : "grid-cols-1"} gap-2 items-end`}>
        <label className={showRest ? "col-span-2" : ""}>
          <span className="label">训练部位（可自由输入/组合）</span>
          <input
            className="input"
            list={`muscle-opts-${prefix}`}
            value={day.muscle_group === "未指定" ? "" : day.muscle_group}
            onChange={(e) => update({ muscle_group: e.target.value || "未指定" })}
            placeholder="如 胸+肩+三头"
          />
          <datalist id={`muscle-opts-${prefix}`}>
            {MUSCLE_OPTIONS.map((m) => <option key={m} value={m} />)}
          </datalist>
        </label>
        {/* 休息日勾选仅在周计划里有意义(某天休息);单日计划要休息直接不建即可 */}
        {showRest && (
          <label className="flex items-center gap-2 pb-2 text-sm text-slate-300">
            <input type="checkbox" checked={day.is_rest} onChange={(e) => update({ is_rest: e.target.checked })} />
            休息日
          </label>
        )}
      </div>
      {!day.is_rest && (
        <ExerciseRowEditorWrapper
          exes={day.exercises}
          onChange={(exes) => update({ exercises: exes })}
        />
      )}
    </div>
  );
}

function ExerciseRowEditorWrapper({ exes, onChange }: { exes: EditExercise[]; onChange: (exes: EditExercise[]) => void }) {
  const update = (i: number, patch: Partial<EditExercise>) => {
    const next = [...exes];
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const add = () => onChange([...exes, { name: "新动作", sets: 3, reps: "10", weight: "" }]);
  const remove = (i: number) => onChange(exes.filter((_, idx) => idx !== i));
  return (
    <div className="space-y-2">
      {exes.length === 0 && <div className="text-slate-500 text-xs">还没有动作,点下方添加</div>}
      {/* 列头标签 — 明确每列填什么 */}
      {exes.length > 0 && (
        <div className="grid grid-cols-12 gap-1 text-[10px] text-slate-500 px-1">
          <span className="col-span-5">动作名</span>
          <span className="col-span-2 text-center">组数</span>
          <span className="col-span-2 text-center">次数</span>
          <span className="col-span-2 text-center">重量kg</span>
          <span className="col-span-1" />
        </div>
      )}
      {exes.map((ex, i) => (
        <div key={i} className="grid grid-cols-12 gap-1 items-center">
          <input className="input col-span-5" value={ex.name} onChange={(e) => update(i, { name: e.target.value })} placeholder="如 高位下拉" />
          <input className="input col-span-2 text-center" type="number" value={ex.sets} onChange={(e) => update(i, { sets: Number(e.target.value) || 1 })} min={1} max={20} placeholder="组" />
          <input className="input col-span-2 text-center" value={ex.reps} onChange={(e) => update(i, { reps: e.target.value })} placeholder="如 8-12" />
          <input className="input col-span-2 text-center" value={ex.weight ?? ""} onChange={(e) => update(i, { weight: e.target.value })} placeholder="选填" />
          <button type="button" onClick={() => remove(i)} className="text-rose-brand text-sm col-span-1">✕</button>
        </div>
      ))}
      <button type="button" onClick={add} className="btn-ghost w-full text-sm">➕ 添加动作</button>
    </div>
  );
}
