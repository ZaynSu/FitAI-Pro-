// 用户档案 — 复刻 pages/1_用户档案.py
// 基础档案 + 进阶档案(体测/围度) + 经期管理(女性)
import { loadProfile, loadAdvancedProfile } from "@/lib/profile";
import { getMenstrualCycle, getRecentMenstrualLogs, predictPeriodDates } from "@/lib/period";
import {
  saveProfileAction, saveAdvancedAction, clearAdvancedAction,
  saveCycleAction, deleteCycleAction, addCycleLogAction,
} from "./actions";
import { ConfirmButton } from "@/components/confirm-button";

export const dynamic = "force-dynamic";

const GOAL_OPTS = ["增肌", "减脂", "运动表现提升", "健康维持", "康复恢复"];
const LEVEL_OPTS = ["新手（运动不足1年）", "初级（1-2年）", "中级（3-5年）", "高级（5年以上）"];

export default async function ProfilePage() {
  const existing = await loadProfile();
  const adv = (await loadAdvancedProfile()) ?? null;
  const cycle = existing?.gender === "女" ? await getMenstrualCycle() : null;
  const cycleLogs = existing?.gender === "女" ? await getRecentMenstrualLogs(12) : [];
  const predictions = existing?.gender === "女" ? await predictPeriodDates(8) : [];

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
        <p className="text-slate-400 text-sm mt-2">完善档案后,AI 将根据你的情况提供个性化建议</p>
      </header>

      {/* ===== 基础档案 ===== */}
      <div className="grid lg:grid-cols-5 gap-6">
        <form action={saveProfileAction} className="lg:col-span-3 space-y-4">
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
              BMI: <span style={{ color: bmiColor(bmi), fontWeight: 700 }}>
                {bmi.toFixed(1)}（{bmiLabel(bmi)}）
              </span>
            </div>
          )}

          <SectionLabel>训练目标</SectionLabel>
          <SelectField label="主要目标" name="goal" defaultValue={existing?.goal ?? GOAL_OPTS[0]} options={GOAL_OPTS} />
          <SelectField label="训练水平" name="fitnessLevel" defaultValue={existing?.fitnessLevel ?? LEVEL_OPTS[0]} options={LEVEL_OPTS} />

          <SectionLabel>健康信息</SectionLabel>
          <Textarea label="健康状况/疾病史" name="healthConditions" defaultValue={existing?.healthConditions ?? ""} placeholder="例如:高血压、膝关节损伤... 没有则填「无」" rows={3} />
          <Textarea label="饮食限制/过敏" name="dietaryRestrictions" defaultValue={existing?.dietaryRestrictions ?? ""} placeholder="例如:乳糖不耐受、素食... 没有则填「无」" rows={2} />

          <button className="btn-primary w-full" type="submit">💾 保存基本档案</button>
        </form>

        {/* 预览侧栏 */}
        <aside className="lg:col-span-2">
          <SectionLabel>当前档案预览</SectionLabel>
          {existing ? (
            <div className="rounded-xl border border-ink-600 bg-ink-700/60 p-5">
              <PreviewRow k="姓名" v={existing.name} />
              <PreviewRow k="年龄/性别" v={`${existing.age ?? "—"}岁 / ${existing.gender ?? "—"}`} />
              <PreviewRow k="身高/体重" v={`${existing.height ?? "—"}cm / ${existing.weight ?? "—"}kg`} />
              {bmi !== null && <PreviewRow k="BMI" v={bmi.toFixed(1)} />}
              <PreviewRow k="目标" v={existing.goal ?? "—"} />
              <PreviewRow k="训练水平" v={existing.fitnessLevel ?? "—"} />
              <PreviewRow k="健康状况" v={existing.healthConditions ?? "—"} />
              <PreviewRow k="饮食限制" v={existing.dietaryRestrictions ?? "—"} last />
            </div>
          ) : (
            <div className="text-slate-500 text-sm text-center py-12 border border-dashed border-ink-600 rounded-xl">
              尚未保存档案
            </div>
          )}
        </aside>
      </div>

      {/* ===== 进阶档案 ===== */}
      {existing && (
        <details className="card" open={!!adv}>
          <summary className="cursor-pointer text-cyan-brand font-display text-xl">
            📊 进阶档案 <span className="text-slate-400 text-xs font-normal">{adv ? "✅ 已填写" : "➕ 未填写"}</span>
          </summary>
          <p className="text-slate-400 text-xs mt-2">填写体测数据后,AI 训练师会更精准地为你设计训练计划。所有数据可选填,建议有体脂秤或体检数据后再填。</p>

          <form action={saveAdvancedAction} className="mt-4 space-y-4">
            <SectionLabel>体测数据(来自体脂秤或体检报告)</SectionLabel>
            <div className="grid md:grid-cols-3 gap-3">
              <Field label="体脂率 (%)" name="bodyFatPct" type="number" step="0.1" defaultValue={adv?.bodyFatPct ?? ""} hint="女性 21-31% / 男性 10-22%" />
              <Field label="肌肉量 (kg)" name="muscleMass" type="number" step="0.1" defaultValue={adv?.muscleMass ?? ""} />
              <Field label="去脂体重 (kg)" name="fatFreeMass" type="number" step="0.1" defaultValue={adv?.fatFreeMass ?? ""} />

              <Field label="内脏脂肪等级" name="visceralFat" type="number" defaultValue={adv?.visceralFat ?? ""} hint="正常 1-9,10+ 偏高" />
              <Field label="骨盐量 (kg)" name="boneMass" type="number" step="0.1" defaultValue={adv?.boneMass ?? ""} />
              <Field label="基础代谢 (kcal)" name="bmr" type="number" defaultValue={adv?.bmr ?? ""} />

              <Field label="体内水分 (%)" name="bodyWaterPct" type="number" step="0.1" defaultValue={adv?.bodyWaterPct ?? ""} hint="女 50-55% / 男 60-65%" />
              <Field label="测量日期" name="measuredAt" type="date" defaultValue={adv?.measuredAt ?? new Date().toISOString().slice(0, 10)} />
            </div>

            <SectionLabel>围度数据(厘米)</SectionLabel>
            <div className="grid md:grid-cols-3 gap-3">
              <Field label="胸围" name="chestCm" type="number" step="0.5" defaultValue={adv?.chestCm ?? ""} />
              <Field label="腰围" name="waistCm" type="number" step="0.5" defaultValue={adv?.waistCm ?? ""} />
              <Field label="臀围" name="hipCm" type="number" step="0.5" defaultValue={adv?.hipCm ?? ""} />

              <Field label="左上臂围" name="leftArmCm" type="number" step="0.5" defaultValue={adv?.leftArmCm ?? ""} />
              <Field label="右上臂围" name="rightArmCm" type="number" step="0.5" defaultValue={adv?.rightArmCm ?? ""} />
              <div />

              <Field label="左大腿围" name="leftThighCm" type="number" step="0.5" defaultValue={adv?.leftThighCm ?? ""} />
              <Field label="右大腿围" name="rightThighCm" type="number" step="0.5" defaultValue={adv?.rightThighCm ?? ""} />
              <div />

              <Field label="左小腿围" name="leftCalfCm" type="number" step="0.5" defaultValue={adv?.leftCalfCm ?? ""} />
              <Field label="右小腿围" name="rightCalfCm" type="number" step="0.5" defaultValue={adv?.rightCalfCm ?? ""} />
              <div />
            </div>

            <Textarea label="备注(可选)" name="notes" defaultValue={adv?.notes ?? ""} placeholder="例如:测量条件、数据来源(体脂秤型号/医院体检等)" rows={2} />

            <div className="text-xs text-slate-400 leading-relaxed bg-cyan-brand/5 border-l-2 border-cyan-brand/40 p-3 rounded">
              💡 围度测量建议:<br />
              • 上臂:自然下垂,最粗处<br />
              • 大腿:最粗处,通常臀线下方<br />
              • 小腿:最粗处<br />
              • 早晨空腹测量更准确
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button type="submit" className="btn-primary">💾 保存进阶档案</button>
              <ConfirmButton confirmLabel="再次点击清空进阶档案" formAction={clearAdvancedAction}>
                🗑️ 清空进阶档案
              </ConfirmButton>
            </div>
          </form>

          {/* 进阶档案已填数据预览胶囊 */}
          {adv && (
            <div className="mt-4 rounded-xl border border-cyan-brand/30 bg-cyan-brand/5 p-3">
              <p className="text-cyan-brand text-sm font-bold mb-2">📊 当前进阶数据</p>
              <div className="flex flex-wrap gap-2">
                {([
                  ["体脂率", adv.bodyFatPct, "%"],
                  ["肌肉量", adv.muscleMass, " kg"],
                  ["去脂体重", adv.fatFreeMass, " kg"],
                  ["内脏脂肪", adv.visceralFat, " 级"],
                  ["骨盐量", adv.boneMass, " kg"],
                  ["基础代谢", adv.bmr, " kcal"],
                  ["胸围", adv.chestCm, " cm"],
                  ["腰围", adv.waistCm, " cm"],
                  ["臀围", adv.hipCm, " cm"],
                ] as const).filter(([, v]) => v).map(([k, v, u]) => (
                  <span key={k} className="pill bg-ink-900/50 border border-cyan-brand/30 text-sm">
                    <span className="text-slate-400">{k}:</span>
                    <span className="text-cyan-brand font-bold ml-1">{v}{u}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </details>
      )}

      {/* ===== 经期管理(女性) ===== */}
      {existing?.gender === "女" && (
        <section className="card border-pink-400/30">
          <h2 className="text-[#ff79b4] font-bold text-xl">🌸 经期管理</h2>
          <p className="text-slate-400 text-xs mt-1">经期数据用于:一键安排训练时自动避开经期,经期前后 3 天询问身体状态。</p>

          <div className="mt-5 grid md:grid-cols-2 gap-6">
            {/* 设置 */}
            <form action={saveCycleAction} className="space-y-3">
              <SectionLabel>⚙️ 周期设置</SectionLabel>
              <Field label="最近一次经期开始日 *" name="lastStartDate" type="date" defaultValue={cycle?.lastStartDate ?? ""} required />
              <div className="grid grid-cols-2 gap-3">
                <Field label="周期长度 (天)" name="cycleLength" type="number" min={20} max={45} defaultValue={cycle?.cycleLength ?? 28} hint="一般 21-35 天" />
                <Field label="经期持续 (天)" name="periodLength" type="number" min={2} max={10} defaultValue={cycle?.periodLength ?? 5} />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" name="autoAvoid" defaultChecked={(cycle?.autoAvoid ?? 1) === 1} className="accent-pink-400" />
                自动避开经期安排训练
              </label>
              <Textarea label="备注" name="cycleNotes" defaultValue={cycle?.notes ?? ""} rows={2} />
              <div className="grid grid-cols-2 gap-3">
                <button className="btn-primary">💾 保存</button>
                <ConfirmButton confirmLabel="再次点击清空全部经期数据" formAction={deleteCycleAction}>
                  🗑️ 清空所有经期数据
                </ConfirmButton>
              </div>
            </form>

            {/* 历史 + 预测 */}
            <div className="space-y-3">
              <SectionLabel>📅 历史记录</SectionLabel>
              <form action={addCycleLogAction} className="grid grid-cols-3 gap-2 items-end">
                <Field label="开始日" name="logStartDate" type="date" required />
                <Field label="结束日" name="logEndDate" type="date" />
                <button className="btn-primary">+ 记录</button>
                <input type="hidden" name="logNotes" />
              </form>
              {cycleLogs.length === 0 ? (
                <div className="text-slate-500 text-sm">还没有日记记录</div>
              ) : (
                <ul className="space-y-1 max-h-40 overflow-y-auto text-sm">
                  {cycleLogs.map((l) => (
                    <li key={l.id} className="px-2 py-1 rounded bg-ink-900/50 border border-ink-600/60">
                      <span className="text-pink-300">{l.startDate}</span>
                      {l.endDate && <span className="text-slate-400"> → {l.endDate}</span>}
                    </li>
                  ))}
                </ul>
              )}

              <SectionLabel>🔮 未来 8 周预测</SectionLabel>
              {predictions.length === 0 ? (
                <div className="text-slate-500 text-sm">填写最近开始日后查看预测</div>
              ) : (
                <ul className="space-y-1 text-sm">
                  {predictions.map((p, i) => (
                    <li key={i} className="px-2 py-1 rounded bg-pink-400/5 border border-pink-400/20 text-pink-200">
                      {p.start} ~ {p.end}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

// ===== 小组件 =====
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
function Field(props: { label: string; name: string; type?: string; step?: string; min?: number; max?: number; defaultValue?: any; required?: boolean; hint?: string }) {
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
