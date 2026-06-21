"use client";

import { useState } from "react";

export interface EditExercise { name: string; sets: number; reps: string; weight?: string }

export function ExerciseRowEditor({ initial, hidden }: { initial: EditExercise[]; hidden: string }) {
  const [exes, setExes] = useState<EditExercise[]>(initial);

  const update = (i: number, patch: Partial<EditExercise>) => {
    const next = [...exes];
    next[i] = { ...next[i], ...patch };
    setExes(next);
  };
  const add = () => setExes([...exes, { name: "新动作", sets: 3, reps: "10", weight: "" }]);
  const remove = (i: number) => setExes(exes.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-2 mt-2">
      <input type="hidden" name={hidden} value={JSON.stringify(exes)} />
      {exes.length === 0 && (
        <div className="text-slate-500 text-sm">还没有动作,点下方添加</div>
      )}
      {exes.map((ex, i) => (
        <div key={i} className="grid grid-cols-12 gap-1 items-center">
          <input className="input col-span-5" value={ex.name} onChange={(e) => update(i, { name: e.target.value })} placeholder="动作名" />
          <input className="input col-span-2" type="number" value={ex.sets} onChange={(e) => update(i, { sets: Number(e.target.value) || 1 })} min={1} max={20} />
          <input className="input col-span-2" value={ex.reps} onChange={(e) => update(i, { reps: e.target.value })} placeholder="次" />
          <input className="input col-span-2" value={ex.weight ?? ""} onChange={(e) => update(i, { weight: e.target.value })} placeholder="kg" />
          <button type="button" onClick={() => remove(i)} className="text-rose-brand text-sm col-span-1">✕</button>
        </div>
      ))}
      <button type="button" onClick={add} className="btn-ghost w-full text-sm">➕ 添加动作</button>
    </div>
  );
}
