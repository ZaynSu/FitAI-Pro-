import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { addSupplement, deleteSupplement, analyzeSupplements } from "./actions";

export const dynamic = "force-dynamic";

export default async function SupplementsPage() {
  const list = await prisma.userSupplement.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { startedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <div className="card-title">SUPPLEMENTS</div>
          <h1 className="display text-3xl text-cyan-brand mt-1">补剂管理</h1>
          <p className="text-slate-400 text-sm mt-1">
            AI 不卖货 — 帮你省钱 / 保命 / 用对
          </p>
        </div>
        <form action={analyzeSupplements}>
          <button className="btn-primary">AI 分析全部</button>
        </form>
      </header>

      <form action={addSupplement} className="card grid md:grid-cols-6 gap-2 items-end">
        <label>
          <span className="label">名称 *</span>
          <input className="input" name="name" placeholder="乳清蛋白" required />
        </label>
        <label>
          <span className="label">品牌</span>
          <input className="input" name="brand" placeholder="MyProtein" />
        </label>
        <label>
          <span className="label">类别</span>
          <select className="input" name="category" defaultValue="蛋白质">
            <option>蛋白质</option><option>肌酸</option><option>BCAA</option>
            <option>支链氨基酸</option><option>预锻炼</option><option>燃脂</option>
            <option>维生素/矿物质</option><option>鱼油</option><option>其他</option>
          </select>
        </label>
        <label>
          <span className="label">剂量</span>
          <input className="input" name="dose" placeholder="30g / 5g" />
        </label>
        <label>
          <span className="label">时机</span>
          <select className="input" name="timing" defaultValue="训后">
            <option>训前</option><option>训中</option><option>训后</option>
            <option>睡前</option><option>晨起</option><option>随餐</option>
          </select>
        </label>
        <button className="btn-primary">添加</button>
      </form>

      <section className="card">
        <div className="card-title mb-3">我的补剂</div>
        {list.length === 0 ? (
          <div className="text-slate-400 text-sm">还没有补剂。添加一项开始。</div>
        ) : (
          <ul className="space-y-2">
            {list.map((s) => (
              <li key={s.id} className="px-3 py-3 rounded-lg bg-ink-900/50 border border-ink-600">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="display text-lg text-slate-100">{s.name}</span>
                      {s.brand && <span className="text-xs text-slate-500">{s.brand}</span>}
                      {s.aiTag && <AITag tag={s.aiTag} />}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {[s.category, s.dose, s.timing].filter(Boolean).join(" · ")}
                    </div>
                    {s.aiReason && (
                      <div className="text-sm text-slate-300 mt-2 bg-ink-700/40 rounded p-2 border border-ink-600/60">
                        {s.aiReason}
                      </div>
                    )}
                  </div>
                  <form action={deleteSupplement}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className="text-rose-brand/80 text-xs">删除</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function AITag({ tag }: { tag: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    recommend: { label: "✅ 推荐", cls: "border-mint-brand/60 text-mint-brand bg-mint-brand/10" },
    placebo: { label: "⚠️ 安慰", cls: "border-amber-400/60 text-amber-300 bg-amber-400/10" },
    mismatch: { label: "❌ 不符", cls: "border-rose-brand/60 text-rose-brand bg-rose-brand/10" },
  };
  const m = map[tag];
  if (!m) return null;
  return <span className={`pill border text-xs ${m.cls}`}>{m.label}</span>;
}
