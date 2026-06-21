"use client";
// 辅助工具 — 完全镜像补剂推荐结构
// 6 tab: 个性化推荐 / 品牌库 / 产品库 / 我要打分 / 提交新装备 / AI 顾问
// 数据层改手机本地 IndexedDB，页面改客户端组件；各子视图各自 useLocalData
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loadProfile } from "@/lib/profile";
import { listSessions } from "@/lib/sessions";
import { loadChat } from "@/lib/chat";
import { EQUIPMENT_CATEGORIES, RATING_DIMENSIONS, recommendEquipmentFromNotes } from "@/lib/equipment-data";
import {
  getAllEquipBrands, getEquipBrand, getEquipProductsByBrand, getEquipProductsByCategory,
  getEquipProduct, getAllEquipCategories, getEquipRatings, getEquipScoreSummary,
  getPendingEquipProducts, parseJsonField,
} from "@/lib/equip-store";
import { Tabs } from "@/components/tabs";
import { ChatBox } from "@/components/chat-box";
import { SaveForm } from "@/components/save-form";
import { CollapsibleSection } from "@/components/collapsible-section";
import { useLocalData, LoadingShell } from "@/lib/use-local-data";
import { submitEquipRatingAction, likeEquipRatingAction, submitEquipProductAction, verifyEquipProductAction } from "./actions";

const EQUIP_DIM_LABELS = RATING_DIMENSIONS.map((d) => d.label); // 防护性/舒适度/性价比/耐用度/外观
const catEmoji = (c: string) => EQUIPMENT_CATEGORIES[c]?.icon ?? "🔧";

export default function EquipmentPage() {
  return (
    <Suspense fallback={<LoadingShell />}>
      <EquipmentInner />
    </Suspense>
  );
}

function EquipmentInner() {
  const sp = useSearchParams();
  const p = sp.get("p");
  const b = sp.get("b");
  const tab = sp.get("tab") ?? undefined;
  if (p) return <ProductDetail id={Number(p)} fromTab={tab} fromBrand={b ?? undefined} />;
  if (b) return <BrandDetail id={Number(b)} fromTab={tab} />;
  return <MainView />;
}

