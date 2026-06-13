import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { addInjury, toggleRecovered, deleteInjury, aiInjuryAdvice } from "./actions";

export const dynamic = "force-dynamic";

const BODY_PARTS = ["颈", "左肩", "右肩", "左肘", "右肘", "左腕", "右腕", "上背", "下背", "胸腹", "左髋", "右髋", "左膝", "右膝", "左踝", "右踝", "其他"];

export default async function InjuriesPage() {
  const list = await prisma.injury.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: [{ recovered: "asc" }, { startedAt: "desc" }],
  });

  return (
    <div className="space-y-6">
      <header>
        <div className="card-title">INJURIES</div>
        <h1 className="display text-3xl text-cyan-brand mt-1">伤病管理</h1>
        <p className="text-slate-400 text-sm mt-1">
          记录的伤病会自动注入 AI 教练记忆,所有训练建议都会避开
        </p>
      </header>

      <form action={addInjury} className="card grid md:grid-cols-12 gap-2 items-end">
        <label className="md:col-span-3">
          <span className="label">部位 *</span>
          <input className="input" name="bodyPart" list="bodyParts" required placeholder="左膝" />
          <datalist id="bodyParts">{BODY_PARTS.map((p) => <option key={p} value={p} />)}</datalist>
        </label>
        <label className="md:col-span-6">
          <span className="label">症状/描述 *</span>
          <input className="input" name="description" required placeholder="深蹲时髌骨外侧刺痛,下楼梯加重" />
        </label>
        <label className="md:col-span-2">
          <span className="label">严重度 1-5</span>
          <select className="input" name="severity" defaultValue="2">
            <option value="1">1 - 轻微</option>
            <option value="2">2 - 一般</option>
            <option value="3">3 - 明显</option>
            <option value="4">4 - 严重</option>
            <option value="5">5 - 急诊</option>
          </select>
        </label>
        <button className="btn-primary md:col-span-1">添加</button>
      </form>

      <section className="card">
        <div className="card-title mb-3">伤病列表</div>
        {list.length === 0 ? (
          <div className="text-slate-400 text-sm">还没有记录。如果有不适随时记录,AI 教练会避开相关动作。</div>
        ) : (
          <ul className="space-y-3">
            {list.map((i) => (
              <li key={i.id} className={`px-3 py-3 rounded-lg border ${i.recovered ? "bg-ink-900/40 border-ink-600/40 opacity-60" : "bg-ink-900/60 border-ink-600"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="display text-lg text-slate-100">{i.bodyPart}</span>
                      <span className={`pill border text-xs ${
                        i.severity >= 4 ? "border-rose-brand/60 text-rose-brand" :
                        i.severity === 3 ? "border-amber-400/60 text-amber-300" :
                        "border-mint-brand/60 text-mint-brand"
                      }`}>严重度 {i.severity}/5</span>
                      {i.recovered && <span className="pill border border-slate-500 text-slate-400 text-xs">已恢复</span>}
                      <span className="text-xs text-slate-500">起始 {i.startedAt.toISOString().slice(0, 10)}</span>
                    </div>
                    <div className="text-sm text-slate-300 mt-2 whitespace-pre-wrap break-words">{i.description}</div>
                  </div>
                  <div className="flex flex-col gap-1 items-end">
                    <form action={aiInjuryAdvice}>
                      <input type="hidden" name="id" value={i.id} />
                      <button className="text-cyan-brand text-xs hover:underline">AI 建议</button>
                    </form>
                    <form action={toggleRecovered}>
                      <input type="hidden" name="id" value={i.id} />
                      <button className="text-mint-brand text-xs hover:underline">{i.recovered ? "标为未愈" : "标为恢复"}</button>
                    </form>
                    <form action={deleteInjury}>
                      <input type="hidden" name="id" value={i.id} />
                      <button className="text-rose-brand/80 text-xs hover:underline">删除</button>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
