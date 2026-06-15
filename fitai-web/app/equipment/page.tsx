// 辅助工具 — 复刻 pages/5_辅助工具.py
// 5 tab: 智能推荐 / 工具品类 / 品牌产品库 / 我的评测 / AI 顾问
// 详情页通过 ?p=... 进入
import Link from "next/link";
import { loadProfile } from "@/lib/profile";
import { listSessions } from "@/lib/sessions";
import { loadChat } from "@/lib/chat";
import {
  EQUIPMENT_CATEGORIES, EQUIPMENT_BRANDS, RATING_DIMENSIONS,
  getBrandsByCategory, recommendEquipmentFromNotes,
} from "@/lib/equipment-data";
import { getEquipmentRating, getAllEquipmentRatings, getEquipmentJournals } from "@/lib/equipment";
import { Tabs } from "@/components/tabs";
import { ChatBox } from "@/components/chat-box";
import { rateEquipmentAction, addJournalAction, deleteJournalAction } from "./actions";
import { toLocalIso } from "@/lib/dates";
import { SaveForm } from "@/components/save-form";
import { CollapsibleSection } from "@/components/collapsible-section";

export const dynamic = "force-dynamic";

export default async function EquipmentPage({ searchParams }: { searchParams: { p?: string; c?: string; cat?: string; tab?: string } }) {
  // 详情页路由
  if (searchParams.p && searchParams.c) {
    return <Detail productName={searchParams.p} category={searchParams.c} fromTab={searchParams.tab} fromCat={searchParams.cat} />;
  }

  const profile = await loadProfile();
  const sessions = await listSessions(10);
  const allNotes = sessions.map((s) => s.notes ?? "").join("\n");
  const recommendations = allNotes.trim() ? recommendEquipmentFromNotes(allNotes) : [];

  const allRatings = await getAllEquipmentRatings();
  const ownedItems = allRatings.filter((r) => r.isOwned === 1);

  const chatHistory = await loadChat("equipment", 100);

  // 训练水平推荐
  let levelRecs: { cat: string; reason: string }[] = [];
  const level = profile?.fitnessLevel ?? "";
  if (level.includes("新手")) {
    levelRecs = [
      { cat: "护腕", reason: "卧推、肩推时稳定手腕;新手必备" },
      { cat: "助力带", reason: "硬拉、划船时辅助抓握,让目标肌肉充分发力" },
      { cat: "镁粉/握力", reason: "改善握把打滑,提升训练专注度" },
    ];
  } else if (level.includes("初级") || level.includes("中级")) {
    levelRecs = [
      { cat: "腰部支持", reason: "大重量硬拉/深蹲时保护腰椎" },
      { cat: "护膝", reason: "膝盖支持,提供反弹助力" },
      { cat: "举重鞋", reason: "改善深蹲质量" },
      { cat: "恢复工具", reason: "训练量增大,需要主动恢复" },
    ];
  } else if (level.includes("高级")) {
    levelRecs = [
      { cat: "腰部支持", reason: "极限重量必备" },
      { cat: "护膝", reason: "深蹲反弹助力" },
      { cat: "举重鞋", reason: "传力效率" },
      { cat: "恢复工具", reason: "专业恢复必备" },
    ];
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-amber-400 to-rose-brand bg-clip-text text-transparent">
          🛡️ 辅助工具
        </h1>
        <p className="text-slate-400 text-sm mt-2">力量训练护具 · 抓握辅助 · 恢复工具 · 全方位提升训练质量</p>
      </header>

      <Tabs
        defaultValue="rec"
        items={[
          { value: "rec", label: "💡 智能推荐" },
          { value: "cat", label: "📚 工具品类" },
          { value: "brand", label: "🏷️ 品牌产品库" },
          { value: "mine", label: "⭐ 我的评测" },
          { value: "ai", label: "🤖 AI 顾问" },
        ]}
      >
        {{
          rec: (
            <div className="space-y-4">
              <p className="text-slate-300 font-bold">💡 基于你的训练情况推荐</p>
              <p className="text-xs text-slate-500">分析你最近的训练备注,推荐合适的辅助工具。</p>

              {!allNotes.trim() ? (
                <div className="card text-slate-400 text-sm">
                  📝 还没有训练备注。完成几次训练并在备注里描述身体感受,AI 就能根据情况推荐工具。
                </div>
              ) : recommendations.length === 0 ? (
                <div className="card text-mint-brand text-sm">✅ 根据你最近的训练备注,暂时不需要额外的辅助工具。继续保持训练!</div>
              ) : (
                <>
                  <div className="text-mint-brand text-sm">📊 根据你最近的训练情况,建议关注以下 {recommendations.length} 类工具</div>
                  {recommendations.map((r) => {
                    const info = EQUIPMENT_CATEGORIES[r.category];
                    const isHigh = r.priority === "high";
                    return (
                      <div
                        key={r.category}
                        className="rounded-lg p-4 border-l-4"
                        style={{
                          borderLeftColor: isHigh ? "#ff5757" : "#ffaa3c",
                          background: `linear-gradient(135deg, ${isHigh ? "rgba(255,87,87,.08)" : "rgba(255,170,60,.08)"}, transparent)`,
                        }}
                      >
                        <div className="font-bold" style={{ color: isHigh ? "#ff5757" : "#ffaa3c" }}>
                          {info?.icon} {r.category}
                          <span className="text-xs ml-2">· {isHigh ? "强烈推荐" : "建议关注"}</span>
                        </div>
                        <div className="text-slate-300 text-sm mt-2">{r.reason}</div>
                      </div>
                    );
                  })}
                </>
              )}

              {levelRecs.length > 0 && (
                <>
                  <hr className="border-ink-600" />
                  <p className="text-slate-300 font-bold">📌 根据你的训练水平推荐</p>
                  {levelRecs.map((r) => (
                    <div key={r.cat} className="rounded-lg p-3 bg-ink-700/60 border-l-2 border-cyan-brand/60">
                      <span className="text-cyan-brand font-semibold">{EQUIPMENT_CATEGORIES[r.cat]?.icon} {r.cat}</span>
                      <span className="text-slate-300 text-sm ml-2">— {r.reason}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          ),

          cat: searchParams.cat ? (
            <CategoryDetail cat={searchParams.cat} />
          ) : (
            <div className="space-y-3">
              <p className="text-slate-300 font-bold">📚 8 大工具分类</p>
              <p className="text-xs text-slate-500">点击任意品类查看该品类下收录的所有产品</p>
              <div className="grid md:grid-cols-2 gap-3">
                {Object.entries(EQUIPMENT_CATEGORIES).map(([catName, info]) => {
                  const count = getBrandsByCategory(catName).length;
                  return (
                    <Link
                      key={catName}
                      href={`/equipment?tab=cat&cat=${encodeURIComponent(catName)}`}
                      className="card hover:border-amber-400/60 transition block active:scale-[0.98]"
                    >
                      <div className="text-3xl">{info.icon}</div>
                      <div className="text-amber-400 font-bold mt-2">{catName} ({count} 个产品)</div>
                      <div className="text-slate-300 text-sm mt-1">{info.description}</div>
                      <div className="text-slate-500 text-xs mt-2 italic">💡 {info.whenToUse}</div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ),

          brand: <BrandsList />,

          mine: (
            <div className="space-y-3">
              <p className="text-slate-300 font-bold">⭐ 我的工具评测</p>
              <div className="grid grid-cols-3 gap-3">
                <Stat label="已拥有" value={`${ownedItems.length} 件`} />
                <Stat label="已评分" value={`${allRatings.length} 个`} />
                <Stat label="收藏分类" value={`${new Set(ownedItems.map((r) => r.category)).size} 类`} />
              </div>
              {allRatings.length === 0 ? (
                <div className="card text-slate-400 text-sm text-center">
                  还没有评分。前往「品牌产品库」对你用过或想买的工具评分。
                </div>
              ) : (
                <div className="space-y-2">
                  {allRatings.map((r) => {
                    const scores = RATING_DIMENSIONS.map((d) => (r as any)[d.key]).filter((s: number) => s > 0);
                    const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
                    const prod = EQUIPMENT_BRANDS.find((b) => b.productName === r.productName);
                    return (
                      <Link
                        key={r.id}
                        href={`/equipment?tab=mine&p=${encodeURIComponent(r.productName)}&c=${encodeURIComponent(r.category)}`}
                        className="card flex items-center justify-between gap-3 hover:border-amber-400/40 transition active:scale-[0.98]"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-100">{r.brand}</span>
                            <span className="text-slate-300 text-sm">{r.productName}</span>
                            {r.isOwned === 1 && <span className="pill border border-mint-brand/60 text-mint-brand text-xs">已拥有</span>}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            {r.category} {prod ? `· ${prod.tier} · ${prod.priceRange}` : ""}
                          </div>
                        </div>
                        {avg > 0 && (
                          <div className="text-right">
                            <div className="font-display text-2xl text-amber-400">{avg.toFixed(1)}</div>
                            <div className="text-xs text-slate-500">{"★".repeat(Math.round(avg))}</div>
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          ),

          ai: (
            <ChatBox
              module="equipment"
              initial={chatHistory as any}
              starters={[
                "我是新手刚开始力量训练,需要哪些必备的辅助装备?预算 500-1000 元。",
                "SBD 和海德的举重腰带有什么差别?我应该买哪个?",
                "我卧推已经稳定在 80kg,需要开始用护腕吗?推荐哪款?",
                "我膝盖以前打篮球受过伤,做深蹲要怎么选护膝?",
              ]}
              placeholder="向 AI 装备顾问提问..."
            />
          ),
        }}
      </Tabs>
    </div>
  );
}

function CategoryDetail({ cat }: { cat: string }) {
  const info = EQUIPMENT_CATEGORIES[cat];
  const list = getBrandsByCategory(cat);
  return (
    <div className="space-y-3">
      <Link href="/equipment?tab=cat" className="inline-flex items-center text-cyan-brand text-sm">← 返回品类列表</Link>
      <div className="card">
        <div className="text-4xl">{info?.icon ?? "🔧"}</div>
        <h2 className="font-display text-2xl text-amber-400 mt-2">{cat}</h2>
        <p className="text-slate-300 text-sm mt-2 leading-relaxed">{info?.description}</p>
        {info?.whenToUse && <p className="text-slate-500 text-xs mt-2 italic">💡 {info.whenToUse}</p>}
      </div>
      <p className="text-slate-300 font-bold mt-3">📦 收录的产品 ({list.length} 个)</p>
      {list.length === 0 ? (
        <div className="card text-slate-400 text-sm">该品类暂无收录产品</div>
      ) : (
        <div className="space-y-2">
          {list.map((p) => <ProductRow key={p.productName} p={p} fromTab="cat" fromCat={cat} />)}
        </div>
      )}
    </div>
  );
}

function BrandsList() {
  return (
    <div className="space-y-3">
      <p className="text-slate-300 font-bold">🏷️ 品牌产品库 ({EQUIPMENT_BRANDS.length} 个产品)</p>
      <p className="text-xs text-slate-500">点击任意产品卡片进入详情页评分和写评测</p>
      <div className="space-y-2">
        {EQUIPMENT_BRANDS.map((p) => <ProductRow key={`${p.brand}-${p.productName}`} p={p} fromTab="brand" />)}
      </div>
    </div>
  );
}

function ProductRow({ p, fromTab, fromCat }: { p: typeof EQUIPMENT_BRANDS[number]; fromTab?: string; fromCat?: string }) {
  const info = EQUIPMENT_CATEGORIES[p.category];
  const params = new URLSearchParams();
  params.set("p", p.productName);
  params.set("c", p.category);
  if (fromTab) params.set("tab", fromTab);
  if (fromCat) params.set("cat", fromCat);
  return (
    <Link
      href={`/equipment?${params.toString()}`}
      className="card flex items-start gap-3 hover:border-amber-400/40 transition active:scale-[0.98]"
    >
      <div className="text-3xl">{info?.icon ?? "🔧"}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-amber-400">{p.brand}</span>
          <span className="text-xs text-slate-500">{p.country}</span>
          <span className="pill border border-amber-400/40 text-amber-300 text-xs">{p.tier}</span>
        </div>
        <div className="text-slate-200 text-sm mt-1">{p.productName}</div>
        <div className="text-xs text-slate-500 mt-1">💰 {p.priceRange} · {p.category}</div>
      </div>
      <div className="text-cyan-brand text-sm">→</div>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card text-center">
      <div className="text-[10px] tracking-widest text-slate-500">{label}</div>
      <div className="font-display text-2xl text-amber-400 mt-1">{value}</div>
    </div>
  );
}

// ============ 详情页 ============
async function Detail({ productName, category, fromTab, fromCat }: { productName: string; category: string; fromTab?: string; fromCat?: string }) {
  const product = EQUIPMENT_BRANDS.find((b) => b.productName === productName && b.category === category);
  // 构建返回链接 — 优先返回来源 tab + 来源 cat,无来源则回品牌库
  const backParams = new URLSearchParams();
  backParams.set("tab", fromTab ?? "brand");
  if (fromCat) backParams.set("cat", fromCat);
  const backHref = `/equipment?${backParams.toString()}`;
  if (!product) {
    return (
      <div className="card">
        产品不存在。<Link className="text-cyan-brand" href={backHref}>← 返回列表</Link>
      </div>
    );
  }
  const rating = await getEquipmentRating(productName, category);
  const journals = await getEquipmentJournals(productName, category);
  const info = EQUIPMENT_CATEGORIES[category];
  const ratingsDict = Object.fromEntries(RATING_DIMENSIONS.map((d) => [d.key, (rating as any)?.[d.key] ?? 0]));

  return (
    <div className="space-y-6">
      <Link href={backHref} className="inline-flex items-center text-cyan-brand text-sm active:opacity-70">← 返回列表</Link>

      <header className="card">
        <div className="flex items-start gap-4">
          <div className="text-6xl">{info?.icon ?? "🔧"}</div>
          <div className="flex-1">
            <div className="text-amber-400 font-bold text-xl">{product.brand}</div>
            <div className="text-slate-300 text-xs">{product.country} · <span className="pill border border-amber-400/40 text-amber-300 text-xs">{product.tier}</span></div>
            <h2 className="font-display text-2xl text-slate-100 mt-2">{product.productName}</h2>
            <div className="text-amber-400 text-sm mt-1">💰 {product.priceRange}</div>
          </div>
        </div>
        <div className="text-slate-200 text-sm mt-4 leading-relaxed">{product.description}</div>
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <div>
            <div className="text-mint-brand text-sm font-bold mb-1">✓ 优点</div>
            <ul className="text-slate-300 text-sm space-y-1 list-disc list-inside">
              {product.pros.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
          <div>
            <div className="text-amber-300 text-sm font-bold mb-1">⚠ 缺点</div>
            <ul className="text-slate-300 text-sm space-y-1 list-disc list-inside">
              {product.cons.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
        </div>
      </header>

      {/* 评分 */}
      <CollapsibleSection title="评分" hasData={!!rating} savedPrefix={rating ? "已评分 · " : "已提交"} summary={rating ? "点重新填写可改分" : ""} reopenLabel="修改评分">
      <SaveForm action={rateEquipmentAction} successMsg="✅ 评分已保存" className="card space-y-3">
        <input type="hidden" name="productName" value={productName} />
        <input type="hidden" name="category" value={category} />
        <input type="hidden" name="brand" value={product.brand} />
        <div className="card-title">⭐ 立即评分</div>
        <div className="text-xs text-slate-500">五维评分会汇总成综合评分;评分后产品也会出现在「我的评测」</div>
        <div className="grid md:grid-cols-5 gap-3">
          {RATING_DIMENSIONS.map((d) => (
            <label key={d.key} className="block">
              <span className="label">{d.icon} {d.label}</span>
              <select className="input" name={d.key} defaultValue={ratingsDict[d.key]}>
                {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" name="isOwned" defaultChecked={rating?.isOwned === 1} />
          我拥有这个工具
        </label>
        <button className="btn-primary w-full md:w-auto">💾 保存评分</button>
      </SaveForm>
      </CollapsibleSection>

      {/* 写日记 */}
      <CollapsibleSection title="评测日记" hasData={false} savedPrefix="已添加" reopenLabel="再写一条">
      <SaveForm action={addJournalAction} successMsg="✅ 评测已添加" resetOnSuccess className="card space-y-3">
        <input type="hidden" name="productName" value={productName} />
        <input type="hidden" name="category" value={category} />
        <div className="card-title">📝 写一条评测日记</div>
        <div className="text-xs text-slate-500">可以多次添加,记录不同时期的使用感受</div>
        <textarea name="content" className="input" rows={3} placeholder="比如:用了 30 天后,硬拉时支撑感很好..." required />
        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <span className="label">评分</span>
            <select className="input" name="stars" defaultValue="5">
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">使用天数(可选)</span>
            <input type="number" className="input" name="usageDays" defaultValue="0" min="0" />
          </label>
          <button className="btn-primary self-end">➕ 添加评测</button>
        </div>
      </SaveForm>
      </CollapsibleSection>

      {/* 日记列表 */}
      {journals.length > 0 ? (
        <div className="card">
          <div className="card-title mb-3">📋 我的评测日记 · {journals.length} 条</div>
          <ul className="space-y-2">
            {journals.map((j) => (
              <li key={j.id} className="rounded-lg p-3 bg-ink-900/50 border border-ink-600">
                <div className="flex items-center justify-between">
                  <span className="text-amber-400 text-sm">{"★".repeat(j.stars)}</span>
                  <span className="text-xs text-slate-500">
                    {j.usageDays ? `使用 ${j.usageDays} 天 · ` : ""}{toLocalIso(j.createdAt)}
                  </span>
                </div>
                <div className="text-slate-200 text-sm mt-2 whitespace-pre-wrap">{j.content}</div>
                <form action={deleteJournalAction} className="text-right">
                  <input type="hidden" name="id" value={j.id} />
                  <button className="text-rose-brand/80 text-xs">删除</button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="card text-slate-400 text-sm text-center">还没有评测日记,写下你的第一条使用感受吧 ✍️</div>
      )}
    </div>
  );
}
