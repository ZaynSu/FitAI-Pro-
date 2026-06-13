import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { Anatomy3D } from "@/components/anatomy3d";
import { computeSessionIntensity, type Muscle, MUSCLE_LIST } from "@/lib/intensity";

export const dynamic = "force-dynamic";

export default async function AnatomyPage() {
  const session = await prisma.session.findFirst({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { startedAt: "desc" },
    include: { sets: true },
  });

  let fatigue: Partial<Record<Muscle, number>> = {};
  let stats: ReturnType<typeof computeSessionIntensity> | null = null;
  if (session) {
    stats = computeSessionIntensity(
      session.sets.map((s) => ({
        exerciseName: s.exerciseName,
        primaryMuscle: s.primaryMuscle as Muscle,
        weightKg: s.weightKg,
        reps: s.reps,
        isWarmup: s.isWarmup,
      }))
    );
    for (const m of stats.muscleStats) fatigue[m.muscle] = m.fatigueLevel;
  }

  return (
    <div className="space-y-6">
      <header>
        <div className="card-title">ANATOMY</div>
        <h1 className="display text-3xl text-cyan-brand mt-1">3D 肌肉解剖图</h1>
        <p className="text-slate-400 text-sm mt-1">
          基于最近一次训练自动着色 · 拖动旋转 · 鼠标悬停查看明细
        </p>
      </header>

      <section className="card p-0 overflow-hidden">
        <Anatomy3D fatigue={fatigue} />
      </section>

      {stats && session && (
        <section className="card">
          <div className="card-title mb-2">本次训练肌群明细</div>
          <div className="text-xs text-slate-500 mb-3">
            数据来源:{session.startedAt.toISOString().slice(0, 16).replace("T", " ")}
          </div>
          <div className="grid md:grid-cols-2 gap-2">
            {MUSCLE_LIST.map((m) => {
              const stat = stats!.muscleStats.find((x) => x.muscle === m);
              return (
                <div key={m} className="flex justify-between items-center px-3 py-2 rounded-lg bg-ink-900/50 border border-ink-600/60">
                  <span className="text-slate-200">{m}</span>
                  <span className="text-xs text-slate-400">
                    {stat
                      ? `${stat.workingSets} 组 · ${Math.round(stat.volume)} kg·rep · 疲劳 ${stat.fatigueLevel}/10 · 恢复 ${stat.recoveryHours}h`
                      : "未训练"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!stats && (
        <section className="card text-slate-400 text-sm">
          还没有训练数据。先去 <a href="/training" className="text-cyan-brand">训练记录</a> 录入一次。
        </section>
      )}
    </div>
  );
}
