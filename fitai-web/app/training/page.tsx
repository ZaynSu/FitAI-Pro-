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
import { PeriodDecisionCard } from "@/components/period-decision";
import { toLocalIso, localTodayIso } from "@/lib/dates";
import { SaveForm } from "@/components/save-form";
import { Anatomy3D } from "@/components/anatomy3d";
import { computeSessionIntensity, computeWeeklyFrequency, fatigueColor, MUSCLE_LIST, type Muscle, RECOVERY_HOURS } from "@/lib/intensity";
import { getActiveStack } from "@/lib/supplements";
import { generateSessionReportAction } from "./actions";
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
  "📅 给我一份本周训练计划", "💪 胸肌训练计划", "🦵 腿部训练计划", "🔙 背部训练计划",
  "🏋️ 全身力量 3 天/周", "🔥 减脂有氧+力量计划", "🏠 只有哑铃怎么练？",
  "📈 怎么突破卧推瓶颈？", "🍚 增肌该怎么吃？", "❓ 解释渐进超负荷",
];
const TIME_OPTS = (() => {
  const out: string[] = [];
  for (let h = 5; h < 23; h++) for (const m of [0, 30]) out.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  return out;
})();

/** 功能说明卡 — 告诉用户这个 tab 是干嘛的、怎么用 */
function FeatureIntro({ title, points }: { title: string; points: string[] }) {
  return (
    <div className="rounded-xl border border-cyan-brand/25 bg-cyan-brand/5 p-3">
      <p className="text-cyan-brand font-bold text-sm">{title}</p>
      <ul className="mt-1.5 space-y-1">
        {points.map((p, i) => (
          <li key={i} className="text-slate-300 text-xs leading-relaxed flex gap-1.5">
            <span className="text-cyan-brand shrink-0">·</span>
            <span>{p}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function TrainingPage({ searchParams }: { searchParams: { edit?: string; ask?: string; calview?: string; calmonth?: string } }) {
  const profile = await loadProfile();
  const chatHistory = await loadChat("training", 100);
  const plans = await listPlans();
  const defaultTime = (await getSetting("default_workout_time", "18:00"))!;

  const today = new Date();
  const todayIso = toLocalIso(today);
  const weekdayIdx = (today.getDay() + 6) % 7;
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - weekdayIdx);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const weekStartIso = toLocalIso(weekStart);
  const weekEndIso = toLocalIso(weekEnd);
  const weekSchedules = await getSchedulesInRange(weekStartIso, weekEndIso);
  const todaySchedules = await getSchedulesByDate(todayIso);

  // 月历视图数据(calview=month 时用)
  const calView = searchParams.calview === "month" ? "month" : "week";
  const calMonth = /^\d{4}-\d{2}$/.test(searchParams.calmonth ?? "")
    ? searchParams.calmonth!
    : `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const [cmY, cmM] = calMonth.split("-").map(Number);
  const monthFirst = `${calMonth}-01`;
  const monthLastDay = new Date(cmY, cmM, 0).getDate();
  const monthLast = `${calMonth}-${String(monthLastDay).padStart(2, "0")}`;
  const monthSchedules = calView === "month" ? await getSchedulesInRange(monthFirst, monthLast) : [];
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
  const userStackList = await getActiveStack();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-cyan-brand to-violet-brand bg-clip-text text-transparent">
          🏋️ 力量训练
        </h1>
      </header>

      {/* 经期决策卡(顶部) — 仅女性用户 + 今日有 session 或 pending 训练 */}
      {profile?.gender === "女" && periodStatus && (todaySession || todaySchedules.some((s) => s.status === "pending")) && (
        <PeriodDecisionCard status={periodStatus} />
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
        defaultValue="today"
        items={[
          { value: "today", label: "🎯 今日训练" },
          { value: "cal", label: "📅 训练日历" },
          { value: "plans", label: "📋 计划库" },
          { value: "ai", label: "🤖 AI 教练" },
          { value: "report", label: "📊 训后总结" },
          { value: "advice", label: "💚 联动建议" },
          { value: "chart", label: "📈 进步曲线" },
        ]}
      >
        {{
          today: <TodayTab session={todaySession} schedules={todaySchedules} plans={plans} weekdayIdx={weekdayIdx} />,

          cal: <CalendarTab plans={plans} weekStart={weekStart} schedules={weekSchedules} defaultTime={defaultTime} profile={profile} calView={calView} calMonth={calMonth} monthSchedules={monthSchedules} cmY={cmY} cmM={cmM} monthLastDay={monthLastDay} />,

          plans: <PlansTab plans={plans} editId={searchParams.edit} />,

          ai: (
            <div className="space-y-4">
              <ChatBox
                module="training"
                initial={chatHistory as any}
                starters={PLAN_QS}
                placeholder="例如：我是新手，每周练3天，目标增肌"
                height={440}
                intro={{
                  title: "🤖 AI 私人教练 · 流式对话",
                  desc: "已自动记住你的档案 / PR / 在用补剂 / 伤病史，可问训练计划、动作要点、增肌减脂、突破瓶颈等任何问题。当回复里含完整训练计划时，下方会出现「保存为计划模板」按钮一键存进计划库。",
                }}
              />
              {parsedLatest && <AiPlanSaver aiText={lastAssistantText} userQuestion={lastUserQ} parsed={parsedLatest} />}
            </div>
          ),

          report: (
            <div className="space-y-4">
              <FeatureIntro
                title="📊 训后 AI 总结报告"
                points={[
                  "完成训练后来这里，点「生成 AI 总结」让 AI 教练分析本次强度、肌群充分度、下次建议",
                  "下方 3D 人体模型用颜色显示各肌群疲劳度（蓝→黄→红 = 0→10 级），可拖动旋转、悬停看明细",
                  "如果填了「补剂使用清单」，这里会顺带提醒训后该补什么",
                ]}
              />
              <ReportTab session={recentSessions[0]} userStackList={userStackList} />
            </div>
          ),

          advice: (
            <div className="space-y-4">
              <FeatureIntro
                title="💚 AI 联动建议"
                points={[
                  "基于你最近一次训练，给出伤病预警、辅助工具、营养补剂、渐进超负荷四类建议",
                  "若你填了「补剂使用清单」，营养建议会直接推你已买的品牌，不再推销新产品",
                ]}
              />
              <AdviceTab targetSession={targetSession} sessions={recentSessions} profile={profile} userStackList={userStackList} />
            </div>
          ),

          chart: <ChartTab sessions={recentSessions} />,
        }}
      </Tabs>
    </div>
  );
}

// ============ Tab 2: 计划模板库 ============
function PlansTab({ plans, editId }: { plans: any[]; editId?: string }) {
  const isNew = editId === "new";
  const editing = isNew ? null : plans.find((p) => String(p.id) === editId);

  if (editId) {
    let daysObj: any = {};
    try { daysObj = editing ? JSON.parse(editing.daysData) : {}; } catch {}
    return (
      <SaveForm action={isNew ? createManualPlanAction : updatePlanAction} successMsg={isNew ? "✅ 计划已创建" : "✅ 计划已更新"} className="card space-y-4">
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
          <Link href="/training?tab=plans" className="btn-ghost text-center">取消</Link>
        </div>
      </SaveForm>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-slate-300 font-bold">你的训练计划模板</p>
        <Link href="/training?tab=plans&edit=new" className="btn-primary">➕ 手动新建</Link>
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
                  {p.source === "AI" ? "🤖 AI" : "✏️ 手动"} · {typeDesc} · 创建于 {toLocalIso(p.createdAt)}
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/training?tab=plans&edit=${p.id}`} className="btn-ghost text-cyan-brand text-xs">✏️ 编辑</Link>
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

// ============ Tab 3: 训练日历(周列表 + 月历) ============
function CalendarTab({ plans, weekStart, schedules, defaultTime, profile, calView, calMonth, monthSchedules, cmY, cmM, monthLastDay }: any) {
  if (!plans.length) {
    return <div className="card text-amber-300">请先创建至少一个计划模板,再来日历安排训练</div>;
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const iso = toLocalIso(d);
    return { iso, label: WEEKDAY_NAMES[i], day: d, schedules: schedules.filter((s: any) => s.scheduleDate === iso) };
  });
  const weeklyPlans = plans.filter((p: any) => p.planType === "weekly");
  return (
    <div className="space-y-4">
      {/* 周/月视图切换 */}
      <div className="flex gap-1">
        <Link href="/training?tab=cal&calview=week" className={`px-4 py-2 rounded-lg text-sm ${calView === "week" ? "bg-cyan-brand/20 text-cyan-brand border border-cyan-brand/40" : "bg-ink-700/40 text-slate-300 border border-ink-600"}`}>📋 周列表</Link>
        <Link href={`/training?tab=cal&calview=month&calmonth=${calMonth}`} className={`px-4 py-2 rounded-lg text-sm ${calView === "month" ? "bg-cyan-brand/20 text-cyan-brand border border-cyan-brand/40" : "bg-ink-700/40 text-slate-300 border border-ink-600"}`}>🗓️ 月历</Link>
      </div>

      {calView === "month" && (
        <MonthView calMonth={calMonth} cmY={cmY} cmM={cmM} monthLastDay={monthLastDay} monthSchedules={monthSchedules} profile={profile} />
      )}

      {/* 顶部:默认时间 + 一键安排 */}
      <div className="card">
        <div className="grid md:grid-cols-3 gap-4 items-end">
          <SaveForm action={setDefaultTimeAction} successMsg="✅ 默认时间已保存">
            <label>
              <span className="label">⏰ 默认训练时间</span>
              <select className="input" name="time" defaultValue={defaultTime}>
                {TIME_OPTS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <button className="btn-ghost text-xs mt-2">保存为默认</button>
          </SaveForm>
          <div className="text-slate-400 text-xs">一键安排时使用 <b className="text-cyan-brand">{defaultTime}</b> 作为训练时间</div>
          <details>
            <summary className="btn-primary cursor-pointer text-center">📅 一键安排本周/多周</summary>
            <SaveForm action={batchScheduleAction} successMsg="✅ 一键安排完成" className="mt-3 space-y-2">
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
                  <input className="input" type="date" name="startDate" defaultValue={toLocalIso(weekStart)} required />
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
            </SaveForm>
          </details>
        </div>
      </div>

      {/* 周列表(仅周视图) */}
      {calView === "week" && days.map((d: any) => (
        <div key={d.iso} className="card">
          <p className={`font-bold text-base ${d.iso === localTodayIso() ? "text-cyan-brand" : "text-slate-300"}`}>
            {d.label} · {toLocalIso(d.day).slice(5)}{d.iso === localTodayIso() ? " · 今天" : ""}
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
      <SaveForm action={quickScheduleAction} successMsg="✅ 已安排" resetOnSuccess className="card grid md:grid-cols-12 gap-2 items-end">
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
      </SaveForm>
    </div>
  );
}

// ============ 月历视图(纯展示,安排仍用下方表单) ============
function MonthView({ calMonth, cmY, cmM, monthLastDay, monthSchedules, profile }: any) {
  // 按日期聚合
  const byDate: Record<string, any[]> = {};
  for (const s of monthSchedules) {
    (byDate[s.scheduleDate] ??= []).push(s);
  }
  // 月首是周几(周一=0)
  const firstWeekday = (new Date(cmY, cmM - 1, 1).getDay() + 6) % 7;
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= monthLastDay; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  // 上/下月
  const prevM = cmM === 1 ? `${cmY - 1}-12` : `${cmY}-${String(cmM - 1).padStart(2, "0")}`;
  const nextM = cmM === 12 ? `${cmY + 1}-01` : `${cmY}-${String(cmM + 1).padStart(2, "0")}`;
  const todayIso = localTodayIso();

  const eventLabel = (s: any) => {
    let di: any = {};
    try { di = JSON.parse(s.plan.daysData); } catch {}
    const day = s.plan.planType === "weekly" ? (di[String(s.weekdayIndex ?? 0)] ?? {}) : (di.single ?? {});
    const isPeriod = (s.notes ?? "").toLowerCase() === "period_rest" && profile?.gender === "女";
    if (isPeriod) return { txt: "🌸 经期", cls: "text-pink-300 bg-pink-400/10" };
    if (day.is_rest) return { txt: "💤 休息", cls: "text-slate-400 bg-slate-500/10" };
    const tag = { pending: "⏰", completed: "✅", skipped: "❌" }[(s.status ?? "pending") as "pending"];
    return { txt: `${tag}${(day.muscle_group ?? "训练").slice(0, 4)}`, cls: "text-cyan-brand bg-cyan-brand/10" };
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <Link href={`/training?tab=cal&calview=month&calmonth=${prevM}`} className="btn-ghost text-sm px-3 py-1">← 上月</Link>
        <span className="font-display text-lg text-cyan-brand">{cmY} 年 {cmM} 月</span>
        <Link href={`/training?tab=cal&calview=month&calmonth=${nextM}`} className="btn-ghost text-sm px-3 py-1">下月 →</Link>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-500 mb-1">
        {WEEKDAY_NAMES.map((w) => <div key={w}>{w.slice(1)}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <div key={i} className="aspect-square" />;
          const iso = `${calMonth}-${String(d).padStart(2, "0")}`;
          const evs = byDate[iso] ?? [];
          const isToday = iso === todayIso;
          return (
            <div key={i} className={`aspect-square rounded border p-1 overflow-hidden ${isToday ? "border-cyan-brand bg-cyan-brand/5" : "border-ink-600/40"}`}>
              <div className={`text-[11px] ${isToday ? "text-cyan-brand font-bold" : "text-slate-400"}`}>{d}</div>
              <div className="space-y-0.5 mt-0.5">
                {evs.slice(0, 2).map((s: any) => {
                  const e = eventLabel(s);
                  return <div key={s.id} className={`text-[9px] leading-tight rounded px-0.5 truncate ${e.cls}`} title={`${s.scheduleTime} ${s.plan.planName}`}>{e.txt}</div>;
                })}
                {evs.length > 2 && <div className="text-[9px] text-slate-500">+{evs.length - 2}</div>}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-slate-500 mt-3">📌 月历仅展示,安排训练请用下方「单日安排」或顶部「一键安排」。</p>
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
function AdviceTab({ targetSession, sessions, profile, userStackList }: any) {
  if (!targetSession) {
    return <div className="card text-slate-400 text-sm">还没有完成的训练。完成一次训练后会自动在这里显示个性化建议</div>;
  }
  let exData: any[] = [];
  try { exData = JSON.parse(targetSession.exercisesData ?? "[]"); } catch { exData = []; }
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

      {/* 营养与补剂建议 — 若用户填了清单,直接推自己的 */}
      <section>
        <p className="text-slate-200 font-bold">💊 营养与补剂建议</p>
        {nutrition.post_workout.map((t, i) => <p key={i} className="text-slate-300 text-sm">· {t}</p>)}
        {userStackList && userStackList.length > 0 ? (
          <>
            <p className="text-slate-300 font-bold mt-2 text-sm">基于你的在用补剂:</p>
            {userStackList.map((s: any) => {
              const matched = nutrition.supplements.find((n) => s.category === n.category || (n.category && s.productName.includes(n.category)));
              const tagMap: Record<string, string> = { recommend: "✅", placebo: "⚠️", mismatch: "❌" };
              return (
                <div key={s.id} className="rounded-lg px-3 py-2 my-1 bg-mint-brand/5 border border-mint-brand/30">
                  <p className="text-mint-brand font-bold text-sm">
                    {tagMap[s.aiTag ?? ""] ?? "💊"} {s.productName} {s.brand && <span className="text-xs text-slate-400">({s.brand})</span>}
                  </p>
                  <p className="text-slate-300 text-xs mt-1">
                    {matched ? `今天训练建议: ${matched.reason}` : "继续按你的计划服用"}
                    {s.dosage && ` · 剂量 ${s.dosage}`}
                  </p>
                </div>
              );
            })}
            <p className="text-slate-400 text-xs mt-2">→ 改清单去「补剂推荐 → 个性化推荐」</p>
          </>
        ) : (
          <>
            <p className="text-slate-300 font-bold mt-2 text-sm">推荐补剂:</p>
            {nutrition.supplements.map((s, i) => (
              <div key={i} className="rounded-lg px-3 py-2 my-1 bg-ink-900/50 border border-ink-600">
                <p className="text-mint-brand font-bold text-sm">{s.priority === "core" ? "🔴 核心" : "🟡 可选"} {s.category}</p>
                <p className="text-slate-300 text-xs">{s.reason}</p>
              </div>
            ))}
            <p className="text-slate-400 text-xs mt-2">→ 填了「我的补剂使用清单」后这里会直接推你的品牌</p>
          </>
        )}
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

// ============ Tab 训后总结 (NEW) ============
function ReportTab({ session, userStackList }: { session: any; userStackList: any[] }) {
  if (!session) {
    return <div className="card text-slate-400 text-sm">还没有完成的训练。完成一次训练后会自动在这里显示 AI 总结报告。</div>;
  }
  let exData: any[] = [];
  try { exData = JSON.parse(session.exercisesData); } catch {}
  const sets = exData.flatMap((ex: any) =>
    (ex.set_logs ?? []).filter((sl: any) => sl.done).map((sl: any) => ({
      exerciseName: ex.name,
      weightKg: Number(sl.actual_weight) || 0,
      reps: Number(sl.actual_reps) || 0,
    }))
  );
  const intensity = computeSessionIntensity(sets);
  const fatigueMap: Partial<Record<Muscle, number>> = {};
  for (const m of intensity.muscleStats) fatigueMap[m.muscle] = m.fatigueLevel;

  let report: { summary?: string; fatigueMap?: any } | null = null;
  if (session.aiReport) {
    try { report = JSON.parse(session.aiReport); } catch {}
  }

  return (
    <div className="space-y-4">
      <header className="card">
        <div className="card-title mb-2">📊 最近一次训练 · {session.sessionDate}</div>
        <div className="text-cyan-brand font-bold">{session.planName ?? "训练"}</div>
        <div className="text-slate-400 text-xs mt-1">
          目标:{session.targetMuscle ?? "—"} · 总容量 {Math.round(session.totalVolume ?? 0)} kg·rep · 时长 {session.durationMinutes ?? 0} 分钟 · 负荷 {intensity.loadGrade}
        </div>
      </header>

      {/* AI 报告 */}
      <section className="card border-mint-brand/30">
        <div className="card-title">🤖 AI 教练总结报告</div>
        {report?.summary ? (
          <>
            <pre className="whitespace-pre-wrap text-slate-200 text-sm leading-relaxed mt-2">{report.summary}</pre>
            <SaveForm action={generateSessionReportAction} successMsg="✅ 已重新生成" className="mt-3">
              <input type="hidden" name="sessionId" value={session.id} />
              <button className="btn-ghost text-xs">🔄 重新生成</button>
            </SaveForm>
          </>
        ) : (
          <div className="mt-2">
            <p className="text-slate-400 text-sm mb-3">让 AI 教练分析本次训练的强度、肌群充分度、薄弱环节和下次建议。</p>
            <SaveForm action={generateSessionReportAction} successMsg="✅ 报告已生成">
              <input type="hidden" name="sessionId" value={session.id} />
              <button className="btn-primary w-full">✨ 生成 AI 教练总结</button>
            </SaveForm>
          </div>
        )}
      </section>

      {/* 3D 解剖图 — 疲劳着色 */}
      <section className="card p-0 overflow-hidden">
        <div className="px-4 pt-4">
          <div className="card-title">🧬 各肌群激活与疲劳</div>
          <p className="text-xs text-slate-500 mt-1">
            {intensity.muscleStats.length === 0
              ? "本次没有已完成(打勾)的工作组,肌肉显示为灰色。打卡时勾选完成的组才会着色。"
              : "拖动旋转 · 鼠标悬停查看明细 · 0-10 级颜色对应疲劳度"}
          </p>
        </div>
        <Anatomy3D fatigue={fatigueMap} />
      </section>

      {/* 肌群明细 */}
      {intensity.muscleStats.length > 0 && (
      <section className="card">
        <div className="card-title mb-2">肌群明细</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          {intensity.muscleStats.map((m) => (
            <div key={m.muscle} className="rounded p-2 border" style={{ borderColor: fatigueColor(m.fatigueLevel) }}>
              <div style={{ color: fatigueColor(m.fatigueLevel) }} className="font-bold">{m.muscle}</div>
              <div className="text-slate-300">{m.workingSets} 组 / {Math.round(m.volume)} kg·rep</div>
              <div className="text-slate-500">疲劳 {m.fatigueLevel}/10 · 恢复 {m.recoveryHours}h</div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* 当前在用补剂回顾 */}
      {userStackList.length > 0 && (
        <section className="card">
          <div className="card-title mb-2">💊 训后建议补剂(基于你的清单)</div>
          <ul className="text-sm space-y-1">
            {userStackList.map((s: any) => (
              <li key={s.id} className="px-3 py-1.5 rounded bg-ink-900/50 border border-ink-600">
                {s.productName} {s.brand && <span className="text-slate-500 text-xs">({s.brand})</span>} {s.dosage && <span className="text-slate-400 text-xs">· {s.dosage}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// ============ Tab 6: 进步曲线 + PR + 历史 + 强度模型 ============
function ChartTab({ sessions }: { sessions: any[] }) {
  if (!sessions.length) {
    return <div className="card text-slate-400 text-sm">还没有训练记录。完成至少一次训练后会显示进步曲线</div>;
  }
  const totalSessions = sessions.length;
  const totalVolume = sessions.reduce((a, s) => a + (s.totalVolume ?? 0), 0);
  const totalMinutes = sessions.reduce((a, s) => a + (s.durationMinutes ?? 0), 0);

  // 本周肌群频率(容量×强度×频率 — 频率维度)
  const weeklyFreq = computeWeeklyFrequency(sessions, 7);
  const trainedMuscles = MUSCLE_LIST.filter((m) => weeklyFreq[m] > 0);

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

      {/* 强度模型: 容量×强度×频率 - 本周肌群频率 + 恢复时间预测 */}
      {trainedMuscles.length > 0 && (
        <section className="card">
          <div className="card-title mb-2">⚡ 力量训练强度模型(容量 × 强度 × 频率)</div>
          <p className="text-xs text-slate-500 mb-3">基于过去 7 天每肌群训练频次,推算下一次最早可训练时间</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {trainedMuscles.map((m) => {
              const freq = weeklyFreq[m];
              const recHrs = RECOVERY_HOURS[m];
              const overTrain = freq > Math.floor(168 / recHrs);
              return (
                <div key={m} className="rounded p-2 border border-ink-600 bg-ink-900/40">
                  <div className={`font-bold ${overTrain ? "text-rose-brand" : "text-cyan-brand"}`}>{m}</div>
                  <div className="text-slate-300">本周 {freq} 次 · 恢复 ~{recHrs}h</div>
                  <div className={overTrain ? "text-rose-brand" : "text-mint-brand"}>
                    {overTrain ? "⚠️ 可能过载" : "✅ 频率合理"}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
