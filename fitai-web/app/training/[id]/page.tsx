import { prisma } from "@/lib/prisma";
import { computeSessionIntensity, fatigueColor } from "@/lib/intensity";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function SessionDetail({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  const session = await prisma.session.findUnique({
    where: { id },
    include: { sets: { orderBy: { order: "asc" } } },
  });
  if (!session) return <div className="text-slate-400">找不到这次训练。</div>;

  const stats = computeSessionIntensity(
    session.sets.map((s) => ({
      exerciseName: s.exerciseName,
      primaryMuscle: s.primaryMuscle as any,
      weightKg: s.weightKg,
      reps: s.reps,
      isWarmup: s.isWarmup,
    }))
  );

  return (
    <div className="space-y-6">
      <Link href="/training" className="text-cyan-brand text-sm">← 返回训练列表</Link>

      <header>
        <div className="card-title">SESSION</div>
        <h1 className="display text-3xl text-cyan-brand mt-1">
          {session.startedAt.toISOString().slice(0, 10)}
        </h1>
        <div className="text-slate-400 text-sm mt-1">
          训练量 {stats.totalVolume} kg·rep · 工作组 {stats.totalWorkingSets} · 负荷 {stats.loadGrade}
          {stats.relIntensity ? ` · 相对强度 ${(stats.relIntensity * 100).toFixed(0)}%` : ""}
        </div>
      </header>

      <section className="card">
        <div className="card-title mb-2">各肌群</div>
        <div className="flex flex-wrap gap-2">
          {stats.muscleStats.map((m) => (
            <div key={m.muscle} className="px-3 py-2 rounded-lg border"
              style={{ borderColor: fatigueColor(m.fatigueLevel) }}>
              <div style={{ color: fatigueColor(m.fatigueLevel) }}>{m.muscle}</div>
              <div className="text-xs text-slate-400">
                {m.workingSets} 组 / 疲劳 {m.fatigueLevel}/10
              </div>
            </div>
          ))}
        </div>
      </section>

      {session.aiSummary && (
        <section className="card border-mint-brand/40">
          <div className="card-title mb-2">AI 训后总结</div>
          <pre className="whitespace-pre-wrap text-slate-200 text-sm leading-relaxed">{session.aiSummary}</pre>
        </section>
      )}

      <section className="card">
        <div className="card-title mb-2">动作明细</div>
        <table className="w-full text-sm">
          <thead className="text-slate-500">
            <tr>
              <th className="text-left">#</th>
              <th className="text-left">动作</th>
              <th>肌群</th>
              <th>重量</th>
              <th>次数</th>
              <th>RPE</th>
            </tr>
          </thead>
          <tbody>
            {session.sets.map((s, i) => (
              <tr key={s.id} className="border-t border-ink-600/40">
                <td className="py-1">{i + 1}</td>
                <td>{s.exerciseName}{s.isWarmup ? <span className="text-slate-500 text-xs ml-1">热</span> : null}</td>
                <td className="text-center text-slate-400">{s.primaryMuscle}</td>
                <td className="text-center">{s.weightKg}</td>
                <td className="text-center">{s.reps}</td>
                <td className="text-center">{s.rpe ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
