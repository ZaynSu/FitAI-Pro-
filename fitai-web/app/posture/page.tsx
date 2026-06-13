import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { runPostureAssessment, deleteAssessment } from "./actions";
import type { PostureFinding } from "@/lib/posture";

export const dynamic = "force-dynamic";

export default async function PosturePage() {
  const user = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } });
  const list = await prisma.postureAssessment.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <div className="space-y-6">
      <header>
        <div className="card-title">POSTURE</div>
        <h1 className="display text-3xl text-cyan-brand mt-1">体态评估 v1</h1>
        <p className="text-slate-400 text-sm mt-1">
          4 张照片 · DeepSeek 视觉 AI 识别 5-10 种常见体态问题 + 个性化改善动作
        </p>
      </header>

      {/* 隐私 + 着装提示 */}
      <section className="card border-violet-brand/40">
        <div className="card-title text-violet-brand">⚠️ 拍摄前必读</div>
        <div className="grid md:grid-cols-3 gap-4 mt-3 text-sm">
          <div>
            <div className="text-mint-brand mb-1">着装({user?.gender === "female" ? "女" : "男"})</div>
            {user?.gender === "female" ? (
              <ul className="text-slate-300 list-disc list-inside space-y-1">
                <li>✅ 运动内衣 + 紧身瑜伽裤/短裤(4 分以上)</li>
                <li>❌ 宽松上衣 / 长裤 / 连衣裙</li>
              </ul>
            ) : (
              <ul className="text-slate-300 list-disc list-inside space-y-1">
                <li>✅ 紧身训练短裤</li>
                <li>✅ 紧身背心 / 无上衣(可选)</li>
                <li>❌ 宽松运动服 / 外套</li>
              </ul>
            )}
          </div>
          <div>
            <div className="text-mint-brand mb-1">拍摄要点</div>
            <ul className="text-slate-300 list-disc list-inside space-y-1">
              <li>头发尽量扎起(露出颈部线条)</li>
              <li>光线明亮 / 背景干净</li>
              <li>站姿自然 — 不要刻意挺直 / 缩肩</li>
            </ul>
          </div>
          <div>
            <div className="text-mint-brand mb-1">隐私保证</div>
            <ul className="text-slate-300 list-disc list-inside space-y-1">
              <li>照片仅存在本机 public/uploads/posture/</li>
              <li>不上传第三方服务器(除你的 DeepSeek 调用)</li>
              <li>不用于模型训练</li>
            </ul>
          </div>
        </div>
      </section>

      <form action={runPostureAssessment} className="card">
        <div className="card-title mb-3">上传照片(至少 1 张,4 张更准)</div>
        <div className="grid md:grid-cols-4 gap-4">
          <UploadField label="正面" name="front" />
          <UploadField label="侧面" name="side" />
          <UploadField label="背面" name="back" />
          <UploadField label="细节(可选)" name="detail" />
        </div>
        <div className="flex justify-end mt-4">
          <button className="btn-primary">开始 AI 评估</button>
        </div>
      </form>

      {list.length === 0 ? (
        <section className="card text-slate-400 text-sm">
          还没有评估记录。上传照片开始。
        </section>
      ) : (
        list.map((a) => {
          const findings: PostureFinding[] = a.findings ? JSON.parse(a.findings) : [];
          return (
            <section key={a.id} className="card">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="card-title">评估 #{a.id}</div>
                  <div className="display text-xl text-cyan-brand mt-1">
                    {a.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                  </div>
                </div>
                <form action={deleteAssessment}>
                  <input type="hidden" name="id" value={a.id} />
                  <button className="text-rose-brand/80 text-xs">删除</button>
                </form>
              </div>

              {a.summary && (
                <div className="text-slate-200 leading-relaxed bg-ink-900/50 rounded-lg p-3 border border-ink-600 whitespace-pre-wrap">
                  {a.summary}
                </div>
              )}

              <div className="grid md:grid-cols-4 gap-3 mt-4">
                {([
                  ["正面", a.frontUrl],
                  ["侧面", a.sideUrl],
                  ["背面", a.backUrl],
                  ["细节", a.detailUrl],
                ] as const).map(([lab, url]) =>
                  url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <figure key={lab} className="text-center">
                      <img src={url} alt={lab} className="rounded-lg border border-ink-600 w-full h-48 object-cover" />
                      <figcaption className="text-xs text-slate-500 mt-1">{lab}</figcaption>
                    </figure>
                  ) : null
                )}
              </div>

              {findings.length > 0 && (
                <div className="mt-4 space-y-3">
                  <div className="card-title">AI 识别</div>
                  {findings.map((f, i) => (
                    <FindingCard key={i} f={f} />
                  ))}
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}

function UploadField({ label, name }: { label: string; name: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        type="file"
        name={name}
        accept="image/*"
        className="block w-full text-sm text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-cyan-brand/20 file:text-cyan-brand hover:file:bg-cyan-brand/30"
      />
    </label>
  );
}

function FindingCard({ f }: { f: PostureFinding }) {
  const sevColor = f.severity === 3 ? "border-rose-brand/60 text-rose-brand" : f.severity === 2 ? "border-amber-400/60 text-amber-300" : "border-mint-brand/60 text-mint-brand";
  const sevLabel = f.severity === 3 ? "严重" : f.severity === 2 ? "明显" : "轻微";
  return (
    <div className="rounded-lg border border-ink-600 bg-ink-900/40 p-3">
      <div className="flex items-center justify-between">
        <div className="display text-lg text-slate-100">{f.issue}</div>
        <span className={`pill border ${sevColor}`}>{sevLabel}</span>
      </div>
      <div className="text-xs text-slate-500 mt-1">证据: {f.evidence}</div>
      <div className="text-sm text-slate-300 mt-2 leading-relaxed">{f.advice}</div>
      {f.exercises?.length > 0 && (
        <div className="mt-3">
          <div className="text-xs text-slate-500 mb-1">推荐改善动作</div>
          <ul className="space-y-1">
            {f.exercises.map((e, i) => (
              <li key={i} className="text-sm text-slate-200">
                <span className="text-mint-brand">▸ {e.name}</span>
                <span className="text-slate-500 ml-2">{e.sets} × {e.reps}</span>
                {e.tip && <span className="block text-xs text-slate-500 ml-4">— {e.tip}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
