"use client";
// 体态评估模块 - PRD 6.5
// 4 张照片 + 通义千问 VL 视觉 AI → 体态问题识别 + 改善动作推荐
// 数据层改手机本地 IndexedDB，页面改客户端组件；照片客户端转 base64 直发视觉 API
import { findMany } from "@/lib/local-db";
import { DEFAULT_USER_ID } from "@/lib/profile";
import { isVisionConfigured } from "@/lib/deepseek";
import { SaveForm } from "@/components/save-form";
import { runPostureAssessment, deleteAssessment } from "./actions";
import { toLocalIso } from "@/lib/dates";
import { useLocalData, LoadingShell } from "@/lib/use-local-data";

export default function PosturePage() {
  const { data, loading, reload } = useLocalData(async () => {
    const history = await findMany("postureAssessment", {
      where: { userId: DEFAULT_USER_ID },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    return { history, visionOk: isVisionConfigured() };
  });

  if (loading || !data) return <LoadingShell />;

  const { history, visionOk } = data;
  const latest = history[0];
  let findings: any[] = [];
  if (latest?.findings) {
    try { findings = JSON.parse(latest.findings); } catch {}
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-mint-brand via-cyan-brand to-violet-brand bg-clip-text text-transparent">
          🧍 体态评估
        </h1>
        <p className="text-slate-400 text-sm mt-2">
          4 张照片 → AI 识别 5-10 种常见体态问题 → 改善动作推荐
        </p>
      </header>

      {!visionOk && (
        <section className="card border-amber-300/40 bg-amber-300/5">
          <p className="text-amber-300 text-sm">
            ⚠️ 尚未配置视觉服务，当前点「开始评估」会返回<strong>示例结果</strong>演示功能。
          </p>
          <p className="text-slate-400 text-xs mt-1 leading-relaxed">
            要真实 AI 体态分析：去阿里云百炼申请 API Key（通义千问 VL 支持图片识别），
            填入 <code>NEXT_PUBLIC_VISION_API_KEY</code> 后重新打包即可。
          </p>
        </section>
      )}

      {/* 隐私 + 着装提示 */}
      <section className="card border-amber-300/30 bg-amber-300/5">
        <p className="text-amber-300 font-bold text-sm">📋 拍摄前请阅读</p>
        <ul className="text-slate-300 text-xs mt-2 space-y-1 leading-relaxed">
          <li>• 女性：运动内衣 + 紧身瑜伽裤；男性：紧身训练短裤(可无上衣自选)</li>
          <li>• 避免宽松衣物遮挡轮廓 · 头发尽量扎起 · 光线明亮背景干净</li>
          <li>• 站姿自然，不刻意挺直或缩肩；正/侧/背各一张，可选细节图</li>
          <li>• 🔒 照片只发送给视觉 AI 做识别，不存任何服务器；评估结果存在你手机本地</li>
        </ul>
      </section>

      <SaveForm
        action={runPostureAssessment}
        successMsg="✅ 评估完成,查看下方报告"
        pendingMsg="🤖 AI 体态评估中…（约 10-30 秒）"
        onSuccess={reload}
        className="card space-y-4"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <UploadField name="front" label="🚶 正面" />
          <UploadField name="side" label="↗️ 侧面" />
          <UploadField name="back" label="🔄 背面" />
          <UploadField name="detail" label="🔍 细节(可选)" />
        </div>
        <button className="btn-primary w-full">🤖 开始 AI 评估</button>
      </SaveForm>

      {/* 最新评估报告 */}
      {latest && (
        <section className="card border-cyan-brand/30">
          <div className="card-title mb-2">📊 最新评估 · {toLocalIso(new Date(latest.createdAt))}</div>
          {latest.summary && (
            <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{latest.summary}</p>
          )}
          {findings.length > 0 && (
            <div className="mt-4 space-y-3">
              {findings.map((f: any, i: number) => (
                <FindingCard key={i} f={f} />
              ))}
            </div>
          )}
          <SaveForm action={deleteAssessment} successMsg="已删除" onSuccess={reload} className="text-right mt-4">
            <input type="hidden" name="id" value={latest.id} />
            <button className="text-rose-brand/80 text-xs">删除这次评估</button>
          </SaveForm>
        </section>
      )}

      {/* 历史 */}
      {history.length > 1 && (
        <section className="card">
          <div className="card-title mb-3">📜 历史评估</div>
          <ul className="space-y-2">
            {history.slice(1).map((h) => (
              <li key={h.id} className="text-sm rounded p-3 bg-ink-900/40 border border-ink-600">
                <div className="text-cyan-brand">{toLocalIso(new Date(h.createdAt))}</div>
                <div className="text-slate-300 text-xs mt-1 line-clamp-2">{h.summary?.slice(0, 120)}</div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function UploadField({ name, label }: { name: string; label: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input type="file" accept="image/*" name={name} className="text-xs text-slate-300 w-full file:mr-2 file:px-2 file:py-1.5 file:rounded file:border-0 file:bg-cyan-brand/20 file:text-cyan-brand" />
    </label>
  );
}

function FindingCard({ f }: { f: any }) {
  const colors: Record<number, string> = {
    1: "border-amber-400/40 bg-amber-400/5 text-amber-300",
    2: "border-orange-400/40 bg-orange-400/5 text-orange-300",
    3: "border-rose-brand/60 bg-rose-brand/5 text-rose-brand",
  };
  const sev = f.severity ?? 1;
  return (
    <div className={`rounded-lg p-4 border ${colors[sev] ?? colors[1]}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="font-bold text-base">{f.issue}</span>
        <span className="pill border text-xs">{["", "轻微", "明显", "严重"][sev]}</span>
      </div>
      {f.evidence && <p className="text-slate-300 text-xs mt-1">📍 {f.evidence}</p>}
      <p className="text-slate-200 text-sm mt-2">{f.advice}</p>
      {f.exercises?.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-slate-400 mb-1">💪 推荐改善动作</p>
          <ul className="space-y-1">
            {f.exercises.map((ex: any, i: number) => (
              <li key={i} className="text-xs text-slate-300 px-2 py-1 rounded bg-ink-900/50">
                <b className="text-cyan-brand">{ex.name}</b> · {ex.sets} × {ex.reps}
                {ex.tip && <span className="text-slate-500 block">└ {ex.tip}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
