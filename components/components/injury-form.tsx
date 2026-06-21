"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { assessInjuryAction } from "@/app/injury/actions";

const AREAS = ["膝关节", "肩关节", "腰部/脊柱", "肘关节", "踝关节", "髋关节", "颈部", "其他部位"];
const PAIN_TYPES = ["刺痛(急性、尖锐)", "酸痛(肌肉疲劳感)", "胀痛(持续性肿胀感)", "灼烧感(神经相关)", "钝痛(慢性不适)", "运动时痛、休息不痛", "休息时也痛"];
const DURATIONS = ["刚刚发生(<24小时)", "几天(1-7天)", "几周(1-4周)", "超过1个月", "超过3个月(慢性)"];
const TRIGGERS = ["训练中突然受伤", "训练后逐渐出现", "长期积累,无明显诱因", "日常生活动作引起", "旧伤复发"];

/**
 * 症状表单 — 提交后直接在下方一次性显示 AI 评估结果。
 * 结果存在组件 state,刷新/重开页面自动清空(一次性);
 * 但对话已存进 injury 历史,「深度筛查」tab 可继承上下文继续追问。
 */
export function InjuryForm() {
  const router = useRouter();
  // 显式 busy 状态 — 见 SaveForm 注释:useTransition 跟不住长耗时 AI 请求,转圈会闪掉。
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [painLevel, setPainLevel] = useState(4);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    setResult(null);
    setPending(true);
    assessInjuryAction(fd)
      .then(setResult)
      .catch((err) => setResult(`[评估失败] ${err?.message ?? err}`))
      .finally(() => setPending(false));
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="card space-y-4">
        <div className="grid md:grid-cols-2 gap-3">
          <SelectField label="受伤/疼痛部位" name="area" options={AREAS} />
          <SelectField label="持续时间" name="duration" options={DURATIONS} />
          <SelectField label="疼痛性质" name="painType" options={PAIN_TYPES} />
          <SelectField label="触发原因" name="trigger" options={TRIGGERS} />
        </div>
        <label className="block">
          <span className="label">疼痛程度（{painLevel}/10）</span>
          <input
            type="range" name="painLevel" min={1} max={10} value={painLevel}
            onChange={(e) => setPainLevel(Number(e.target.value))}
            className="w-full accent-rose-brand"
          />
        </label>
        <label className="block">
          <span className="label">补充说明（可选）</span>
          <textarea className="input" name="extra" rows={3} placeholder="有无肿胀？有无弹响？之前是否有过类似情况？" />
        </label>

        <button className="btn-primary w-full flex items-center justify-center gap-2" disabled={pending}>
          {pending ? (
            <>
              <span className="inline-block w-4 h-4 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
              AI 康复师评估中…（约 10-30 秒）
            </>
          ) : "🔍 开始 AI 评估"}
        </button>

        <div className="text-xs text-slate-500 leading-relaxed bg-rose-brand/5 border-l-2 border-rose-brand/40 p-3 rounded">
          ⚠️ 以下情况请立即就医：剧烈疼痛无法活动 · 明显肿胀变形 · 关节不稳定 · 麻木失去知觉 · 持续疼痛超过 2 周
        </div>
      </form>

      {/* 评估中 — 结果区醒目转圈 */}
      {pending && (
        <section className="card border-rose-brand/40 flex items-center gap-3">
          <span className="inline-block w-5 h-5 border-2 border-rose-brand border-t-transparent rounded-full animate-spin shrink-0" />
          <span className="text-slate-300 text-sm">🩺 AI 康复师正在评估中…（约 10-30 秒），请稍候</span>
        </section>
      )}

      {/* AI 评估结果 — 一次性显示在下方 */}
      {!pending && result && (
        <section className="card border-rose-brand/40">
          <div className="card-title text-rose-brand">🩺 AI 康复师评估结果</div>
          <pre className="whitespace-pre-wrap text-slate-200 text-sm leading-relaxed mt-2">{result}</pre>
          <div className="mt-4 rounded-lg bg-cyan-brand/5 border border-cyan-brand/30 p-3">
            <p className="text-cyan-brand text-sm">
              💬 你可以点击「<button type="button" onClick={() => router.push("/injury?tab=deep")} className="underline font-bold">深度筛查</button>」继续追问你的伤病
            </p>
            <p className="text-slate-400 text-xs mt-1">深度筛查会基于本次评估继续对话，不会从头开始。</p>
          </div>
        </section>
      )}
    </div>
  );
}

function SelectField({ label, name, options }: { label: string; name: string; options: string[] }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input" name={name} defaultValue={options[0]}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}
