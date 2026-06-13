// 力量训练 — 完整复刻 pages/4_力量训练.py 6 个 tab
import Link from "next/link";
import { loadProfile } from "@/lib/profile";
import { loadChat } from "@/lib/chat";
import { listPlans, getSchedulesInRange, getDueSchedules, getSetting, checkAdjacentMuscle } from "@/lib/plans";
import { listSessions, getTodaySession, getSchedulesByDate, resolveDayInfo } from "@/lib/sessions";
import { isNearPeriod } from "@/lib/period";
import { parseAiPlanSmart } from "@/lib/plan-parser";
import { getNutritionAdvice, progressiveOverloadTip, checkInjuryRisk } from "@/lib/nutrition";
import { recommendEquipmentFromNotes, EQUIPMENT_CATEGORIES } from "@/lib/equipment-data";
import { Tabs } from "@/components/tabs";
import { ChatBox } from "@/components/chat-box";
import { AiPlanSaver } from "@/components/ai-plan-saver";
import { PlanEditor } from "@/components/plan-editor";
import { SessionTracker } from "@/components/session-tracker";
import {
  createManualPlanAction, updatePlanAction, deletePlanAction,
  setDefaultTimeAction, quickScheduleAction, batchScheduleAction,
  deleteScheduleAction, updateScheduleStatusAction, delayScheduleAction,
  startFromScheduleAction, startFromPlanAction,
  periodDecisionAction,
} from "./actions";

export const dynamic = "force-dynamic";
const WEEKDAY_NAMES = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const PLAN_QS = [
  "给我一个本周训练计划", "胸肌训练计划", "背部训练计划", "腿部训练计划",
  "全身力量3天/周", "减脂有氧+力量计划", "只有哑铃怎么练?", "解释渐进超负荷",
];
const TIME_OPTS = (() => {
  const out: string[] = [];
  for (let h = 5; h < 23; h++) for (const m of [0, 30]) out.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  return out;
})();

