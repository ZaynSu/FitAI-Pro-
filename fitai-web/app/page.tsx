import Link from "next/link";
import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { computeSessionIntensity } from "@/lib/intensity";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, totalSessions, latestSession, prs] = await Promise.all([
    prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } }),
    prisma.session.count({ where: { userId: DEFAULT_USER_ID } }),
    prisma.session.findFirst({
      where: { userId: DEFAULT_USER_ID },
      orderBy: { startedAt: "desc" },
      include: { sets: true },
    }),
    prisma.pR.findMany({
      where: { userId: DEFAULT_USER_ID },
      orderBy: { e1rm: "desc" },
      take: 4,
    }),
  ]);

  let lastSummary = null as null | ReturnType<typeof computeSessionIntensity>;
  if (latestSession) {
    lastSummary = computeSessionIntensity(
      latestSession.sets.map((s) => ({
        exerciseName: s.exerciseName,
        primaryMuscle: s.primaryMuscle as any,
        weightKg: s.weightKg,
        reps: s.reps,
        isWarmup: s.isWarmup,
      }))
    );
  }

  return (
    <div className="space-y-6">
      <section className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs tracking-[0.3em] text-slate-400">WELCOME BACK</div>
          <div className="display text-3xl text-cyan-brand mt-1">
            {user?.name ?? "FitAI 用户"}
          </div>
          <div className="text-slate-400 text-sm mt-1">
            把你的<span className="text-mint-brand">"好像"</span>变成<span className="text-cyan-brand">"确定"</span>
          </div>
        </div>
        <div className="flex gap-8">
          <Metric label="累计训练" value={`${totalSessions}`} suffix="次" />
          <Metric label="PR 数量" value={`${prs.length}`} />
          <Metric label="训练水平" value={user?.fitnessLevel ?? "—"} small />
        </div>
      </section>

      <div className="grid md:grid-cols-3 gap-4">
        <FeatureCard
          href="/training"
          title="开始训练"
          desc="录入今日训练 · PR 自动追踪 · 力量训练专用强度模型"
          color="cyan"
          emoji="🏋️"
        />
        <FeatureCard
          href="/anatomy"
          title="3D 肌肉解剖"
          desc="10 级颜色分级展示训练后肌群激活与疲劳"
          color="violet"
          emoji="🧬"
        />
        <FeatureCard
          href="/posture"
          title="体态评估"
          desc="4 张照片 · AI 识别 5-10 种常见体态问题 · 改善动作推荐"
          color="mint"
          emoji="🧍"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="card">
          <div className="card-title mb-2">最近一次训练</div>
          {latestSession && lastSummary ? (
            <>
              <div className="display text-2xl text-mint-brand">
                {latestSession.startedAt.toISOString().slice(0, 10)}
              </div>
              <div className="text-slate-300 text-sm mt-2">
                训练量 <span className="text-cyan-brand">{lastSummary.totalVolume}</span> kg·rep ·
                工作组 <span className="text-cyan-brand">{lastSummary.totalWorkingSets}</span> 组 ·
                负荷 <span className="text-mint-brand">{lastSummary.loadGrade}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {lastSummary.muscleStats.slice(0, 6).map((m) => (
                  <span key={m.muscle} className="pill bg-cyan-brand/10 border border-cyan-brand/30 text-cyan-brand">
                    {m.muscle} · {m.workingSets}组
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="text-slate-400 text-sm">
              还没有训练记录。<Link href="/training" className="text-cyan-brand">开始第一次训练 →</Link>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-title mb-2">个人 PR Top 4</div>
          {prs.length === 0 ? (
            <div className="text-slate-400 text-sm">
              录入训练后 PR 会自动追踪。
              <br />
              痛点 3 直接命中:不会再忘了"上次推了多少"。
            </div>
          ) : (
            <ul className="space-y-2 mt-2">
              {prs.map((p) => (
                <li key={p.id} className="flex justify-between items-center">
                  <span>{p.exerciseName}</span>
                  <span className="display text-mint-brand">
                    {p.weightKg}kg × {p.reps}
                    <span className="text-slate-500 text-xs ml-2">e1RM {p.e1rm.toFixed(1)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Metric({ label, value, suffix, small }: { label: string; value: string; suffix?: string; small?: boolean }) {
  return (
    <div className="text-center">
      <div className={`display ${small ? "text-xl" : "text-3xl"} text-mint-brand`}>
        {value}
        {suffix && <span className="text-slate-400 text-sm ml-1">{suffix}</span>}
      </div>
      <div className="text-[10px] tracking-[0.25em] text-slate-500 mt-1">{label}</div>
    </div>
  );
}

function FeatureCard({
  href, title, desc, color, emoji,
}: {
  href: string;
  title: string;
  desc: string;
  color: "cyan" | "violet" | "mint";
  emoji: string;
}) {
  const map = {
    cyan: "border-cyan-brand/30 hover:border-cyan-brand/70 hover:shadow-glow",
    violet: "border-violet-brand/30 hover:border-violet-brand/70",
    mint: "border-mint-brand/30 hover:border-mint-brand/70",
  };
  return (
    <Link href={href} className={`card transition block ${map[color]}`}>
      <div className="text-3xl">{emoji}</div>
      <div className="display text-xl mt-3 text-slate-100">{title}</div>
      <div className="text-slate-400 text-sm mt-2 leading-relaxed">{desc}</div>
    </Link>
  );
}