function MainView() {
  const { data, loading } = useLocalData(async () => {
    const profile = await loadProfile();
    const allBrands = await getAllEquipBrands();
    const allCats = await getAllEquipCategories();
    const chatHistory = await loadChat("equipment", 100);
    const sessions = await listSessions(10);
    const allNotes = sessions.map((s) => s.notes ?? "").join("\n");
    const noteRecs = allNotes.trim() ? recommendEquipmentFromNotes(allNotes) : [];
    return { profile, allBrands, allCats, chatHistory, allNotes, noteRecs };
  });

  if (loading || !data) return <LoadingShell />;
  const { profile, allBrands, allCats, chatHistory, allNotes, noteRecs } = data;

  const level = profile?.fitnessLevel ?? "";
  let levelRecs: { cat: string; reason: string }[] = [];
  if (level.includes("新手")) levelRecs = [
    { cat: "护腕", reason: "卧推、肩推时稳定手腕;新手必备" },
    { cat: "助力带", reason: "硬拉、划船辅助抓握" },
    { cat: "镁粉/握力", reason: "改善握把打滑" },
  ];
  else if (level.includes("初级") || level.includes("中级")) levelRecs = [
    { cat: "腰部支持", reason: "大重量硬拉/深蹲保护腰椎" },
    { cat: "护膝", reason: "膝盖支持+反弹助力" },
    { cat: "举重鞋", reason: "改善深蹲质量" },
    { cat: "恢复工具", reason: "训练量增大需主动恢复" },
  ];
  else if (level.includes("高级")) levelRecs = [
    { cat: "腰部支持", reason: "极限重量必备" },
    { cat: "护膝", reason: "深蹲反弹助力" },
    { cat: "举重鞋", reason: "传力效率" },
    { cat: "恢复工具", reason: "专业恢复必备" },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-amber-400 to-rose-brand bg-clip-text text-transparent">
          🛡️ 辅助工具
        </h1>
        <p className="text-slate-400 text-sm mt-2">
          收录 {allBrands.length} 个品牌 · 五维社区评分 · AI 装备顾问
        </p>
      </header>

      <Tabs
        defaultValue="rec"
        items={[
          { value: "rec", label: "🎯 个性化推荐" },
          { value: "brand", label: "🏷 品牌库" },
          { value: "products", label: "📦 产品库" },
          { value: "rate", label: "⭐ 我要打分" },
          { value: "submit", label: "➕ 提交新装备" },
          { value: "ai", label: "🤖 AI 顾问" },
        ]}
      >
        {{
          rec: (
            <div className="space-y-4">
              <p className="text-slate-300 font-bold">🎯 基于你的训练情况推荐</p>
              {!allNotes.trim() ? (
                <div className="card text-slate-400 text-sm">📝 还没有训练备注。完成几次训练并在备注里描述身体感受,AI 就能推荐工具。</div>
              ) : noteRecs.length === 0 ? (
                <div className="card text-mint-brand text-sm">✅ 根据最近训练备注,暂不需要额外辅助工具。继续保持!</div>
              ) : (
                noteRecs.map((r: any) => {
                  const high = r.priority === "high";
                  return (
                    <div key={r.category} className="rounded-lg p-4 border-l-4" style={{ borderLeftColor: high ? "#ff5757" : "#ffaa3c", background: `linear-gradient(135deg, ${high ? "rgba(255,87,87,.08)" : "rgba(255,170,60,.08)"}, transparent)` }}>
                      <div className="font-bold" style={{ color: high ? "#ff5757" : "#ffaa3c" }}>
                        {catEmoji(r.category)} {r.category}<span className="text-xs ml-2">· {high ? "强烈推荐" : "建议关注"}</span>
                      </div>
                      <div className="text-slate-300 text-sm mt-2">{r.reason}</div>
                    </div>
                  );
                })
              )}
              {levelRecs.length > 0 && (
                <>
                  <hr className="border-ink-600" />
                  <p className="text-slate-300 font-bold">📌 根据训练水平推荐</p>
                  {levelRecs.map((r) => (
                    <Link key={r.cat} href={`/equipment?tab=brand`} className="block rounded-lg p-3 bg-ink-700/60 border-l-2 border-cyan-brand/60 hover:border-cyan-brand">
                      <span className="text-cyan-brand font-semibold">{catEmoji(r.cat)} {r.cat}</span>
                      <span className="text-slate-300 text-sm ml-2">— {r.reason}</span>
                    </Link>
                  ))}
                </>
              )}
            </div>
          ),

          brand: (
            <div className="grid md:grid-cols-3 gap-3">
              {allBrands.map((b: any) => (
                <Link key={b.id} href={`/equipment?tab=brand&b=${b.id}`} className="card hover:border-amber-400/60 transition block active:scale-[0.98]">
                  <div className="text-3xl">{b.logoEmoji}</div>
                  <div className="text-amber-400 font-bold mt-1">{b.nameCn}</div>
                  <div className="text-slate-400 text-xs">{b.country}</div>
                  {b.tier && <div className="pill border border-amber-400/40 text-amber-300 text-xs mt-2">{b.tier}</div>}
                  <div className="text-slate-300 text-sm mt-2 leading-relaxed">{b.description}</div>
                </Link>
              ))}
            </div>
          ),

          products: <ProductList />,

          rate: <RatingForm allCats={allCats} userName={profile?.name ?? "匿名用户"} />,

          submit: <SubmitProductForm allBrands={allBrands} allCats={allCats} submitter={profile?.name ?? ""} />,

          ai: (
            <ChatBox
              module="equipment"
              initial={chatHistory as any}
              starters={[
                "🦺 新手需要哪些必备护具？预算 500-1000",
                "🆚 SBD 和海德的腰带有什么差别？",
                "💪 卧推 80kg 需要护腕吗？推荐哪款",
                "🦵 膝盖受过伤护膝怎么选？",
                "🔫 筋膜枪有必要买吗？",
              ]}
              placeholder="向 AI 装备顾问提问..."
              intro={{
                title: "🤖 AI 装备顾问",
                desc: "熟悉国内外主流力量训练护具品牌(SBD/Inzer/Rehband/海德/李宁/Keep...),根据你的训练水平、目标、预算给选购建议,客观比较不推销。",
              }}
            />
          ),
        }}
      </Tabs>
    </div>
  );
}

