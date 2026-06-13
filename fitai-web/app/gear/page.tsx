import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { addGear, deleteGear, toggleGearActive } from "./actions";

export const dynamic = "force-dynamic";

const CATEGORIES = ["护腕", "腰带", "助力带", "握力带", "护肘", "护膝", "训练鞋", "服饰", "训练手套", "肩部带", "弹力带", "泡沫轴", "按摩枪", "其他"];

export default async function GearPage() {
  const list = await prisma.gear.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: [{ active: "desc" }, { createdAt: "desc" }],
  });

  const grouped: Record<string, typeof list> = {};
  for (const g of list) {
    if (!grouped[g.category]) grouped[g.category] = [];
    grouped[g.category].push(g);
  }
  const totalActive = list.filter((g) => g.active).length;
  const totalSpent = list.reduce((acc, g) => acc + (g.priceCny ?? 0), 0);

  return (
    <div className="space-y-6">
      <header>
        <div className="card-title">GEAR</div>
        <h1 className="display text-3xl text-cyan-brand mt-1">装备管理</h1>
        <p className="text-slate-400 text-sm mt-1">
          护腕 / 腰带 / 助力带 / 鞋... 记录使用感受,后续 AI 可推荐
        </p>
      </header>

      <section className="grid md:grid-cols-3 gap-4">
        <Metric label="在用装备" value={`${totalActive}`} hint="件" />
        <Metric label="总品类" value={`${Object.keys(grouped).length}`} hint="类" />
        <Metric label="累计投入" value={`¥${totalSpent.toFixed(0)}`} />
      </section>

      <form action={addGear} className="card grid md:grid-cols-12 gap-2 items-end">
        <label className="md:col-span-2">
          <span className="label">名称 *</span>
          <input className="input" name="name" required placeholder="举重护腕" />
        </label>
        <label className="md:col-span-2">
          <span className="label">品牌</span>
          <input className="input" name="brand" placeholder="SBD / RDX..." />
        </label>
        <label className="md:col-span-2">
          <span className="label">品类</span>
          <select className="input" name="category" defaultValue="护腕">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="md:col-span-2">
          <span className="label">购买日</span>
          <input className="input" type="date" name="purchasedAt" />
        </label>
        <label className="md:col-span-1">
          <span className="label">价格 ¥</span>
          <input className="input" type="number" step="0.01" name="priceCny" />
        </label>
        <label className="md:col-span-1">
          <span className="label">评分</span>
          <select className="input" name="rating" defaultValue="">
            <option value="">—</option>
            <option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option>
          </select>
        </label>
        <label className="md:col-span-12">
          <span className="label">评测/使用感受</span>
          <input className="input" name="review" placeholder="缠得紧,深蹲手腕稳很多" />
        </label>
        <div className="md:col-span-12 flex justify-end">
          <button className="btn-primary">添加</button>
        </div>
      </form>

      {list.length === 0 ? (
        <section className="card text-slate-400 text-sm">还没有装备记录。添加一件开始。</section>
      ) : (
        Object.entries(grouped).map(([cat, items]) => (
          <section key={cat} className="card">
            <div className="card-title mb-3">{cat} · {items.length} 件</div>
            <ul className="space-y-2">
              {items.map((g) => (
                <li key={g.id} className={`px-3 py-3 rounded-lg border ${g.active ? "bg-ink-900/60 border-ink-600" : "bg-ink-900/40 border-ink-600/40 opacity-60"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="display text-lg text-slate-100">{g.name}</span>
                        {g.brand && <span className="text-xs text-slate-400">{g.brand}</span>}
                        {g.rating && <span className="pill border border-amber-400/60 text-amber-300 text-xs">★ {g.rating}</span>}
                        {!g.active && <span className="pill border border-slate-500 text-slate-400 text-xs">已退役</span>}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {g.purchasedAt && `购于 ${g.purchasedAt.toISOString().slice(0, 10)}`}
                        {g.priceCny ? ` · ¥${g.priceCny}` : ""}
                      </div>
                      {g.review && <div className="text-sm text-slate-300 mt-2">{g.review}</div>}
                    </div>
                    <div className="flex flex-col gap-1 items-end">
                      <form action={toggleGearActive}>
                        <input type="hidden" name="id" value={g.id} />
                        <button className="text-cyan-brand text-xs hover:underline">{g.active ? "退役" : "重新启用"}</button>
                      </form>
                      <form action={deleteGear}>
                        <input type="hidden" name="id" value={g.id} />
                        <button className="text-rose-brand/80 text-xs hover:underline">删除</button>
                      </form>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card">
      <div className="card-title">{label}</div>
      <div className="display text-3xl text-mint-brand mt-1">{value}</div>
      {hint && <div className="text-xs text-slate-500 mt-1">{hint}</div>}
    </div>
  );
}
