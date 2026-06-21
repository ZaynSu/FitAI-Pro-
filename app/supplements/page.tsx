"use client";
// 补剂推荐 — 复刻 pages/2_补剂推荐.py
// 6 tab: 个性化推荐 / 品牌库 / 产品库 / 我要打分 / 我的服用周期 / AI 营养师
// 数据层改手机本地 IndexedDB，页面改客户端组件；各子视图各自 useLocalData
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loadProfile } from "@/lib/profile";
import { loadChat } from "@/lib/chat";
import { getCategoryInfo, getGoalStack, getDimensions, getCategories as getSuppCats } from "@/lib/supplement-data";
import {
  getAllBrands, getBrand, getProductsByBrand, getProductsByCategory,
  getProduct, getAllSupplementCategories, getProductRatings, getProductScoreSummary,
  getSupplementCycles, getActiveSupplementCycle, parseJsonField,
  getPendingProducts, getActiveStack,
} from "@/lib/supplements";
import { Tabs } from "@/components/tabs";
import { ChatBox } from "@/components/chat-box";
import { SaveForm } from "@/components/save-form";
import { CollapsibleSection } from "@/components/collapsible-section";
import { useLocalData, LoadingShell } from "@/lib/use-local-data";
import { localTodayIso, toLocalIso } from "@/lib/dates";
import {
  submitRatingAction, likeRatingAction, startCycleAction, endCycleAction,
  submitProductAction, verifyProductAction, addToMyStackAction, removeFromMyStackAction, analyzeMyStackAction,
} from "./actions";

export default function SupplementsPage() {
  return (
    <Suspense fallback={<LoadingShell />}>
      <SupplementsInner />
    </Suspense>
  );
}

function SupplementsInner() {
  const sp = useSearchParams();
  const p = sp.get("p");
  const b = sp.get("b");
  const tab = sp.get("tab") ?? undefined;
  if (p) return <ProductDetail id={Number(p)} fromTab={tab} fromBrand={b ?? undefined} />;
  if (b) return <BrandDetail id={Number(b)} fromTab={tab} />;
  return <MainView />;
}