function ProductList() {
  const { data, loading } = useLocalData(async () => {
    const products = await getEquipProductsByCategory();
    return { products };
  });
  if (loading || !data) return <LoadingShell />;
  const { products } = data;
  return (
    <div className="space-y-2">
      <div className="text-slate-400 text-sm">共 {products.length} 个产品 · 点击进入详情</div>
      {products.map((p: any) => (
        <Link key={p.id} href={`/equipment?tab=products&p=${p.id}`} className="card flex items-start gap-3 hover:border-amber-400/40 transition active:scale-[0.98]">
          <div className="text-3xl">{catEmoji(p.category)}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-amber-400">{p.brand.logoEmoji} {p.brand.nameCn}</span>
              {p.verified === 0 && <span className="pill border border-amber-300/30 text-amber-300 text-xs">⚠ 待审核</span>}
            </div>
            <div className="text-slate-100 text-sm mt-1">{p.seriesName}</div>
            <div className="text-amber-300 text-xs mt-1">💰 {p.priceRange ?? "—"} · {p.category}{p.tier ? ` · ${p.tier}` : ""}</div>
          </div>
          <div className="text-amber-400 text-sm">→</div>
        </Link>
      ))}
    </div>
  );
}

function RatingForm({ allCats, userName }: { allCats: string[]; userName: string }) {
  const { data, loading } = useLocalData(async () => {
    const products = await getEquipProductsByCategory(allCats[0]);
    return { products };
  });
  if (loading || !data) return <LoadingShell />;
  const { products } = data;
  return (
    <CollapsibleSection title="评分" hasData={false} savedPrefix="已提交" reopenLabel="再评一个">
      <SaveForm action={submitEquipRatingAction} successMsg="🎉 评价已提交,感谢分享" resetOnSuccess className="card space-y-4">
        <p className="text-slate-300 font-bold">分享你的真实使用体验,帮助其他用户</p>
        <label className="block">
          <span className="label">1. 选择品类</span>
          <select name="rateCategory" className="input" defaultValue={allCats[0]}>
            {allCats.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">2. 选择产品 (默认首品类下,如需切换请先在产品库选)</span>
          <select name="productId" className="input">
            {products.map((p: any) => <option key={p.id} value={p.id}>{p.brand.nameCn} - {p.seriesName}</option>)}
          </select>
        </label>
        <p className="text-slate-300 text-sm font-bold mt-2">3. 五维评分(1-10 分)</p>
        <div className="grid grid-cols-5 gap-2">
          {EQUIP_DIM_LABELS.map((label, i) => (
            <label key={i} className="block">
              <span className="label">{label}</span>
              <input type="number" name={`dim${i + 1}`} min={1} max={10} placeholder="1-10" className="input text-center" />
            </label>
          ))}
        </div>
        <label className="block">
          <span className="label">4. 写下你的使用感受</span>
          <textarea name="review" rows={3} className="input" placeholder="例如:缠得紧,深蹲手腕稳很多..." required />
        </label>
        <label className="block">
          <span className="label">你的昵称</span>
          <input className="input" name="userName" defaultValue={userName} />
        </label>
        <button className="btn-primary w-full">✅ 提交评价</button>
      </SaveForm>
    </CollapsibleSection>
  );
}

function SubmitProductForm({ allBrands, allCats, submitter }: { allBrands: any[]; allCats: string[]; submitter: string }) {
  const { data, loading, reload } = useLocalData(async () => {
    const pending = await getPendingEquipProducts();
    return { pending };
  });
  const cats = Object.keys(EQUIPMENT_CATEGORIES);
  if (loading || !data) return <LoadingShell />;
  const { pending } = data;
  return (
    <div className="space-y-5">
      <p className="text-slate-300 font-bold">没找到你在用的护具?提交它!通过审核后将进入产品库</p>
      <CollapsibleSection title="提交新装备" hasData={false} savedPrefix="已提交" reopenLabel="再提交一个">
        <SaveForm action={submitEquipProductAction} successMsg="✅ 装备已提交,等待审核" resetOnSuccess onSuccess={reload} className="card space-y-4">
          <p className="text-slate-200 font-bold text-sm">1. 品牌信息</p>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-300"><input type="radio" name="brandMode" value="existing" defaultChecked /> 从已有品牌选择</label>
            <label className="flex items-center gap-2 text-sm text-slate-300"><input type="radio" name="brandMode" value="new" /> 新增品牌</label>
          </div>
          <select className="input" name="brandId" defaultValue="">
            <option value="">—</option>
            {allBrands.map((b) => <option key={b.id} value={b.id}>{b.logoEmoji} {b.nameCn}</option>)}
          </select>
          <details>
            <summary className="cursor-pointer text-cyan-brand text-sm">▶ 新品牌资料(仅选了"新增品牌"时用)</summary>
            <div className="mt-3 grid md:grid-cols-2 gap-2">
              <input className="input" name="newBrandName" placeholder="品牌中文名" />
              <input className="input" name="newBrandCountry" placeholder="产地(如 🇨🇳 中国)" />
              <input className="input" name="newBrandEmoji" placeholder="图标 emoji" defaultValue="🔧" />
              <textarea className="input md:col-span-2" name="newBrandDesc" rows={2} placeholder="品牌简介" />
            </div>
          </details>

          <p className="text-slate-200 font-bold text-sm mt-3">2. 产品信息</p>
          <div className="grid md:grid-cols-2 gap-2">
            <label><span className="label">品类</span>
              <select className="input" name="category" defaultValue={cats[0]}>{cats.map((c) => <option key={c} value={c}>{c}</option>)}</select>
            </label>
            <label><span className="label">产品名 *</span><input className="input" name="seriesName" placeholder="如 SBD 10mm 腰带" required /></label>
            <label><span className="label">参考价</span><input className="input" name="priceRange" placeholder="¥180-280" /></label>
          </div>
          <label className="block"><span className="label">产品描述</span><textarea className="input" rows={2} name="description" /></label>
          <label className="block"><span className="label">优点(每行一条)</span><textarea className="input" rows={2} name="pros" placeholder={"支撑力强\n耐用"} /></label>
          <label className="block"><span className="label">缺点(每行一条)</span><textarea className="input" rows={2} name="cons" placeholder={"价格高\n需破开期"} /></label>
          <label className="block"><span className="label">提交人昵称</span><input className="input" name="submitter" defaultValue={submitter} /></label>
          <button className="btn-primary w-full">📤 提交装备(等待审核)</button>
        </SaveForm>
      </CollapsibleSection>

      {pending.length > 0 && (
        <section className="card">
          <p className="text-amber-300 font-bold">⚠️ 待审核装备 ({pending.length})</p>
          <ul className="space-y-2 mt-3">
            {pending.map((p: any) => (
              <li key={p.id} className="flex items-center justify-between rounded p-2 bg-amber-300/5 border border-amber-300/20">
                <div>
                  <span className="font-bold text-slate-100">{p.brand.nameCn}</span>
                  <span className="text-slate-300 ml-2">{p.seriesName}</span>
                  <div className="text-xs text-slate-500 mt-1">{p.category} · 提交人:{p.submittedBy ?? "匿名"}</div>
                </div>
                <SaveForm action={verifyEquipProductAction} successMsg="✅ 已通过" onSuccess={reload}>
                  <input type="hidden" name="id" value={p.id} />
                  <button className="text-mint-brand text-xs">✓ 通过</button>
                </SaveForm>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// ============ 品牌详情 ============
function BrandDetail({ id, fromTab }: { id: number; fromTab?: string }) {
  const { data, loading } = useLocalData(async () => {
    const brand = await getEquipBrand(id);
    const products = brand ? await getEquipProductsByBrand(id) : [];
    return { brand, products };
  });
  const backHref = `/equipment?tab=${fromTab ?? "brand"}`;
  if (loading || !data) return <LoadingShell />;
  const { brand, products } = data;
  if (!brand) return <div className="card">品牌未找到。<Link className="text-cyan-brand" href={backHref}>← 返回</Link></div>;
  const byCategory: Record<string, any[]> = {};
  for (const p of products) (byCategory[p.category] ??= []).push(p);

  return (
    <div className="space-y-4">
      <Link href={backHref} className="inline-flex items-center text-cyan-brand text-sm active:opacity-70">← 返回品牌列表</Link>
      <header className="card flex items-start gap-4">
        <div className="text-7xl">{brand.logoEmoji}</div>
        <div className="flex-1">
          <div className="text-amber-400 font-bold text-2xl">{brand.nameCn}</div>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-slate-400 text-xs">🌍 {brand.country}</span>
            {brand.tier && <span className="pill border border-amber-400/40 text-amber-300 text-xs">{brand.tier}</span>}
          </div>
          <div className="text-slate-300 text-sm mt-3 leading-relaxed">{brand.description}</div>
        </div>
      </header>

      <p className="text-slate-300 font-bold">📦 该品牌收录的产品 ({products.length} 个)</p>
      {Object.entries(byCategory).map(([cat, ps]) => (
        <div key={cat} className="card">
          <div className="text-amber-400 font-bold mb-2">{catEmoji(cat)} {cat} ({ps.length})</div>
          <ul className="space-y-1">
            {ps.map((p: any) => (
              <li key={p.id}>
                <Link href={`/equipment?tab=${fromTab ?? "brand"}&b=${id}&p=${p.id}`} className="flex justify-between items-center px-2 py-2 rounded hover:bg-ink-900/60 active:bg-ink-900/80">
                  <div>
                    <span className="text-slate-100">{p.seriesName}</span>
                    {p.verified === 0 && <span className="pill border border-amber-300/30 text-amber-300 text-xs ml-2">⚠ 待审核</span>}
                    <div className="text-xs text-amber-300">💰 {p.priceRange ?? "—"}</div>
                  </div>
                  <span className="text-cyan-brand text-sm">查看 →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

// ============ 产品详情(含社区五维评分) ============
function ProductDetail({ id, fromTab, fromBrand }: { id: number; fromTab?: string; fromBrand?: string }) {
  const { data, loading, reload } = useLocalData(async () => {
    const p = await getEquipProduct(id);
    if (!p) return { p: null } as any;
    const summary = await getEquipScoreSummary(id);
    const ratings = await getEquipRatings(id, 50);
    return { p, summary, ratings };
  });

  const backParams = new URLSearchParams();
  backParams.set("tab", fromTab ?? "products");
  if (fromBrand) backParams.set("b", fromBrand);
  const backHref = `/equipment?${backParams.toString()}`;

  if (loading || !data) return <LoadingShell />;
  const { p, summary, ratings } = data;
  if (!p) return <div className="card">产品不存在。<Link className="text-cyan-brand" href={backHref}>← 返回</Link></div>;

  const pros = parseJsonField<string[]>(p.pros, []);
  const cons = parseJsonField<string[]>(p.cons, []);

  return (
    <div className="space-y-5">
      <Link href={backHref} className="inline-flex items-center text-cyan-brand text-sm active:opacity-70">← 返回列表</Link>

      <header className="card flex items-start gap-4">
        <div className="text-7xl">{catEmoji(p.category)}</div>
        <div className="flex-1">
          <div className="text-amber-400 font-bold text-xl">{p.brand.logoEmoji} {p.brand.nameCn}</div>
          <h2 className="font-display text-xl text-slate-100 mt-1">{p.seriesName}</h2>
          <div className="text-amber-300 text-sm mt-1">💰 {p.priceRange ?? "—"}</div>
          <div className="text-xs text-slate-500 mt-1">{p.category}{p.tier ? ` · ${p.tier}` : ""}</div>
        </div>
      </header>

      {/* 五维评分面板 */}
      <section className="grid md:grid-cols-2 gap-4">
        {summary ? (
          <div className="card">
            <div className="font-display text-6xl text-amber-400">{summary.overall.toFixed(1)}</div>
            <div className="text-xs text-slate-400 mt-1">综合评分 · 满分 10.0</div>
            <div className="text-amber-400 text-lg tracking-widest mt-2">
              {"★".repeat(Math.floor(summary.overall / 2))}{"☆".repeat(5 - Math.floor(summary.overall / 2))}
            </div>
            <div className="text-xs text-slate-500 mt-1">{summary.count} 条评价</div>
          </div>
        ) : (
          <div className="card text-center text-slate-500">还未评分 · 「⭐ 我要打分」Tab 第一个评分</div>
        )}
        <div className="card space-y-2">
          {summary ? EQUIP_DIM_LABELS.map((dim, i) => {
            const score = (summary as any)[`dim${i + 1}`] ?? 0;
            return (
              <div key={dim} className="flex items-center gap-2 text-xs">
                <span className="text-slate-300 w-16">{dim}</span>
                <div className="flex-1 bg-ink-900 rounded h-2 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-amber-400 to-rose-brand" style={{ width: `${(score / 10) * 100}%` }} />
                </div>
                <span className="text-amber-400 w-12 text-right">{score.toFixed(1)}/10</span>
              </div>
            );
          }) : <div className="text-slate-500 text-sm">还没有评分数据</div>}
        </div>
      </section>

      {/* 描述 + 优缺点 */}
      <section className="card">
        <div className="text-slate-200 text-sm leading-relaxed">{p.description}</div>
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <div>
            <div className="text-mint-brand text-sm font-bold mb-1">✓ 优点</div>
            <ul className="text-slate-300 text-sm space-y-1 list-disc list-inside">{pros.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
          <div>
            <div className="text-amber-300 text-sm font-bold mb-1">⚠ 缺点</div>
            <ul className="text-slate-300 text-sm space-y-1 list-disc list-inside">{cons.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        </div>
      </section>

      {/* 全部评价 */}
      <section className="card">
        <div className="card-title mb-3">💬 全部评价</div>
        {ratings.length === 0 ? (
          <div className="text-slate-400 text-sm">还没有评价。「⭐ 我要打分」Tab 来当第一个吧!</div>
        ) : (
          <ul className="space-y-2">
            {ratings.map((r: any) => {
              const full = Math.floor((r.overall ?? 0) / 2);
              return (
                <li key={r.id} className="rounded-lg p-3 bg-ink-900/50 border border-ink-600">
                  <div className="flex justify-between items-center text-sm">
                    <div>
                      <span className="text-amber-400 font-semibold">👤 {r.userName ?? "匿名"}</span>
                      <span className="text-amber-400 mx-2">{"★".repeat(full)}{"☆".repeat(5 - full)}</span>
                      <span className="text-xs text-slate-500">{r.overall?.toFixed(1)}</span>
                    </div>
                    <span className="text-xs text-slate-500">{toLocalIsoStr(new Date(r.createdAt))}</span>
                  </div>
                  <div className="text-slate-200 text-sm mt-2">{r.review}</div>
                  <SaveForm action={likeEquipRatingAction} successMsg="👍" onSuccess={reload} className="text-right">
                    <input type="hidden" name="id" value={r.id} />
                    <button className="text-amber-400 text-xs">👍 {r.likes}</button>
                  </SaveForm>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function toLocalIsoStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
