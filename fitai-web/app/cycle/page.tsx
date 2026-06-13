import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { addCycle, deleteCycle } from "./actions";
import Link from "next/link";

export const dynamic = "force-dynamic";

function avgCycleLength(records: { startDate: Date }[]): number | null {
  if (records.length < 2) return null;
  const sorted = [...records].sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  let totalDays = 0;
  for (let i = 1; i < sorted.length; i++) {
    totalDays += (sorted[i].startDate.getTime() - sorted[i - 1].startDate.getTime()) / 86400000;
  }
  return totalDays / (sorted.length - 1);
}

export default async function CyclePage() {
  const user = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } });

  if (user?.gender !== "female") {
    return (
      <div className="card">
        <div className="card-title">CYCLE</div>
        <h1 className="display text-3xl text-cyan-brand mt-1">月经周期管理</h1>
        <p className="text-slate-400 mt-2">
          此功能仅对女性用户启用。如需开启,请到 <Link href="/profile" className="text-cyan-brand">档案</Link> 把性别改成 "女"。
        </p>
      </div>
    );
  }

  const list = await prisma.cycleRecord.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { startDate: "desc" },
    take: 20,
  });

  const avg = avgCycleLength(list);
  const lastStart = list[0]?.startDate;
  const predictedNext = avg && lastStart ? new Date(lastStart.getTime() + avg * 86400000) : null;
  const todayMs = Date.now();
  const daysUntilNext = predictedNext ? Math.round((predictedNext.getTime() - todayMs) / 86400000) : null;

  return (
    <div className="space-y-6">
      <header>
        <div className="card-title">CYCLE</div>
        <h1 className="display text-3xl text-cyan-brand mt-1">月经周期</h1>
        <p className="text-slate-400 text-sm mt-1">
          记录开始日,自动计算平均周期 + 预测下一次
        </p>
      </header>

      <section className="grid md:grid-cols-3 gap-4">
        <Metric label="平均周期" value={avg ? `${avg.toFixed(1)} 天` : "—"} hint={avg ? `基于最近 ${list.length} 次` : "至少记录 2 次"} />
        <Metric label="距下次预测" value={daysUntilNext != null ? `${daysUntilNext} 天` : "—"} hint={predictedNext ? predictedNext.toISOString().slice(0, 10) : ""} />
        <Metric label="累计记录" value={`${list.length}`} hint="次" />
      </section>

      <form action={addCycle} className="card grid md:grid-cols-12 gap-2 items-end">
        <label className="md:col-span-2">
          <span className="label">开始日 *</span>
          <input className="input" type="date" name="startDate" required />
        </label>
        <label className="md:col-span-2">
          <span className="label">结束日</span>
          <input className="input" type="date" name="endDate" />
        </label>
        <label className="md:col-span-2">
          <span className="label">流量</span>
          <select className="input" name="flow" defaultValue="">
            <option value="">—</option>
            <option value="light">少</option>
            <option value="medium">中</option>
            <option value="heavy">多</option>
          </select>
        </label>
        <label className="md:col-span-3">
          <span className="label">症状</span>
          <input className="input" name="symptoms" placeholder="痛经/腰酸/情绪..." />
        </label>
        <label className="md:col-span-2">
          <span className="label">备注</span>
          <input className="input" name="notes" />
        </label>
        <button className="btn-primary md:col-span-1">添加</button>
      </form>

      <section className="card">
        <div className="card-title mb-3">历史记录</div>
        {list.length === 0 ? (
          <div className="text-slate-400 text-sm">还没有记录。</div>
        ) : (
          <ul className="space-y-2">
            {list.map((c) => (
              <li key={c.id} className="px-3 py-2 rounded-lg bg-ink-900/50 border border-ink-600 flex items-center justify-between">
                <div>
                  <span className="display text-lg text-mint-brand">{c.startDate.toISOString().slice(0, 10)}</span>
                  {c.endDate && <span className="text-slate-400 text-xs ml-2">→ {c.endDate.toISOString().slice(0, 10)}</span>}
                  {c.flow && <span className="text-slate-400 text-xs ml-3">流量:{c.flow}</span>}
                  {c.symptoms && <span className="text-slate-400 text-xs ml-3">{c.symptoms}</span>}
                </div>
                <form action={deleteCycle}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="text-rose-brand/80 text-xs">删除</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card">
      <div className="card-title">{label}</div>
      <div className="display text-3xl text-cyan-brand mt-1">{value}</div>
      {hint && <div className="text-xs text-slate-500 mt-1">{hint}</div>}
    </div>
  );
}