function MainView() {
  const { data, loading, reload } = useLocalData(async () => {
    const profile = await loadProfile();
    const allBrands = await getAllBrands();
    const allCats = await getAllSupplementCategories();
    const chatHistory = await loadChat("supplement", 100);
    const myStack = await getActiveStack();
    const goal = profile?.goal ?? "健康维持";
    const stack = getGoalStack(goal);
    const coreData = await Promise.all(stack.coreCategories.map(async (c) => ({
      category: c,
      products: (await getProductsByCategory(c)).slice(0, 3),
    })));
    return { profile, allBrands, allCats, chatHistory, myStack, goal, stack, coreData };
  });

  if (loading || !data) return <LoadingShell />;
  const { profile, allBrands, allCats, chatHistory, myStack, goal, stack, coreData } = data;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-mint-brand to-cyan-brand bg-clip-text text-transparent">
          💊 补剂中心
        </h1>
        <p className="text-slate-400 text-sm mt-2">
          覆盖 {allBrands.length} 个品牌 · 五维社区评分 · AI 个性化推荐
        </p>
      </header>

      <Tabs
        defaultValue="rec"
        items={[
          { value: "rec", label: "🎯 个性化推荐" },
          { value: "brand", label: "🏷 品牌库" },
          { value: "products", label: "📦 产品库" },
          { value: "rate", label: "⭐ 我要打分" },
          { value: "submit", label: "➕ 提交新产品" },
          { value: "ai", label: "🤖 AI 营养师" },
        ]}
      >
        {{
          rec: (
            <div className="space-y-4">
              {!profile ? (
                <div className="card text-amber-300">⚠️ 请先在「用户档案」填写个人信息以获取个性化推荐</div>
              ) : (
                <>
                  <div className="card flex items-center gap-4">
                    <span className="text-slate-400 text-xs">基于目标:</span>
                    <span className="font-display text-xl text-mint-brand">{goal}</span>
                    <span className="text-slate-400 text-xs">{stack.description}</span>
                  </div>
                  <p className="text-slate-300 font-bold">🎯 推荐核心品类</p>
                  <div className="grid md:grid-cols-3 gap-3">
                    {coreData.map(({ category, products }) => {
                      const info = getCategoryInfo(category);
                      return (
                        <div key={category} className="card">
                          <div className="text-3xl">{info.emoji}</div>
                          <div className="text-mint-brand font-bold mt-1">{category}</div>
                          <div className="text-slate-400 text-xs mt-1">{info.description}</div>
                          <div className="text-amber-300 text-xs mt-3">热门产品:</div>
                          {products.map((p: any) => (
                            <div key={p.id} className="text-slate-300 text-sm mt-1">
                              • {p.brand.nameCn} - {p.seriesName.slice(0, 18)}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-slate-300 font-bold mt-4">➕ 进阶可选品类</p>
                  <div className="grid md:grid-cols-3 gap-3">
                    {stack.advancedCategories.map((c) => {
                      const info = getCategoryInfo(c);
                      return (
                        <div key={c} className="card opacity-75">
                          <div className="text-2xl">{info.emoji}</div>
                          <div className="text-mint-brand">{c}</div>
                          <div className="text-slate-400 text-xs mt-1">{info.description}</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* ===== 我的补剂使用清单 + AI 三分类 ===== */}
                  <MyStack stack={myStack} suppCats={allCats} reload={reload} />
                </>
              )}
            </div>
          ),

          brand: (
            <div className="grid md:grid-cols-3 gap-3">
              {allBrands.map((b: any) => (
                <Link
                  key={b.id}
                  href={`/supplements?tab=brand&b=${b.id}`}
                  className="card hover:border-mint-brand/60 transition block active:scale-[0.98]"
                >
                  <div className="text-3xl">{b.logoEmoji}</div>
                  <div className="text-mint-brand font-bold mt-1">{b.nameCn}</div>
                  <div className="text-slate-400 text-xs">{b.nameEn} · {b.country}</div>
                  <div className="pill border border-mint-brand/40 text-mint-brand text-xs mt-2">{b.tier}</div>
                  <div className="text-slate-300 text-sm mt-2 leading-relaxed">{b.description}</div>
                </Link>
              ))}
            </div>
          ),

          products: <ProductList />,

          rate: <RatingForm allCats={allCats} userName={profile?.name ?? "匿名用户"} />,

          submit: <SubmitProductForm allBrands={allBrands} submitter={profile?.name ?? ""} />,

          ai: (
            <ChatBox
              module="supplement"
              initial={chatHistory as any}
              starters={[
                "🥛 75kg 增肌该选什么蛋白粉？",
                "🚫 乳糖不耐受推荐什么？",
                "🆚 金标乳清和 ISO100 哪个好？",
                "🎓 学生党性价比之选",
                "🔥 减脂期补剂组合",
                "💊 我现在吃的补剂有必要吗？",
              ]}
              placeholder="向 AI 营养师提问..."
              intro={{
                title: "🤖 AI 营养师 · 多轮对话",
                desc: "基于你的档案（年龄/体重/目标/伤病）给个性化补剂建议——帮你省钱、保命、用对。也可以在「个性化推荐」里填写在用补剂，让 AI 做推荐/安慰/不符合三分类。",
              }}
            />
          ),
        }}
      </Tabs>
    </div>
  );
}

function MyStack({ stack, suppCats, reload }: { stack: any[]; suppCats: string[]; reload: () => void }) {
  const tagBadge = (tag: string | null) => {
    if (!tag) return null;
    const map: Record<string, { c: string; l: string }> = {
      recommend: { c: "border-mint-brand/60 text-mint-brand bg-mint-brand/10", l: "✅ 推荐" },
      placebo: { c: "border-amber-300/60 text-amber-300 bg-amber-300/10", l: "⚠️ 安慰" },
      mismatch: { c: "border-rose-brand/60 text-rose-brand bg-rose-brand/10", l: "❌ 不符合" },
    };
    const m = map[tag];
    if (!m) return null;
    return <span className={`pill border text-xs ${m.c}`}>{m.l}</span>;
  };

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <p className="text-slate-300 font-bold">💊 我的补剂使用清单</p>
        <SaveForm action={analyzeMyStackAction} successMsg="🤖 AI 已重新分类" pendingMsg="🤖 AI 三分类分析中…" onSuccess={reload}>
          <button className="btn-ghost text-xs" disabled={stack.length === 0}>🤖 AI 三分类分析</button>
        </SaveForm>
      </div>
      <p className="text-xs text-slate-500 mb-3">
        填了在用补剂后,「训练页 → AI 联动建议」会直接推荐你已经买的产品,不推销新品牌。
      </p>

      <SaveForm action={addToMyStackAction} successMsg="✅ 已添加" resetOnSuccess onSuccess={reload} className="card grid grid-cols-2 sm:grid-cols-6 gap-2 items-end mb-3">
        <label className="col-span-2 sm:col-span-2">
          <span className="label">补剂名 *</span>
          <input className="input" name="productName" placeholder="如 乳清蛋白" required />
        </label>
        <label className="col-span-1">
          <span className="label">品牌</span>
          <input className="input" name="brand" placeholder="MyProtein" />
        </label>
        <label className="col-span-1">
          <span className="label">品类</span>
          <select className="input" name="category" defaultValue="">
            <option value="">—</option>
            {suppCats.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="col-span-1">
          <span className="label">剂量</span>
          <input className="input" name="dosage" placeholder="30g" />
        </label>
        <button className="btn-primary col-span-1">添加</button>
      </SaveForm>

      {stack.length === 0 ? (
        <div className="card text-slate-400 text-sm text-center">还没添加在用补剂。添加后 AI 教练会基于你已购买的品牌给训后建议。</div>
      ) : (
        <ul className="space-y-2">
          {stack.map((s) => (
            <li key={s.id} className="card">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-100">{s.productName}</span>
                    {s.brand && <span className="text-xs text-slate-500">{s.brand}</span>}
                    {tagBadge(s.aiTag)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {[s.category, s.dosage, `开始 ${s.startDate}`].filter(Boolean).join(" · ")}
                  </div>
                  {s.aiReason && (
                    <div className="text-sm text-slate-300 mt-2 bg-ink-700/40 rounded p-2 border border-ink-600/60">
                      {s.aiReason}
                    </div>
                  )}
                </div>
                <SaveForm action={removeFromMyStackAction} successMsg="已删除" onSuccess={reload}>
                  <input type="hidden" name="id" value={s.id} />
                  <button className="text-rose-brand/80 text-xs">删除</button>
                </SaveForm>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ProductList() {
  const { data, loading } = useLocalData(async () => {
    const products = await getProductsByCategory();
    return { products };
  });
  if (loading || !data) return <LoadingShell />;
  const { products } = data;
  return (
    <div className="space-y-2">
      <div className="text-slate-400 text-sm">共 {products.length} 个产品 · 点击进入详情</div>
      {products.map((p: any) => (
        <Link
          key={p.id}
          href={`/supplements?tab=products&p=${p.id}`}
          className="card flex items-start gap-3 hover:border-mint-brand/40 transition active:scale-[0.98]"
        >
          <div className="text-3xl">{getCategoryInfo(p.category).emoji}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-mint-brand">{p.brand.logoEmoji} {p.brand.nameCn}</span>
              {p.verified === 0 && <span className="pill border border-amber-300/30 text-amber-300 text-xs">⚠ 待审核</span>}
            </div>
            <div className="text-slate-100 text-sm mt-1">{p.seriesName}</div>
            <div className="text-amber-300 text-xs mt-1">💰 ¥{p.refPriceMin ?? 0} - {p.refPriceMax ?? 0}</div>
          </div>
          <div className="text-mint-brand text-sm">→</div>
        </Link>
      ))}
    </div>
  );
}

function SubmitProductForm({ allBrands, submitter }: { allBrands: any[]; submitter: string }) {
  const { data, loading, reload } = useLocalData(async () => {
    const pending = await getPendingProducts();
    return { pending };
  });
  const suppCats = getSuppCats();
  if (loading || !data) return <LoadingShell />;
  const { pending } = data;
  return (
    <div className="space-y-5">
      <p className="text-slate-300 font-bold">没找到你在用的补剂?提交它!通过审核后将进入产品库</p>

      <CollapsibleSection title="提交新产品" hasData={false} savedPrefix="已提交" reopenLabel="再提交一个">
      <SaveForm action={submitProductAction} successMsg="✅ 产品已提交,等待审核" resetOnSuccess onSuccess={reload} className="card space-y-4">
        {/* 品牌选择 — 单选切换 */}
        <p className="text-slate-200 font-bold text-sm">1. 品牌信息</p>
        <div className="space-y-3">
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input type="radio" name="brandMode" value="existing" defaultChecked /> 从已有品牌选择
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input type="radio" name="brandMode" value="new" /> 新增品牌(一并提交审核)
            </label>
          </div>

          <select className="input" name="brandId" defaultValue="">
            <option value="">—</option>
            {allBrands.map((b) => <option key={b.id} value={b.id}>{b.logoEmoji} {b.nameCn} ({b.nameEn})</option>)}
          </select>

          <details>
            <summary className="cursor-pointer text-cyan-brand text-sm">▶ 新品牌资料(仅在选了"新增品牌"时使用)</summary>
            <div className="mt-3 grid md:grid-cols-2 gap-2">
              <input className="input" name="newBrandName" placeholder="品牌中文名" />
              <input className="input" name="newBrandNameEn" placeholder="品牌英文名" />
              <input className="input" name="newBrandCountry" placeholder="产地国家" />
              <input className="input" name="newBrandEmoji" placeholder="品牌图标 emoji" defaultValue="🏷" />
              <textarea className="input md:col-span-2" name="newBrandDesc" rows={2} placeholder="品牌简介(一句话)" />
            </div>
          </details>
        </div>

        {/* 产品信息 */}
        <p className="text-slate-200 font-bold text-sm mt-3">2. 产品信息</p>
        <div className="grid md:grid-cols-2 gap-2">
          <label><span className="label">品类</span>
            <select className="input" name="category" defaultValue={suppCats[0]}>
              {suppCats.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label><span className="label">系列/产品名 *</span><input className="input" name="seriesName" placeholder="例如:金标乳清" required /></label>
          <label><span className="label">子类型(可选)</span><input className="input" name="subcategory" placeholder="例如:浓缩乳清" /></label>
          <label><span className="label">规格(/ 分隔)</span><input className="input" name="sizes" placeholder="2lb / 5lb" /></label>
          <label><span className="label">最低参考价 ¥</span><input className="input" type="number" name="refPriceMin" defaultValue="0" /></label>
          <label><span className="label">最高参考价 ¥</span><input className="input" type="number" name="refPriceMax" defaultValue="0" /></label>
        </div>
        <label className="block"><span className="label">口味(/ 分隔)</span><input className="input" name="flavors" placeholder="巧克力 / 香草 / 草莓" /></label>
        <label className="block"><span className="label">产品描述</span><textarea className="input" rows={2} name="description" /></label>
        <label className="block"><span className="label">核心卖点(每行一条)</span><textarea className="input" rows={3} name="keyFeatures" placeholder={"每勺24g蛋白\n含5.5g BCAA\nInformed-Choice认证"} /></label>
        <label className="block"><span className="label">认证标志(/ 分隔)</span><input className="input" name="certifications" placeholder="Informed-Choice / BSCG" /></label>
        <div className="grid md:grid-cols-2 gap-2">
          <label><span className="label">服用时机</span><input className="input" name="usageTiming" placeholder="训练后30分钟内" /></label>
          <label><span className="label">推荐剂量</span><input className="input" name="dosage" placeholder="每次1勺(30g)" /></label>
        </div>
        <label className="block"><span className="label">注意事项(可选)</span><input className="input" name="cautions" placeholder="乳糖不耐受者注意..." /></label>
        <label className="block"><span className="label">提交人昵称</span><input className="input" name="submitter" defaultValue={submitter} /></label>
        <button className="btn-primary w-full">📤 提交产品(等待审核)</button>
      </SaveForm>
      </CollapsibleSection>

      {/* 待审核 */}
      {pending.length > 0 && (
        <section className="card">
          <p className="text-amber-300 font-bold">⚠️ 待审核产品 ({pending.length})</p>
          <ul className="space-y-2 mt-3">
            {pending.map((p: any) => (
              <li key={p.id} className="flex items-center justify-between rounded p-2 bg-amber-300/5 border border-amber-300/20">
                <div>
                  <span className="font-bold text-slate-100">{p.brand.nameCn}</span>
                  <span className="text-slate-300 ml-2">{p.seriesName}</span>
                  <div className="text-xs text-slate-500 mt-1">{p.category} · 提交人:{p.submittedBy ?? "匿名"}</div>
                </div>
                <SaveForm action={verifyProductAction} successMsg="✓ 已通过" onSuccess={reload}>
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

function RatingForm({ allCats, userName }: { allCats: string[]; userName: string }) {
  const { data, loading } = useLocalData(async () => {
    const products = await getProductsByCategory(allCats[0]);
    return { products };
  });
  if (loading || !data) return <LoadingShell />;
  const { products } = data;
  return (
    <CollapsibleSection title="评分" hasData={false} savedPrefix="已提交" reopenLabel="再评一个">
    <SaveForm action={submitRatingAction} successMsg="🎉 评价已提交,感谢分享" resetOnSuccess className="card space-y-4">
      <p className="text-slate-300 font-bold">分享你的真实使用体验,帮助其他用户</p>
      <label className="block">
        <span className="label">1. 选择品类</span>
        <select name="rateCategory" className="input" defaultValue={allCats[0]}>
          {allCats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="label">2. 选择产品 (默认显示首品类下的产品,如需切换请先在产品库选)</span>
        <select name="productId" className="input">
          {products.map((p: any) => <option key={p.id} value={p.id}>{p.brand.nameCn} - {p.seriesName}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="label">3. 你使用的口味(可选)</span>
        <input className="input" name="flavor" placeholder="如:巧克力" />
      </label>
      <p className="text-slate-300 text-sm font-bold mt-2">4. 五维评分(1-10 分)</p>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <label key={i} className="block">
            <span className="label">维度 {i}</span>
            <input type="number" name={`dim${i}`} min={1} max={10} placeholder="1-10" className="input" />
          </label>
        ))}
      </div>
      <label className="block">
        <span className="label">5. 写下你的使用感受</span>
        <textarea name="review" rows={3} className="input" placeholder="例如:溶解度很好,几乎没结块,口味偏甜..." required />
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

// ============ 品牌详情 ============
function BrandDetail({ id, fromTab }: { id: number; fromTab?: string }) {
  const { data, loading } = useLocalData(async () => {
    const brand = await getBrand(id);
    const products = brand ? await getProductsByBrand(id) : [];
    return { brand, products };
  });
  const backHref = `/supplements?tab=${fromTab ?? "brand"}`;
  if (loading || !data) return <LoadingShell />;
  const { brand, products } = data;
  if (!brand) return <div className="card">品牌未找到。<Link className="text-cyan-brand" href={backHref}>← 返回</Link></div>;
  const byCategory: Record<string, any[]> = {};
  for (const p of products) {
    if (!byCategory[p.category]) byCategory[p.category] = [];
    byCategory[p.category].push(p);
  }

  return (
    <div className="space-y-4">
      <Link href={backHref} className="inline-flex items-center text-cyan-brand text-sm active:opacity-70">← 返回品牌列表</Link>
      <header className="card flex items-start gap-4">
        <div className="text-7xl">{brand.logoEmoji}</div>
        <div className="flex-1">
          <div className="text-mint-brand font-bold text-2xl">{brand.nameCn}</div>
          <div className="text-slate-400 text-sm">{brand.nameEn}</div>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-slate-400 text-xs">🌍 {brand.country}</span>
            <span className="pill border border-mint-brand/40 text-mint-brand text-xs">{brand.tier}</span>
          </div>
          <div className="text-slate-300 text-sm mt-3 leading-relaxed">{brand.description}</div>
        </div>
      </header>

      <p className="text-slate-300 font-bold">📦 该品牌收录的产品 ({products.length} 个)</p>
      {Object.entries(byCategory).map(([cat, ps]) => (
        <div key={cat} className="card">
          <div className="text-cyan-brand font-bold mb-2">{getCategoryInfo(cat).emoji} {cat} ({ps.length})</div>
          <ul className="space-y-1">
            {ps.map((p: any) => (
              <li key={p.id}>
                <Link href={`/supplements?tab=${fromTab ?? "brand"}&b=${id}&p=${p.id}`} className="flex justify-between items-center px-2 py-2 rounded hover:bg-ink-900/60 active:bg-ink-900/80">
                  <div>
                    <span className="text-slate-100">{p.seriesName}</span>
                    {p.verified === 0 && <span className="pill border border-amber-300/30 text-amber-300 text-xs ml-2">⚠ 待审核</span>}
                    <div className="text-xs text-amber-300">💰 ¥{p.refPriceMin ?? 0} - {p.refPriceMax ?? 0}</div>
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

// ============ 产品详情 ============
function ProductDetail({ id, fromTab, fromBrand }: { id: number; fromTab?: string; fromBrand?: string }) {
  const { data, loading, reload } = useLocalData(async () => {
    const p = await getProduct(id);
    if (!p) return { p: null } as any;
    const summary = await getProductScoreSummary(id);
    const ratings = await getProductRatings(id, 50);
    const activeCycle = await getActiveSupplementCycle(p.seriesName, p.category);
    const allCycles = await getSupplementCycles(p.seriesName, p.category);
    return { p, summary, ratings, activeCycle, allCycles };
  });

  const backParams = new URLSearchParams();
  backParams.set("tab", fromTab ?? "products");
  if (fromBrand) backParams.set("b", fromBrand);
  const backHref = `/supplements?${backParams.toString()}`;

  if (loading || !data) return <LoadingShell />;
  const { p, summary, ratings, activeCycle, allCycles } = data;
  if (!p) return <div className="card">产品不存在。<Link className="text-cyan-brand" href={backHref}>← 返回</Link></div>;

  const catInfo = getCategoryInfo(p.category);
  const dims = getDimensions(p.category);
  const sizes = parseJsonField<string[]>(p.sizes, []);
  const flavors = parseJsonField<string[]>(p.flavors, []);
  const keyFeatures = parseJsonField<string[]>(p.keyFeatures, []);
  const certifications = parseJsonField<string[]>(p.certifications, []);
  const pastCycles = allCycles.filter((c: any) => c.endDate);

  let daysSoFar: number | string = "—";
  if (activeCycle) {
    const start = new Date(activeCycle.startDate + "T00:00:00Z").getTime();
    daysSoFar = Math.round((Date.now() - start) / 86400000) + 1;
  }

  return (
    <div className="space-y-5">
      <Link href={backHref} className="inline-flex items-center text-cyan-brand text-sm active:opacity-70">← 返回列表</Link>

      {/* 顶部 */}
      <header className="card flex items-start gap-4">
        <div className="text-7xl">{catInfo.emoji}</div>
        <div className="flex-1">
          <div className="text-mint-brand font-bold text-xl">{p.brand.logoEmoji} {p.brand.nameCn}</div>
          <h2 className="font-display text-xl text-slate-100 mt-1">{p.seriesName}</h2>
          <div className="text-amber-300 text-sm mt-1">💰 ¥{p.refPriceMin ?? 0} - {p.refPriceMax ?? 0}</div>
          <div className="text-xs text-slate-500 mt-1">{p.category}{p.subcategory ? ` · ${p.subcategory}` : ""}</div>
        </div>
      </header>

      {/* 评分面板 */}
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
          {summary ? dims.map((dim, i) => {
            const score = (summary as any)[`dim${i + 1}`] ?? 0;
            const pct = (score / 10) * 100;
            return (
              <div key={dim} className="flex items-center gap-2 text-xs">
                <span className="text-slate-300 w-20">{dim}</span>
                <div className="flex-1 bg-ink-900 rounded h-2 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-mint-brand to-cyan-brand" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-mint-brand w-12 text-right">{score.toFixed(1)}/10</span>
              </div>
            );
          }) : <div className="text-slate-500 text-sm">还没有评分数据</div>}
        </div>
      </section>

      {/* 描述 + 卖点 */}
      <section className="card">
        <div className="text-slate-200 text-sm leading-relaxed">{p.description}</div>
        {keyFeatures.length > 0 && (
          <>
            <p className="text-mint-brand font-bold text-sm mt-3">✓ 核心卖点</p>
            {keyFeatures.map((f, i) => <div key={i} className="text-mint-brand text-sm">✓ {f}</div>)}
          </>
        )}
        <div className="grid md:grid-cols-2 gap-3 mt-3 text-xs text-slate-400">
          <div>🕐 服用时机:<span className="text-slate-200 ml-1">{p.usageTiming ?? "—"}</span></div>
          <div>📏 推荐剂量:<span className="text-slate-200 ml-1">{p.dosage ?? "—"}</span></div>
          <div>📦 规格:<span className="text-slate-200 ml-1">{sizes.join(" / ") || "—"}</span></div>
          {flavors.length > 0 && (
            <div>🍬 口味:<span className="text-slate-200 ml-1">{flavors.slice(0, 6).join(" / ")}{flavors.length > 6 ? ` 等 ${flavors.length} 种` : ""}</span></div>
          )}
        </div>
        {certifications.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {certifications.map((c) => <span key={c} className="pill border border-cyan-brand/40 text-cyan-brand text-[10px]">{c}</span>)}
          </div>
        )}
        {p.cautions && <div className="text-rose-brand text-xs mt-2">⚠ {p.cautions}</div>}
      </section>

      {/* 服用周期 */}
      <section className="card">
        <div className="card-title mb-2">💊 我的服用周期</div>
        {activeCycle ? (
          <>
            <div className="rounded-lg p-3 mb-3 border border-mint-brand/30 bg-mint-brand/5">
              <span className="text-mint-brand font-bold">🟢 进行中</span>
              <span className="text-slate-300 text-sm ml-2">· 已服用 <b className="text-mint-brand">第 {daysSoFar} 天</b></span>
              <div className="text-xs text-slate-400 mt-1">开始日期:{activeCycle.startDate} · 剂量:{activeCycle.dosage ?? "—"}</div>
            </div>
            <SaveForm action={endCycleAction} successMsg="✅ 周期已结束" onSuccess={reload} className="flex gap-2 items-end">
              <input type="hidden" name="id" value={activeCycle.id} />
              <label className="flex-1">
                <span className="label">结束备注(可选)</span>
                <input className="input" name="endNote" placeholder="例如:用完了一罐" />
              </label>
              <button className="btn-ghost text-rose-brand/80">🔚 结束本周期</button>
            </SaveForm>
          </>
        ) : (
          <details>
            <summary className="cursor-pointer text-cyan-brand text-sm">➕ 开始一个新的服用周期</summary>
            <SaveForm action={startCycleAction} successMsg="✅ 已开始新周期" onSuccess={reload} className="mt-3 grid md:grid-cols-3 gap-2 items-end">
              <input type="hidden" name="productName" value={p.seriesName} />
              <input type="hidden" name="brand" value={p.brand.nameCn} />
              <input type="hidden" name="category" value={p.category} />
              <label><span className="label">开始日期</span><input className="input" type="date" name="startDate" defaultValue={localTodayIso()} required /></label>
              <label><span className="label">剂量备注</span><input className="input" name="dosage" placeholder="每天1勺 30g" /></label>
              <label><span className="label">备注(可选)</span><input className="input" name="notes" placeholder="训练后服用" /></label>
              <button className="btn-primary md:col-span-3">✅ 开始服用周期</button>
            </SaveForm>
          </details>
        )}
        {pastCycles.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-slate-300 text-sm">📋 历史周期 ({pastCycles.length} 次)</summary>
            <ul className="mt-2 space-y-1">
              {pastCycles.map((c: any) => {
                const dur = c.endDate
                  ? Math.round((new Date(c.endDate + "T00:00:00Z").getTime() - new Date(c.startDate + "T00:00:00Z").getTime()) / 86400000) + 1
                  : "—";
                return (
                  <li key={c.id} className="text-sm rounded px-3 py-2 bg-ink-900/50 border-l-2 border-cyan-brand">
                    <span className="text-cyan-brand">{c.startDate} ~ {c.endDate}</span>
                    <span className="text-slate-300 ml-2">· 共 {dur} 天</span>
                    {c.notes && <div className="text-xs text-slate-500 mt-1">{c.notes}</div>}
                  </li>
                );
              })}
            </ul>
          </details>
        )}
      </section>

      {/* 评论流 */}
      <section className="card">
        <div className="card-title mb-3">💬 全部评价</div>
        {ratings.length === 0 ? (
          <div className="text-slate-400 text-sm">还没有评价。「⭐ 我要打分」Tab 来当第一个吧!</div>
        ) : (
          <ul className="space-y-2">
            {ratings.map((r: any) => {
              const full = Math.floor((r.overall ?? 0) / 2);
              const d = new Date(r.createdAt);
              return (
                <li key={r.id} className="rounded-lg p-3 bg-ink-900/50 border border-ink-600">
                  <div className="flex justify-between items-center text-sm">
                    <div>
                      <span className="text-mint-brand font-semibold">👤 {r.userName ?? "匿名"}</span>
                      <span className="text-amber-400 mx-2">{"★".repeat(full)}{"☆".repeat(5 - full)}</span>
                      <span className="text-xs text-slate-500">{r.overall?.toFixed(1)}{r.flavor ? ` · ${r.flavor}` : ""}</span>
                    </div>
                    <span className="text-xs text-slate-500">{toLocalIso(d)} {String(d.getHours()).padStart(2, "0")}:{String(d.getMinutes()).padStart(2, "0")}</span>
                  </div>
                  <div className="text-slate-200 text-sm mt-2">{r.review}</div>
                  <SaveForm action={likeRatingAction} successMsg="👍" onSuccess={reload} className="text-right">
                    <input type="hidden" name="id" value={r.id} />
                    <button className="text-cyan-brand text-xs">👍 {r.likes}</button>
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