export default async function TrainingPage({ searchParams }: { searchParams: { edit?: string; ask?: string } }) {
  const profile = await loadProfile();
  const chatHistory = await loadChat("training", 100);
  const plans = await listPlans();
  const defaultTime = (await getSetting("default_workout_time", "18:00"))!;

  const today = new Date();
  const todayIso = today.toISOString().slice(0, 10);
  const weekdayIdx = (today.getDay() + 6) % 7;
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - weekdayIdx);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const weekStartIso = weekStart.toISOString().slice(0, 10);
  const weekEndIso = weekEnd.toISOString().slice(0, 10);
  const weekSchedules = await getSchedulesInRange(weekStartIso, weekEndIso);
  const todaySchedules = await getSchedulesByDate(todayIso);
  const dueSchedules = await getDueSchedules();

  const todaySession = await getTodaySession();
  const recentSessions = await listSessions(60);

  // 经期状态(仅女)
  let periodStatus: string | null = null;
  if (profile?.gender === "女") {
    try { periodStatus = await isNearPeriod(today); } catch {}
  }

  // 解析最近一条 AI 回复(用于 AI Tab 保存按钮)
  let lastAssistantText = "";
  let lastUserQ = "";
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    if (chatHistory[i].role === "assistant" && !lastAssistantText) lastAssistantText = chatHistory[i].content;
    if (chatHistory[i].role === "user" && !lastUserQ) lastUserQ = chatHistory[i].content;
    if (lastAssistantText && lastUserQ) break;
  }
  const parsedLatest = lastAssistantText ? parseAiPlanSmart(lastAssistantText, lastUserQ) : null;

  // AI 联动建议 target session
  const targetSession = recentSessions[0] ?? null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-cyan-brand to-violet-brand bg-clip-text text-transparent">
          🏋️ 力量训练
        </h1>
      </header>

      {/* 经期决策卡(顶部) */}
      {profile?.gender === "女" && periodStatus && (todaySession || todaySchedules.some((s) => s.status === "pending")) && (
        <PeriodDecision status={periodStatus} />
      )}

      {/* 到期日程提醒 */}
      {dueSchedules.map((s) => {
        const di = JSON.parse(s.plan?.daysData ?? "{}");
        const day = s.plan?.planType === "weekly" ? di[String(s.weekdayIndex ?? 0)] : di.single;
        if (day?.is_rest) return null;
        return (
          <div key={s.id} className="rounded-xl border-2 border-cyan-brand bg-gradient-to-r from-cyan-brand/15 to-violet-brand/15 p-4">
            <div className="text-xs text-slate-400 tracking-widest">⏰ 训练提醒</div>
            <div className="text-cyan-brand font-bold text-xl mt-1">
              {s.plan?.planName} · {s.scheduleTime}
            </div>
            <div className="text-slate-300 text-sm mt-1">
              今天练:<span className="pill bg-mint-brand/15 border border-mint-brand/30 text-mint-brand text-xs ml-1">{day?.muscle_group ?? "训练"}</span> · 该开始训练了!
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3">
              <form action={startFromScheduleAction}>
                <input type="hidden" name="scheduleId" value={s.id} />
                <button className="btn-primary w-full">✅ 开始训练</button>
              </form>
              <form action={delayScheduleAction}>
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="minutes" value="30" />
                <button className="btn-ghost w-full">⏰ 推迟30分钟</button>
              </form>
              <form action={updateScheduleStatusAction}>
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="status" value="skipped" />
                <button className="btn-ghost w-full text-rose-brand/80">❌ 跳过</button>
              </form>
            </div>
          </div>
        );
      })}

      <Tabs
        defaultValue="ai"
        items={[
          { value: "ai", label: "🤖 AI 训练计划" },
          { value: "plans", label: "📋 计划模板库" },
          { value: "cal", label: "📅 训练日历" },
          { value: "today", label: "🎯 今日训练" },
          { value: "advice", label: "💚 AI 联动建议" },
          { value: "chart", label: "📈 进步曲线" },
        ]}
      >
        {{
          ai: (
            <div className="space-y-4">
              <ChatBox
                module="training"
                initial={chatHistory as any}
                starters={PLAN_QS}
                placeholder="例如:我是新手,每周练3天,目标增肌"
                height={420}
              />
              {parsedLatest && <AiPlanSaver aiText={lastAssistantText} userQuestion={lastUserQ} parsed={parsedLatest} />}
            </div>
          ),

          plans: <PlansTab plans={plans} editId={searchParams.edit} />,

          cal: <CalendarTab plans={plans} weekStart={weekStart} schedules={weekSchedules} defaultTime={defaultTime} profile={profile} />,

          today: <TodayTab session={todaySession} schedules={todaySchedules} plans={plans} weekdayIdx={weekdayIdx} />,

          advice: <AdviceTab targetSession={targetSession} sessions={recentSessions} profile={profile} />,

          chart: <ChartTab sessions={recentSessions} />,
        }}
      </Tabs>
    </div>
  );
}

