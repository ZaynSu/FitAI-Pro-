"use client";
// 用户档案 — 完整复刻 pages/1_用户档案.py
// 基础档案 + 进阶档案 (体测/围度) + 经期管理 (女性,3 tab)
// 数据层已改手机本地 IndexedDB，页面改客户端组件 (useLocalData)
import { loadProfile, loadAdvancedProfile } from "@/lib/profile";
import { getMenstrualCycle, getRecentMenstrualLogs, predictPeriodDates } from "@/lib/period";
import {
  saveProfileAction, saveAdvancedAction, clearAdvancedAction,
  saveCycleAction, deleteCycleAction, addCycleLogAction,
} from "./actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Tabs } from "@/components/tabs";
import { SaveForm } from "@/components/save-form";
import { CollapsibleSection } from "@/components/collapsible-section";
import { useLocalData, LoadingShell } from "@/lib/use-local-data";
import { localTodayIso, toLocalIso, localDateBefore } from "@/lib/dates";

const GOAL_OPTS = ["增肌", "减脂", "运动表现提升", "健康维持", "康复恢复"];
const LEVEL_OPTS = ["新手（运动不足1年）", "初级（1-2年）", "中级（3-5年）", "高级（5年以上）"];
const ADV_FIELDS = [
  "bodyFatPct", "muscleMass", "fatFreeMass", "visceralFat", "boneMass", "bmr",
  "chestCm", "waistCm", "hipCm",
  "leftThighCm", "rightThighCm", "leftArmCm", "rightArmCm", "leftCalfCm", "rightCalfCm",
] as const;


