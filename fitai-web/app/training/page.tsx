import Link from "next/link";
import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { startSession, addSet, deleteSet, endSession } from "./actions";
import { EXERCISE_LIBRARY } from "@/lib/exercises";
import { computeSessionIntensity, fatigueColor } from "@/lib/intensity";

export const dynamic = "force-dynamic";

export default async function TrainingPage() {
  const active = await prisma.session.findFirst({
    where: { userId: DEFAULT_USER_ID, endedAt: null },
    orderBy: { startedAt: "desc" },
    include: { sets: { orderBy: { order: "asc" } } },
  });

  const past = await prisma.session.findMany({
    where: { userId: DEFAULT_USER_ID, endedAt: { not: null } },
    orderBy: { startedAt: "desc" },
    take: 10,
  });

  const stats = active
    ? computeSessionIntensity(
        active.sets.map((s) => ({
          exerciseName: s.exerciseName,
          primaryMuscle: s.primaryMuscle as any,
          weightKg: s.weightKg,
          reps: s.reps,
          isWarmup: s.isWarmup,
        }))
      )
    : null;

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <div className="card-title">TRAINING</div>
          <h1 className="display text-3xl text-cyan-brand mt-1">训练记录</h1>
        </div>
        {!active && (
          <form action={startSession} className="flex items-end gap-3">
            <label>
              <span className="label">训前主观能量</span>
              <select name="energy" className="input" defaultValue="3">
                <option value="1">1 - 很差</option>
                <option value="2">2 - 偏差</option>
                <option value="3">3 - 一般</option>
                <option value="4">4 - 良好</option>
                <option value="5">5 - 极佳</option>
              </select>
            </label>
            <button className="btn-primary">开始训练</button>
          </form>
        )}
      </header>

      {active && stats && (
        <section className="card border-cyan-brand/40">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="card-title">PROGRESS</div>
              <div className="text-slate-300 text-sm mt-1">
                开始于 {active.startedAt.toISOString().slice(0, 16).replace("T", " ")}
              </div>
            </div>
            <form action={endSession}>
              <input type="hidden" name="sessionId" value={active.id} />
              <button className="btn-primary">结束训练 · 生成 AI 总结</button>
            </form>
          </div>

          <div className="grid md:grid-cols-3 gap-3 mb-4">
            <Stat label="训练量 kg·rep" value={stats.totalVolume} />
            <Stat label="工作组数" value={stats.totalWorkingSets} />
            <Stat label="负荷" value={stats.loadGrade} text />
          </div>

          {stats.muscleStats.length > 0 && (
            <div className="mb-4">
              <div className="card-title mb-2">各肌群容量 + 疲劳</div>
              <div className="flex flex-wrap gap-2">
                {stats.muscleStats.map((m) => (
                  <div
                    key={m.muscle}
                    className="px-3 py-2 rounded-lg border border-ink-600"
                    style={{
                      background: `linear-gradient(135deg, ${fatigueColor(m.fatigueLevel)}22, transparent)`,
                      borderColor: fatigueColor(m.fatigueLevel),
                    }}
                  >
                    <div className="text-sm" style={{ color: fatigueColor(m.fatigueLevel) }}>
                      {m.muscle}
                    </div>
                    <div className="text-xs text-slate-300">
                      {m.workingSets} 组 / {Math.round(m.volume)} kg·rep
                    </div>
                    <div className="text-[10px] text-slate-500">
                      疲劳 {m.fatigueLevel}/10 · 恢复 ~{m.recoveryHours}h
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 添加动作 */}
          <form action={addSet} className="grid md:grid-cols-6 gap-2 items-end mb-3">
            <input type="hidden" name="sessionId" value={active.id} />
            <label className="md:col-span-2">
              <span className="label">动作</span>
              <input
                className="input"
                name="exerciseName"
                list="exercise-list"
                placeholder="如 杠铃卧推"
                required
              />
              <datalist id="exercise-list">
                {EXERCISE_LIBRARY.map((e) => (
                  <option key={e.name} value={e.name}>
                    {e.muscle}
                  </option>
                ))}
              </datalist>
            </label>
            <label>
              <span className="label">重量 (kg)</span>
              <input className="input" name="weightKg" type="number" step="0.5" required />
            </label>
            <label>
              <span className="label">次数</span>
              <input className="input" name="reps" type="number" required />
            </label>
            <label>
              <span className="label">RPE 6-10</span>
              <input className="input" name="rpe" type="number" min="1" max="10" />
            </label>
            <label className="flex items-center gap-2 pb-2">
              <input type="checkbox" name="isWarmup" /> 热身
            </label>
            <div className="md:col-span-6 flex justify-end">
              <button className="btn-primary">添加一组</button>
            </div>
          </form>

          {active.sets.length === 0 ? (
            <div className="text-slate-400 text-sm">还没有添加组数。从上面输入第一组开始。</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-slate-500">
                  <tr>
                    <th className="text-left py-1">#</th>
                    <th className="text-left">动作</th>
                    <th>肌群</th>
                    <th>重量</th>
                    <th>次数</th>
                    <th>RPE</th>
                    <th>类型</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {active.sets.map((s, i) => (
                    <tr key={s.id} className="border-t border-ink-600/40">
                      <td className="py-1">{i + 1}</td>
                      <td>{s.exerciseName}</td>
                      <td className="text-center text-slate-400">{s.primaryMuscle}</td>
                      <td className="text-center">{s.weightKg}</td>
                      <td className="text-center">{s.reps}</td>
                      <td className="text-center">{s.rpe ?? "-"}</td>
                      <td className="text-center">
                        {s.isWarmup ? (
                          <span className="text-slate-500">热身</span>
                        ) : (
                          <span className="text-mint-brand">工作</span>
                        )}
                      </td>
                      <td className="text-right">
                        <form action={deleteSet}>
                          <input type="hidden" name="setId" value={s.id} />
                          <button className="text-rose-brand/80 text-xs">删除</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className="card">
        <div className="card-title mb-3">训练历史</div>
        {past.length === 0 ? (
          <div className="text-slate-400 text-sm">尚无已结束训练。</div>
        ) : (
          <ul className="divide-y divide-ink-600/40">
            {past.map((s) => (
              <li key={s.id} className="py-3">
                <Link href={`/training/${s.id}`} className="flex justify-between items-center hover:text-cyan-brand">
                  <span>
                    <span className="display text-mint-brand">{s.startedAt.toISOString().slice(0, 10)}</span>
                    <span className="text-slate-400 text-xs ml-3">
                      训练量 {Math.round(s.totalVolume ?? 0)} kg·rep
                    </span>
                  </span>
                  <span className="text-cyan-brand text-sm">查看 →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, text }: { label: string; value: any; text?: boolean }) {
  return (
    <div className="card p-3">
      <div className="text-[10px] tracking-widest text-slate-500">{label}</div>
      <div className={`display ${text ? "text-2xl" : "text-3xl"} text-cyan-brand mt-1`}>{value}</div>
    </div>
  );
}