// ============ 经期决策卡 ============
function PeriodDecision({ status }: { status: string }) {
  if (status === "in_period") {
    return (
      <section className="rounded-xl border border-pink-400/40 bg-pink-400/5 p-4">
        <p className="text-pink-300 font-bold">🌸 今天处于预测经期内</p>
        <p className="text-slate-300 text-sm mt-2 leading-relaxed">
          建议:根据自己身体状态决定是否训练。如经期反应较强烈(痛经、头晕、量大),建议休息或只做轻度瑜伽/拉伸。如状态良好,可降低训练强度(重量减少 30%)继续。
        </p>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <form action={periodDecisionAction}>
            <input type="hidden" name="decision" value="rest" />
            <button className="btn-ghost w-full">✅ 我决定休息(今天)</button>
          </form>
          <form>
            <button className="btn-primary w-full">💪 状态良好,继续训练</button>
          </form>
        </div>
      </section>
    );
  }
  if (status.startsWith("pre_")) {
    const d = status.split("_")[1];
    return (
      <section className="rounded-xl border border-pink-400/40 bg-pink-400/5 p-4">
        <p className="text-pink-300 font-bold">🌸 预测经期将在 {d} 天内开始</p>
        <p className="text-slate-300 text-sm mt-2">如果经期已提前到来,可以点击下方按钮记录并把今天改为休息。</p>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <form action={periodDecisionAction}>
            <input type="hidden" name="decision" value="started" />
            <button className="btn-ghost w-full">🌸 经期已开始(今天)</button>
          </form>
          <form><button className="btn-primary w-full">继续训练</button></form>
        </div>
      </section>
    );
  }
  if (status.startsWith("post_")) {
    const d = status.split("_")[1];
    return (
      <section className="rounded-xl border border-cyan-brand/30 bg-cyan-brand/5 p-4">
        <p className="text-cyan-brand font-bold">🌸 预测经期已结束 {d} 天</p>
        <p className="text-slate-300 text-sm mt-2">如果经期还没结束,可以记录。如已结束,建议本周从轻量训练开始。</p>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <form action={periodDecisionAction}>
            <input type="hidden" name="decision" value="rest" />
            <button className="btn-ghost w-full">🌸 经期还在进行</button>
          </form>
          <form action={periodDecisionAction}>
            <input type="hidden" name="decision" value="ended" />
            <input type="hidden" name="days" value={d} />
            <button className="btn-primary w-full">已结束,继续训练</button>
          </form>
        </div>
      </section>
    );
  }
  return null;
}