export default function ProfilePage() {
  const { data, loading, reload } = useLocalData(async () => {
    const existing = await loadProfile();
    const adv = existing ? await loadAdvancedProfile() : null;
    const isF = existing?.gender === "女";
    const cycle = isF ? await getMenstrualCycle() : null;
    const cycleLogs = isF ? await getRecentMenstrualLogs(12) : [];
    const periodRanges = isF ? await predictPeriodDates(8) : [];
    return { existing, adv, cycle, cycleLogs, periodRanges };
  });

  if (loading || !data) return <LoadingShell />;

  const { existing, adv, cycle, cycleLogs, periodRanges } = data;
  const hasAdv = !!(adv && ADV_FIELDS.some((k) => (adv as any)[k]));

  const bmi = existing && existing.height && existing.weight
    ? existing.weight / ((existing.height / 100) ** 2)
    : null;
  const bmiLabel = (b: number) => b < 18.5 ? "偏瘦" : b < 24 ? "正常" : b < 28 ? "超重" : "肥胖";
  const bmiColor = (b: number) => b < 18.5 ? "#00d9f5" : b < 24 ? "#00f5a0" : b < 28 ? "#ffa500" : "#ff5757";

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-mint-brand to-cyan-brand bg-clip-text text-transparent">
          👤 用户档案
        </h1>
        <p className="text-slate-400 text-sm mt-2">完善档案后，AI 将根据你的情况提供个性化建议</p>
      </header>

      {/* ===== 基础档案 ===== */}
      <CollapsibleSection
        title="用户档案"
        hasData={!!existing}
        summary={existing ? `${existing.name} · ${existing.age ?? "—"}岁/${existing.gender ?? "—"} · ${existing.height ?? "—"}cm/${existing.weight ?? "—"}kg · ${existing.goal ?? "—"} · ${existing.fitnessLevel ?? "—"}` : ""}
      >
        <SaveForm action={saveProfileAction} onSuccess={reload} successMsg="✅ 基础档案已保存" className="card space-y-4">
          <SectionLabel>基本信息</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            <Field label="姓名" name="name" defaultValue={existing?.name ?? ""} required />
            <SelectField label="性别" name="gender" defaultValue={existing?.gender ?? "男"} options={["男", "女", "其他"]} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="年龄" name="age" type="number" min={10} max={100} defaultValue={existing?.age ?? 25} />
            <Field label="身高(cm)" name="height" type="number" step="0.5" min={100} defaultValue={existing?.height ?? 170} />
            <Field label="体重(kg)" name="weight" type="number" step="0.5" min={30} defaultValue={existing?.weight ?? 65} />
          </div>
          {bmi !== null && (
            <div className="text-sm text-slate-300">
              BMI：<span style={{ color: bmiColor(bmi), fontWeight: 700 }}>
                {bmi.toFixed(1)}（{bmiLabel(bmi)}）
              </span>
            </div>
          )}

          <SectionLabel>训练目标</SectionLabel>
          <SelectField label="主要目标" name="goal" defaultValue={existing?.goal ?? GOAL_OPTS[0]} options={GOAL_OPTS} />
          <SelectField label="训练水平" name="fitnessLevel" defaultValue={existing?.fitnessLevel ?? LEVEL_OPTS[0]} options={LEVEL_OPTS} />

          <SectionLabel>健康信息</SectionLabel>
          <Textarea label="健康状况/疾病史" name="healthConditions" defaultValue={existing?.healthConditions ?? ""} placeholder="例如：高血压、膝关节损伤... 没有则填「无」" rows={3} />
          <Textarea label="饮食限制/过敏" name="dietaryRestrictions" defaultValue={existing?.dietaryRestrictions ?? ""} placeholder="例如：乳糖不耐受、素食... 没有则填「无」" rows={2} />

          <button className="btn-primary w-full" type="submit">💾 保存基本档案</button>
        </SaveForm>
      </CollapsibleSection>

      {/* ===== 进阶档案 ===== */}
      <>
        <hr className="border-ink-600" />
        <section>
          <p className="text-cyan-brand font-bold text-xl">
            📊 进阶档案 <span className="text-slate-400 text-sm font-normal ml-1">{hasAdv ? "✅ 已填写" : "➕ 未填写"}</span>
          </p>
          <p className="text-slate-400 text-xs mt-1">
            填写体测数据后，AI 训练师会更精准地为你设计训练计划。所有数据可选填，建议有体脂秤或体检数据后再填。
          </p>

          <details className="card mt-3" open={!hasAdv}>
            <summary className="cursor-pointer text-cyan-brand font-bold text-sm">📊 展开 / 填写 进阶档案</summary>
            <SaveForm action={saveAdvancedAction} onSuccess={reload} successMsg="✅ 进阶档案已保存" className="mt-4 space-y-4">
              <SectionLabel>体测数据 (来自体脂秤或体检报告)</SectionLabel>
              <div className="grid md:grid-cols-3 gap-3">
                <Field label="体脂率 (%)" name="bodyFatPct" type="number" step="0.1" min={0} max={80} defaultValue={adv?.bodyFatPct ?? ""} hint="女性 21-31% / 男性 10-22%" />
                <Field label="肌肉量 (kg)" name="muscleMass" type="number" step="0.1" min={0} max={200} defaultValue={adv?.muscleMass ?? ""} hint="肌肉重量" />
                <Field label="去脂体重 (kg)" name="fatFreeMass" type="number" step="0.1" min={0} max={200} defaultValue={adv?.fatFreeMass ?? ""} hint="去掉脂肪后的体重" />

                <Field label="内脏脂肪等级" name="visceralFat" type="number" min={0} max={30} defaultValue={adv?.visceralFat ?? ""} hint="正常 1-9，10+ 偏高" />
                <Field label="骨盐量 (kg)" name="boneMass" type="number" step="0.1" min={0} max={10} defaultValue={adv?.boneMass ?? ""} hint="骨骼无机物总量" />
                <Field label="基础代谢 (kcal)" name="bmr" type="number" min={0} max={5000} defaultValue={adv?.bmr ?? ""} hint="静息状态下每日消耗" />

                <Field label="体内水分 (%)" name="bodyWaterPct" type="number" step="0.1" min={0} max={100} defaultValue={adv?.bodyWaterPct ?? ""} hint="女 50-55% / 男 60-65%" />
                <Field label="测量日期" name="measuredAt" type="date" defaultValue={adv?.measuredAt ?? localTodayIso()} />
              </div>

              <SectionLabel>围度数据 (厘米)</SectionLabel>
              <div className="grid md:grid-cols-3 gap-3">
                {/* 第一列 - 左侧 */}
                <div className="space-y-3">
                  <Field label="胸围" name="chestCm" type="number" step="0.5" min={0} max={200} defaultValue={adv?.chestCm ?? ""} />
                  <Field label="左上臂围" name="leftArmCm" type="number" step="0.5" min={0} max={80} defaultValue={adv?.leftArmCm ?? ""} />
                  <Field label="左大腿围" name="leftThighCm" type="number" step="0.5" min={0} max={100} defaultValue={adv?.leftThighCm ?? ""} />
                  <Field label="左小腿围" name="leftCalfCm" type="number" step="0.5" min={0} max={80} defaultValue={adv?.leftCalfCm ?? ""} />
                </div>
                {/* 第二列 - 右侧 */}
                <div className="space-y-3">
                  <Field label="腰围" name="waistCm" type="number" step="0.5" min={0} max={200} defaultValue={adv?.waistCm ?? ""} />
                  <Field label="右上臂围" name="rightArmCm" type="number" step="0.5" min={0} max={80} defaultValue={adv?.rightArmCm ?? ""} />
                  <Field label="右大腿围" name="rightThighCm" type="number" step="0.5" min={0} max={100} defaultValue={adv?.rightThighCm ?? ""} />
                  <Field label="右小腿围" name="rightCalfCm" type="number" step="0.5" min={0} max={80} defaultValue={adv?.rightCalfCm ?? ""} />
                </div>
                {/* 第三列 - 臀围 + 测量提示 */}
                <div className="space-y-3">
                  <Field label="臀围" name="hipCm" type="number" step="0.5" min={0} max={200} defaultValue={adv?.hipCm ?? ""} />
                  <div className="text-xs text-slate-400 leading-relaxed bg-cyan-brand/5 border-l-2 border-cyan-brand/40 p-3 rounded">
                    💡 围度测量建议：<br />
                    • 上臂：自然下垂，最粗处<br />
                    • 大腿：最粗处，通常臀线下方<br />
                    • 小腿：最粗处<br />
                    • 早晨空腹测量更准确
                  </div>
                </div>
              </div>

              <Textarea label="备注 (可选)" name="notes" defaultValue={adv?.notes ?? ""} placeholder="例如：测量条件、数据来源 (体脂秤型号 / 医院体检等)" rows={2} />

              <button type="submit" className="btn-primary w-full">💾 保存进阶档案</button>
            </SaveForm>
            <div className="mt-3">
              <ConfirmButton action={async () => { await clearAdvancedAction(); reload(); }} confirmLabel="再次点击清空进阶档案" successMsg="🗑️ 进阶档案已清空">
                🗑️ 清空进阶档案
              </ConfirmButton>
            </div>
          </details>

          {/* 进阶档案胶囊预览 (始终显示在 expander 下方,有数据时) */}
          {hasAdv && (
            <div className="mt-3 rounded-xl border border-cyan-brand/30 bg-cyan-brand/5 p-3">
              <p className="text-cyan-brand text-sm font-bold mb-2">📊 当前进阶数据</p>
              <div className="flex flex-wrap gap-2">
                {([
                  ["体脂率", adv?.bodyFatPct, "%"],
                  ["肌肉量", adv?.muscleMass, " kg"],
                  ["去脂体重", adv?.fatFreeMass, " kg"],
                  ["内脏脂肪", adv?.visceralFat, " 级"],
                  ["骨盐量", adv?.boneMass, " kg"],
                  ["基础代谢", adv?.bmr, " kcal"],
                  ["胸围", adv?.chestCm, " cm"],
                  ["腰围", adv?.waistCm, " cm"],
                  ["臀围", adv?.hipCm, " cm"],
                ] as const).filter(([, v]) => v != null).map(([k, v, u]) => (
                  <span key={k} className="pill bg-ink-900/50 border border-cyan-brand/30 text-sm px-3 py-1">
                    <span className="text-slate-400">{k}：</span>
                    <span className="text-cyan-brand font-bold ml-1">{v}{u}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </>

      {/* ===== 经期管理 (仅女性) ===== */}
      {existing?.gender === "女" && (
        <>
          <hr className="border-ink-600" />
          <section>
            <p className="text-[#ff79b4] font-bold text-xl">🌸 经期管理</p>
            <p className="text-slate-400 text-xs mt-1">
              经期数据用于：一键安排训练时自动避开经期，经期前后 3 天会询问你身体状态。
            </p>

            <div className="mt-4">
              <Tabs
                defaultValue="set"
                items={[
                  { value: "set", label: "⚙️ 设置" },
                  { value: "log", label: "📅 经期记录" },
                  { value: "pred", label: "🔮 预测日历" },
                ]}
              >
                {{
                  set: <CycleSettings cycle={cycle} reload={reload} />,
                  log: <CycleLogs logs={cycleLogs} reload={reload} />,
                  pred: <CyclePredictions ranges={periodRanges} />,
                }}
              </Tabs>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

// ===== Tab 1: 设置 =====
function CycleSettings({ cycle, reload }: { cycle: any; reload: () => void }) {
  const todayIso = localTodayIso();
  const defaultLast = cycle?.lastStartDate ?? localDateBefore(14);

  const hasCycle = !!cycle?.lastStartDate;
  return (
    <div className="space-y-3">
      <CollapsibleSection
        title="经期设置"
        hasData={hasCycle}
        summary={hasCycle ? `周期 ${cycle.cycleLength ?? 28} 天 · 经期 ${cycle.periodLength ?? 5} 天 · 上次 ${cycle.lastStartDate}${cycle.autoAvoid ? " · 自动避开" : ""}` : ""}
      >
        <SaveForm action={saveCycleAction} onSuccess={reload} successMsg="✅ 经期设置已保存" className="card space-y-3">
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="上次月经开始日期" name="lastStartDate" type="date" defaultValue={defaultLast} max={todayIso} required />
            <Field label="平均周期长度 (天)" name="cycleLength" type="number" min={21} max={45} defaultValue={cycle?.cycleLength ?? 28} hint="正常范围 21-35 天，平均 28 天" />
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="平均月经持续天数" name="periodLength" type="number" min={2} max={10} defaultValue={cycle?.periodLength ?? 5} hint="正常范围 3-7 天" />
            <label className="flex items-center gap-2 text-sm text-slate-300 self-end pb-2">
              <input type="checkbox" name="autoAvoid" defaultChecked={(cycle?.autoAvoid ?? 1) === 1} className="accent-pink-400 w-5 h-5" />
              一键安排训练时自动避开经期
            </label>
          </div>
          <Textarea label="备注" name="cycleNotes" defaultValue={cycle?.notes ?? ""} rows={2} />
          <button className="btn-primary w-full">💾 保存经期设置</button>
        </SaveForm>
      </CollapsibleSection>
      <ConfirmButton action={async () => { await deleteCycleAction(); reload(); }} confirmLabel="再次点击清空全部经期数据" successMsg="🗑️ 经期数据已清空">
        🗑️ 清除所有经期数据
      </ConfirmButton>
    </div>
  );
}

// ===== Tab 2: 经期记录 =====
function CycleLogs({ logs, reload }: { logs: any[]; reload: () => void }) {
  const todayIso = localTodayIso();
  return (
    <div className="space-y-3">
      <p className="text-slate-300 text-sm">📝 实际经期记录会让预测更准确。每次经期开始/结束时记录一下。</p>

      <SaveForm action={addCycleLogAction} onSuccess={reload} successMsg="✅ 经期已记录" resetOnSuccess className="card grid md:grid-cols-3 gap-2 items-end">
        <Field label="本次开始日期" name="logStartDate" type="date" defaultValue={todayIso} required />
        <Field label="本次结束日期 (如已结束)" name="logEndDate" type="date" defaultValue={todayIso} />
        <button className="btn-primary">➕ 记录这次经期</button>
        <div className="md:col-span-3">
          <Field label="备注 (可选)" name="logNotes" placeholder="如：量较多、伴随痛经..." />
        </div>
      </SaveForm>

      <hr className="border-ink-600" />

      {logs.length === 0 ? (
        <p className="text-slate-500 text-sm">还没有经期记录</p>
      ) : (
        <>
          <p className="text-slate-200 font-bold">最近 {logs.length} 次记录</p>
          <ul className="space-y-1">
            {logs.map((l) => (
              <li key={l.id} className="bg-ink-900/40 border-l-4 border-pink-400 px-4 py-2 rounded text-sm text-slate-300">
                🌸 <span className="text-pink-300">{l.startDate}</span>
                {l.endDate ? ` ~ ${l.endDate}` : " ~ (进行中)"}
                {l.notes && ` · ${l.notes}`}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

// ===== Tab 3: 预测日历 =====
function CyclePredictions({ ranges }: { ranges: Array<{ start: string; end: string }> }) {
  if (!ranges.length) {
    return <p className="text-slate-400 text-sm">请先在「设置」Tab 填写上次月经开始日期</p>;
  }
  const todayIso = localTodayIso();
  const futureRanges = ranges.filter((r) => r.end >= todayIso);
  if (!futureRanges.length) {
    return <p className="text-slate-400 text-sm">尚无未来经期预测，请先在「设置」Tab 完善信息</p>;
  }
  const today = new Date(todayIso + "T00:00:00Z").getTime();
  const fmt = (iso: string) => {
    const d = new Date(iso + "T00:00:00Z");
    return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
  };

  return (
    <div className="space-y-2">
      <p className="text-slate-200 font-bold">未来 8 周预测</p>
      <p className="text-slate-400 text-xs">📌 这只是基于平均周期的预测，实际可能有 ±2-3 天浮动。每次记录实际经期会让预测更准。</p>
      {futureRanges.map((r, i) => {
        const startMs = new Date(r.start + "T00:00:00Z").getTime();
        const diffDays = Math.round((startMs - today) / 86400000);
        let tag: string;
        let color: string;
        if (diffDays < 0) { tag = "进行中"; color = "#ff79b4"; }
        else if (diffDays === 0) { tag = "今天开始"; color = "#ff79b4"; }
        else if (diffDays <= 7) { tag = `${diffDays} 天后`; color = "#ffaa3c"; }
        else { tag = `${diffDays} 天后`; color = "#8ca0b8"; }
        return (
          <div key={i} className="rounded-lg px-4 py-3 bg-ink-700/40 border border-ink-600 flex items-center justify-between text-sm">
            <span className="text-slate-200">
              🌸 第 {i + 1} 次预测：<b className="text-pink-300">{fmt(r.start)}</b> ~ <b className="text-pink-300">{fmt(r.end)}</b>
            </span>
            <span style={{ color, fontWeight: 600 }}>{tag}</span>
          </div>
        );
      })}
    </div>
  );
}

// ===== 通用小组件 =====
function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="text-[10px] tracking-[0.3em] text-slate-500 uppercase mt-2">{children}</div>;
}
function PreviewRow({ k, v, last }: { k: string; v: any; last?: boolean }) {
  return (
    <div className={`flex justify-between py-2 ${last ? "" : "border-b border-ink-600/40"}`}>
      <span className="text-slate-400 text-sm">{k}</span>
      <span className="text-mint-brand text-sm font-medium">{v || "—"}</span>
    </div>
  );
}
function Field(props: {
  label: string; name: string; type?: string; step?: string;
  min?: number; max?: number | string; defaultValue?: any; required?: boolean;
  hint?: string; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="label">{props.label}</span>
      <input
        className="input"
        name={props.name}
        type={props.type ?? "text"}
        step={props.step}
        min={props.min}
        max={props.max}
        defaultValue={props.defaultValue ?? ""}
        required={props.required}
        placeholder={props.placeholder}
      />
      {props.hint && <span className="text-[11px] text-slate-500 mt-0.5 block">{props.hint}</span>}
    </label>
  );
}
function SelectField(props: { label: string; name: string; defaultValue: string; options: string[] }) {
  return (
    <label className="block">
      <span className="label">{props.label}</span>
      <select className="input" name={props.name} defaultValue={props.defaultValue}>
        {props.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}
function Textarea(props: { label: string; name: string; defaultValue?: any; placeholder?: string; rows?: number }) {
  return (
    <label className="block">
      <span className="label">{props.label}</span>
      <textarea
        className="input"
        name={props.name}
        defaultValue={props.defaultValue ?? ""}
        placeholder={props.placeholder}
        rows={props.rows ?? 3}
      />
    </label>
  );
}