// ============ Tab 2: 计划模板库 ============
function PlansTab({ plans, editId }: { plans: any[]; editId?: string }) {
  const isNew = editId === "new";
  const editing = isNew ? null : plans.find((p) => String(p.id) === editId);

  if (editId) {
    let daysObj: any = {};
    try { daysObj = editing ? JSON.parse(editing.daysData) : {}; } catch {}
    return (
      <form action={isNew ? createManualPlanAction : updatePlanAction} className="card space-y-4">
        {!isNew && <input type="hidden" name="id" value={editing.id} />}
        <p className="text-cyan-brand font-bold text-lg">{isNew ? "✨ 新建计划" : "✏️ 编辑计划"}</p>
        <PlanEditor
          initialName={editing?.planName ?? ""}
          initialDesc={editing?.description ?? ""}
          initialType={editing?.planType ?? "single"}
          initialDays={daysObj}
        />
        <div className="grid grid-cols-2 gap-3">
          <button className="btn-primary">💾 保存</button>
          <Link href="/training" className="btn-ghost text-center">取消</Link>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-slate-300 font-bold">你的训练计划模板</p>
        <Link href="/training?edit=new" className="btn-primary">➕ 手动新建</Link>
      </div>

      {plans.length === 0 ? (
        <div className="card text-slate-400 text-sm">还没有计划模板。从「AI 训练计划」生成保存,或点右上角「手动新建」</div>
      ) : (
        plans.map((p) => {
          let days: Record<string, any> = {};
          try { days = JSON.parse(p.daysData); } catch {}
          const trainCount = Object.values(days).filter((d: any) => !d.is_rest).length;
          const restCount = Object.values(days).filter((d: any) => d.is_rest).length;
          const sd = days.single ?? {};
          const typeDesc = p.planType === "weekly"
            ? `📅 一周计划 · ${trainCount} 训练 + ${restCount} 休息`
            : `📋 单日计划 · ${sd.muscle_group ?? "未指定"}`;
          return (
            <div key={p.id} className="card flex items-center justify-between gap-3">
              <div>
                <div className="font-display text-xl text-cyan-brand">{p.planName}</div>
                <div className="text-xs text-slate-500 mt-1">
                  {p.source === "AI" ? "🤖 AI" : "✏️ 手动"} · {typeDesc} · 创建于 {p.createdAt.toISOString().slice(0, 10)}
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/training?edit=${p.id}`} className="btn-ghost text-cyan-brand text-xs">✏️ 编辑</Link>
                <form action={deletePlanAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <button className="text-rose-brand/80 text-xs">🗑 删除</button>
                </form>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

// ============ Tab 3: 训练日历(周列表视图) ============
async function CalendarTab({ plans, weekStart, schedules, defaultTime, profile }: any) {
  if (!plans.length) {
    return <div className="card text-amber-300">请先创建至少一个计划模板,再来日历安排训练</div>;
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    return { iso, label: WEEKDAY_NAMES[i], day: d, schedules: schedules.filter((s: any) => s.scheduleDate === iso) };
  });
  const weeklyPlans = plans.filter((p: any) => p.planType === "weekly");
  return (
    <div className="space-y-4">
      {/* 顶部:默认时间 + 一键安排 */}
      <div className="card">
        <div className="grid md:grid-cols-3 gap-4 items-end">
          <form action={setDefaultTimeAction}>
            <label>
              <span className="label">⏰ 默认训练时间</span>
              <select className="input" name="time" defaultValue={defaultTime}>
                {TIME_OPTS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <button className="btn-ghost text-xs mt-2">保存为默认</button>
          </form>
          <div className="text-slate-400 text-xs">一键安排时使用 <b className="text-cyan-brand">{defaultTime}</b> 作为训练时间</div>
          <details>
            <summary className="btn-primary cursor-pointer text-center">📅 一键安排本周/多周</summary>
            <form action={batchScheduleAction} className="mt-3 space-y-2">
              <label className="block">
                <span className="label">选择周计划</span>
                <select className="input" name="planId" required>
                  {weeklyPlans.length === 0 && <option value="">(无周计划)</option>}
                  {weeklyPlans.map((p: any) => <option key={p.id} value={p.id}>{p.planName}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="label">起始日期</span>
                  <input className="input" type="date" name="startDate" defaultValue={weekStart.toISOString().slice(0, 10)} required />
                </label>
                <label>
                  <span className="label">重复</span>
                  <select className="input" name="weeks" defaultValue="1">
                    <option value="1">1 周</option>
                    <option value="2">2 周</option>
                    <option value="4">4 周</option>
                    <option value="8">8 周</option>
                  </select>
                </label>
              </div>
              <button className="btn-primary w-full">✅ 确认安排</button>
              <p className="text-xs text-slate-500">注意:会覆盖区间内已有的安排。{profile?.gender === "女" && "若开启「自动避开经期」,经期日将自动改为休息。"}</p>
            </form>
          </details>
        </div>
      </div>

      {/* 周列表 */}
      {days.map((d) => (
        <div key={d.iso} className="card">
          <p className={`font-bold text-base ${d.iso === new Date().toISOString().slice(0, 10) ? "text-cyan-brand" : "text-slate-300"}`}>
            {d.label} · {d.day.toISOString().slice(5, 10)}{d.iso === new Date().toISOString().slice(0, 10) ? " · 今天" : ""}
          </p>
          {d.schedules.length === 0 ? (
            <div className="text-slate-500 text-xs mt-1">未安排</div>
          ) : (
            <div className="mt-2 space-y-1">
              {d.schedules.map((s: any) => {
                const di = JSON.parse(s.plan.daysData);
                const dayInfo = s.plan.planType === "weekly" ? (di[String(s.weekdayIndex ?? 0)] ?? {}) : (di.single ?? {});
                const isPeriod = (s.notes ?? "").toLowerCase() === "period_rest" && profile?.gender === "女";
                const muscle = dayInfo.muscle_group ?? "训练";
                const status = s.status ?? "pending";
                const statusTag = { pending: "⏰ 待训", completed: "✅ 完成", skipped: "❌ 跳过" }[status as "pending"];
                return (
                  <div key={s.id} className="flex items-center justify-between gap-3 px-3 py-2 rounded bg-ink-900/40 border border-ink-600/40 text-sm">
                    <div className="flex-1">
                      {isPeriod ? (
                        <span className="text-pink-300"><b>{s.scheduleTime}</b> · 🌸 经期休息日</span>
                      ) : dayInfo.is_rest ? (
                        <span className="text-slate-400"><b>{s.scheduleTime}</b> · {s.plan.planName} · 💤 休息日</span>
                      ) : (
                        <span className="text-slate-200"><b className="text-cyan-brand">{s.scheduleTime}</b> · {s.plan.planName} · 💪 {muscle} <span className="text-xs text-slate-500 ml-2">{statusTag}</span></span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {status === "pending" && !dayInfo.is_rest && !isPeriod && (
                        <form action={startFromScheduleAction}>
                          <input type="hidden" name="scheduleId" value={s.id} />
                          <button className="text-mint-brand text-xs">开始</button>
                        </form>
                      )}
                      <form action={deleteScheduleAction}>
                        <input type="hidden" name="id" value={s.id} />
                        <button className="text-rose-brand/80 text-xs">删除</button>
                      </form>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}

      {/* 单日安排 */}
      <form action={quickScheduleAction} className="card grid md:grid-cols-12 gap-2 items-end">
        <p className="md:col-span-12 text-slate-300 font-bold text-sm">📝 单日安排</p>
        <label className="md:col-span-4">
          <span className="label">选择计划</span>
          <select className="input" name="planId" required>
            <option value="">—</option>
            {plans.map((p: any) => <option key={p.id} value={p.id}>{p.planType === "weekly" ? "📅" : "📋"} {p.planName}</option>)}
          </select>
        </label>
        <label className="md:col-span-3"><span className="label">日期</span><input className="input" type="date" name="scheduleDate" required /></label>
        <label className="md:col-span-2"><span className="label">时间</span>
          <select className="input" name="scheduleTime" defaultValue={defaultTime}>
            {TIME_OPTS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <button className="btn-primary md:col-span-3">安排</button>
      </form>
    </div>
  );
}

// ============ Tab 4: 今日训练 ============
function TodayTab({ session, schedules, plans, weekdayIdx }: any) {
  if (session) return <SessionTracker session={session} />;

  const pendingToday = schedules.filter((s: any) => {
    const di = JSON.parse(s.plan.daysData);
    const day = s.plan.planType === "weekly" ? di[String(s.weekdayIndex ?? 0)] : di.single;
    return s.status === "pending" && !day?.is_rest;
  });
  const restToday = schedules.filter((s: any) => {
    const di = JSON.parse(s.plan.daysData);
    const day = s.plan.planType === "weekly" ? di[String(s.weekdayIndex ?? 0)] : di.single;
    return day?.is_rest;
  });

  return (
    <div className="space-y-4">
      {pendingToday.length > 0 && (
        <>
          <p className="text-cyan-brand font-bold">📅 今天({WEEKDAY_NAMES[weekdayIdx]})的训练安排:</p>
          {pendingToday.map((s: any) => {
            const di = JSON.parse(s.plan.daysData);
            const day = s.plan.planType === "weekly" ? di[String(s.weekdayIndex ?? 0)] : di.single;
            return (
              <div key={s.id} className="card flex items-center justify-between">
                <span><b className="text-cyan-brand">{s.scheduleTime}</b> · {s.plan.planName} · <span className="pill bg-mint-brand/15 border border-mint-brand/30 text-mint-brand text-xs">{day?.muscle_group ?? "训练"}</span></span>
                <form action={startFromScheduleAction}>
                  <input type="hidden" name="scheduleId" value={s.id} />
                  <button className="btn-primary">▶ 开始</button>
                </form>
              </div>
            );
          })}
        </>
      )}
      {restToday.length > 0 && pendingToday.length === 0 && (
        <div className="card text-center text-mint-brand">💤 今天({WEEKDAY_NAMES[weekdayIdx]})是休息日,好好恢复!</div>
      )}

      {!plans.length ? (
        <div className="card text-slate-400 text-sm">还没有计划模板,请先在「AI 训练计划」或「计划模板库」创建</div>
      ) : (
        <>
          <p className="text-slate-300 font-bold">或临时选一个计划开始(按当前日期智能匹配):</p>
          {plans.map((p: any) => {
            let day: any = {};
            try {
              const days = JSON.parse(p.daysData);
              day = p.planType === "weekly" ? (days[String(weekdayIdx)] ?? {}) : (days.single ?? {});
            } catch {}
            const isRest = day.is_rest;
            const noEx = !(day.exercises?.length);
            const label = isRest
              ? `(今天${WEEKDAY_NAMES[weekdayIdx]}=休息日)`
              : noEx
              ? `(今天${WEEKDAY_NAMES[weekdayIdx]}=未安排动作)`
              : `(今天${WEEKDAY_NAMES[weekdayIdx]}=${day.muscle_group} · ${day.exercises.length} 个动作)`;
            const disabled = isRest || noEx;
            return (
              <div key={p.id} className="card flex items-center justify-between">
                <div>
                  <div className="font-display text-lg text-cyan-brand">{p.planType === "weekly" ? "📅" : "📋"} {p.planName}</div>
                  <div className="text-xs text-slate-500 mt-1">{label}</div>
                </div>
                {disabled ? (
                  <button className="btn-ghost opacity-50" disabled>不可用</button>
                ) : (
                  <form action={startFromPlanAction}>
                    <input type="hidden" name="planId" value={p.id} />
                    <button className="btn-primary">开始此计划</button>
                  </form>
                )}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

// ============ Tab 5: AI 联动建议 ============
function AdviceTab({ targetSession, sessions, profile }: any) {
  if (!targetSession) {
    return <div className="card text-slate-400 text-sm">还没有完成的训练。完成一次训练后会自动在这里显示个性化建议</div>;
  }
  const exData = JSON.parse(targetSession.exercisesData ?? "[]");
  const sessionsParsed = sessions.map((s: any) => ({
    ...s,
    exercises_data: (() => { try { return JSON.parse(s.exercisesData); } catch { return []; } })(),
    session_date: s.sessionDate,
  }));
  const warnings = checkInjuryRisk(profile, exData, targetSession.notes ?? "");
  const equipRecs = recommendEquipmentFromNotes(targetSession.notes ?? "");
  const nutrition = getNutritionAdvice(targetSession.targetMuscle ?? "", exData);
  const poTips = exData.map((ex: any) => progressiveOverloadTip(sessionsParsed, ex.name)).filter(Boolean);

  return (
    <div className="space-y-4">
      <header className="card">
        <p className="text-cyan-brand font-bold">📊 基于「{targetSession.planName ?? "训练"}」的个性化建议</p>
        <p className="text-xs text-slate-500 mt-1">
          训练日期:{targetSession.sessionDate} · 总容量:{Math.round(targetSession.totalVolume ?? 0)} kg · 时长:{targetSession.durationMinutes ?? 0} 分钟
        </p>
      </header>

      {/* 伤病预警 */}
      <section>
        <p className="text-slate-200 font-bold">🩺 伤病预警</p>
        {warnings.length ? (
          <>
            {warnings.map((w, i) => (
              <div key={i} className="rounded-xl border border-amber-300/40 bg-amber-300/5 p-3 my-2 text-sm text-amber-200 whitespace-pre-line">{w}</div>
            ))}
            <p className="text-amber-300 text-xs mt-1">💡 建议:前往「🩺 伤病筛查」详细描述症状获取专业评估</p>
          </>
        ) : (
          <div className="rounded-xl border border-mint-brand/40 bg-mint-brand/5 p-3 text-mint-brand text-sm">✅ 暂无伤病预警。如有任何不适,请前往「伤病筛查」咨询 AI。</div>
        )}
      </section>

      {/* 辅助工具推荐 */}
      {equipRecs.length > 0 && (
        <section>
          <p className="text-slate-200 font-bold">🛡️ 辅助工具推荐</p>
          {equipRecs.map((r) => {
            const info = EQUIPMENT_CATEGORIES[r.category];
            const high = r.priority === "high";
            return (
              <div key={r.category} className="rounded-lg p-3 my-2 border-l-4 bg-amber-300/5" style={{ borderLeftColor: high ? "#ff5757" : "#ffaa3c" }}>
                <p className="font-bold text-sm" style={{ color: high ? "#ff5757" : "#ffaa3c" }}>
                  {info?.icon} {r.category} · {high ? "强烈建议" : "可考虑"}
                </p>
                <p className="text-slate-300 text-sm mt-1">{r.reason}</p>
              </div>
            );
          })}
          <p className="text-slate-400 text-xs">→ 前往「🛡️ 辅助工具」查看具体品牌产品和评分</p>
        </section>
      )}

      {/* 营养与补剂建议 */}
      <section>
        <p className="text-slate-200 font-bold">💊 营养与补剂建议</p>
        {nutrition.post_workout.map((t, i) => <p key={i} className="text-slate-300 text-sm">· {t}</p>)}
        <p className="text-slate-300 font-bold mt-2 text-sm">推荐补剂:</p>
        {nutrition.supplements.map((s, i) => (
          <div key={i} className="rounded-lg px-3 py-2 my-1 bg-ink-900/50 border border-ink-600">
            <p className="text-mint-brand font-bold text-sm">{s.priority === "core" ? "🔴 核心" : "🟡 可选"} {s.category}</p>
            <p className="text-slate-300 text-xs">{s.reason}</p>
          </div>
        ))}
        <p className="text-slate-400 text-xs mt-2">→ 想查看具体品牌产品?前往「补剂推荐」</p>
      </section>

      {/* 渐进超负荷建议 */}
      <section>
        <p className="text-slate-200 font-bold">📈 渐进超负荷建议</p>
        {poTips.length ? (
          poTips.map((t: string, i: number) => <div key={i} className="rounded-lg px-3 py-2 my-1 bg-ink-900/50 border border-ink-600 text-slate-200 text-sm">{t}</div>)
        ) : (
          <p className="text-slate-500 text-xs">需要连续训练同一动作 3 次以上才能给出渐进建议</p>
        )}
      </section>
    </div>
  );
}

// ============ Tab 6: 进步曲线 + PR + 历史 ============
function ChartTab({ sessions }: { sessions: any[] }) {
  if (!sessions.length) {
    return <div className="card text-slate-400 text-sm">还没有训练记录。完成至少一次训练后会显示进步曲线</div>;
  }
  const totalSessions = sessions.length;
  const totalVolume = sessions.reduce((a, s) => a + (s.totalVolume ?? 0), 0);
  const totalMinutes = sessions.reduce((a, s) => a + (s.durationMinutes ?? 0), 0);

  // 折线图数据
  const chartData = sessions.slice(0, 30).reverse().map((s) => ({
    date: s.sessionDate,
    volume: Math.round(s.totalVolume ?? 0),
    name: s.planName ?? "训练",
  }));
  const maxV = Math.max(...chartData.map((d) => d.volume), 1);

  // PR 记录
  const prRecords: Record<string, { weight: number; reps: number; date: string }> = {};
  for (const s of sessions) {
    let exs: any[] = [];
    try { exs = JSON.parse(s.exercisesData); } catch {}
    for (const ex of exs) {
      for (const sl of ex.set_logs ?? []) {
        if (sl.done && sl.actual_weight) {
          const w = Number(sl.actual_weight);
          const r = Number(sl.actual_reps) || 0;
          if (!prRecords[ex.name] || w > prRecords[ex.name].weight) {
            prRecords[ex.name] = { weight: w, reps: r, date: s.sessionDate };
          }
        }
      }
    }
  }
  const sortedPRs = Object.entries(prRecords).sort((a, b) => b[1].weight - a[1].weight).slice(0, 15);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <Metric label="总训练次数" value={totalSessions} color="text-cyan-brand" />
        <Metric label="累计训练容量" value={`${Math.round(totalVolume)}`} suffix="kg" color="text-mint-brand" />
        <Metric label="累计训练时长" value={Math.round(totalMinutes / 60)} suffix="小时" color="text-violet-brand" />
      </div>

      <section className="card">
        <p className="text-slate-200 font-bold mb-3">📈 每次训练总容量</p>
        <div className="flex items-end gap-1 h-56 px-2 border-l border-b border-ink-600">
          {chartData.map((d, i) => {
            const h = (d.volume / maxV) * 100;
            return (
              <div key={i} className="flex-1 flex flex-col items-center group" title={`${d.date} · ${d.name} · ${d.volume} kg`}>
                <div
                  className="w-full bg-gradient-to-t from-cyan-brand/40 to-mint-brand/80 rounded-t hover:from-cyan-brand hover:to-mint-brand transition"
                  style={{ height: `${h}%`, minHeight: 2 }}
                />
              </div>
            );
          })}
        </div>
        <p className="text-xs text-slate-500 mt-3 text-right">峰值 {maxV} kg</p>
      </section>

      <section className="card">
        <p className="text-slate-200 font-bold mb-3">🏆 动作 PR 追踪</p>
        {sortedPRs.length === 0 ? (
          <p className="text-slate-400 text-sm">还没有打卡记录,完成几次训练后会显示 PR</p>
        ) : (
          <ul className="space-y-2">
            {sortedPRs.map(([name, rec]) => (
              <li key={name} className="flex items-center justify-between text-sm rounded-lg px-3 py-2 bg-ink-900/50 border border-ink-600">
                <b className="text-cyan-brand">{name}</b>
                <div>
                  最大 <b className="text-mint-brand">{rec.weight}kg × {rec.reps}次</b>
                  <span className="text-slate-500 text-xs ml-3">{rec.date}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <p className="text-slate-200 font-bold mb-3">📋 训练历史</p>
        {sessions.slice(0, 20).map((s) => {
          let exs: any[] = [];
          try { exs = JSON.parse(s.exercisesData); } catch {}
          return (
            <details key={s.id} className="rounded px-3 py-2 mb-2 bg-ink-900/40 border border-ink-600/40">
              <summary className="cursor-pointer text-sm">
                {s.sessionDate} · {s.planName ?? "训练"} · <span className="text-mint-brand">{Math.round(s.totalVolume ?? 0)}kg</span> · {s.durationMinutes ?? 0} 分钟
              </summary>
              <div className="mt-2 space-y-1">
                {exs.map((ex, i) => {
                  const done = (ex.set_logs ?? []).filter((sl: any) => sl.done);
                  if (!done.length) return null;
                  const str = done.map((sl: any) => `${sl.actual_weight}kg×${sl.actual_reps}`).join(" | ");
                  return <div key={i} className="text-sm text-slate-300"><b>{ex.name}</b> · {str}</div>;
                })}
                {s.notes && <p className="text-xs text-slate-500 mt-2">备注:{s.notes}</p>}
              </div>
            </details>
          );
        })}
      </section>
    </div>
  );
}

function Metric({ label, value, suffix, color }: { label: string; value: any; suffix?: string; color: string }) {
  return (
    <div className="card text-center">
      <div className="text-[10px] tracking-widest text-slate-500">{label}</div>
      <div className={`font-display text-3xl mt-1 ${color}`}>
        {value}{suffix && <span className="text-sm text-slate-400 ml-1">{suffix}</span>}
      </div>
    </div>
  );
}
