// 力量训练 — 复刻 pages/4_力量训练.py
// 6 tab: AI 计划 / 计划库 / 日历 / 今日训练 / AI 联动建议 / 进步曲线
import Link from "next/link";
import { loadProfile } from "@/lib/profile";
import { loadChat } from "@/lib/chat";
import { listPlans, getSchedulesInRange } from "@/lib/plans";
import { listSessions, getTodaySession, resolveDayInfo } from "@/lib/sessions";
import { Tabs } from "@/components/tabs";
import { ChatBox } from "@/components/chat-box";
import {
  savePlanFromTextAction, deletePlanAction, renamePlanAction,
  scheduleAction, deleteScheduleAction,
  startSessionFromScheduleAction, startEmptySessionAction,
  updateSetAction, finishSessionAction, deleteSessionAction,
} from "./actions";

export const dynamic = "force-dynamic";
const WEEKDAY_NAMES = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const PLAN_QS = [
  "给我一个本周训练计划", "胸肌训练计划", "背部训练计划", "腿部训练计划",
  "全身力量3天/周", "减脂有氧+力量计划", "只有哑铃怎么练?", "解释渐进超负荷",
];

export default async function TrainingPage() {
  const profile = await loadProfile();
  const chatHistory = await loadChat("training", 100);
  const plans = await listPlans();
  const today = new Date();
  const weekdayIdx = (today.getDay() + 6) % 7;
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - weekdayIdx);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const weekStartIso = weekStart.toISOString().slice(0, 10);
  const weekEndIso = weekEnd.toISOString().slice(0, 10);
  const schedules = await getSchedulesInRange(weekStartIso, weekEndIso);

  const todaySession = await getTodaySession();
  const recentSessions = await listSessions(20);

  // 进度数据
  const progressData = recentSessions
    .filter((s) => s.status === "finished")
    .slice(0, 30)
    .reverse()
    .map((s) => ({ date: s.sessionDate, volume: Math.round(s.totalVolume ?? 0) }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-cyan-brand to-mint-brand bg-clip-text text-transparent">
          🏋️ 力量训练
        </h1>
        <p className="text-slate-400 text-sm mt-2">AI 生成计划 → 安排到日历 → 打卡记录 → 看进步曲线</p>
      </header>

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
          ai: <AiPlanTab history={chatHistory as any} />,
          plans: <PlansTab plans={plans} />,
          cal: <CalendarTab schedules={schedules as any} weekStart={weekStart} plans={plans} />,
          today: <TodayTab session={todaySession as any} schedules={schedules as any} />,
          advice: <AdviceTab recentSessions={recentSessions as any} />,
          chart: <ChartTab data={progressData} />,
        }}
      </Tabs>
    </div>
  );
}

// ============ Tab 1: AI 训练计划 ============
function AiPlanTab({ history }: { history: any[] }) {
  const lastAssistant = [...history].reverse().find((m) => m.role === "assistant");
  return (
    <div className="space-y-4">
      <ChatBox
        module="training"
        initial={history}
        starters={PLAN_QS}
        placeholder="例如:给我一个一周的胸背腿循环计划..."
        height={420}
      />

      {lastAssistant && (
        <form action={savePlanFromTextAction} className="card space-y-3 border-mint-brand/30">
          <p className="text-mint-brand font-bold">💾 把最新 AI 计划保存到模板库</p>
          <label className="block">
            <span className="label">计划名称</span>
            <input className="input" name="planName" defaultValue={`AI计划 ${new Date().toISOString().slice(0, 10)}`} />
          </label>
          <textarea name="aiText" className="input" rows={6} defaultValue={lastAssistant.content.slice(0, 4000)} />
          <button className="btn-primary">保存为模板</button>
        </form>
      )}
    </div>
  );
}

// ============ Tab 2: 计划模板库 ============
function PlansTab({ plans }: { plans: any[] }) {
  if (!plans.length) {
    return <div className="card text-slate-400 text-sm text-center">还没有计划。在「AI 训练计划」生成并保存。</div>;
  }
  return (
    <div className="space-y-3">
      {plans.map((p) => {
        let days: Record<string, any> = {};
        try { days = JSON.parse(p.daysData); } catch {}
        const dayList = Object.entries(days);
        return (
          <div key={p.id} className="card">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-display text-lg text-cyan-brand">{p.planName}</div>
                <div className="text-xs text-slate-500">
                  {p.planType === "weekly" ? "周计划" : "单日计划"} · {p.source} · 创建 {p.createdAt.toISOString().slice(0, 10)}
                </div>
              </div>
              <div className="flex gap-2">
                <form action={deletePlanAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <button className="text-rose-brand/80 text-xs">删除</button>
                </form>
              </div>
            </div>
            <details className="mt-3">
              <summary className="text-cyan-brand text-sm cursor-pointer">查看动作列表</summary>
              <div className="mt-2 space-y-3 text-sm">
                {p.planType === "weekly"
                  ? dayList.sort((a, b) => Number(a[0]) - Number(b[0])).map(([k, day]) => (
                      <div key={k}>
                        <div className="text-mint-brand">{WEEKDAY_NAMES[Number(k)] ?? k} {day.is_rest ? "(休息)" : `· ${day.muscle_group}`}</div>
                        <ul className="ml-4 text-slate-300">
                          {(day.exercises ?? []).map((ex: any, i: number) => (
                            <li key={i}>{ex.name}:{ex.sets}组 × {ex.reps}</li>
                          ))}
                        </ul>
                      </div>
                    ))
                  : (
                    <ul className="text-slate-300">
                      {(days.single?.exercises ?? []).map((ex: any, i: number) => (
                        <li key={i}>{ex.name}:{ex.sets}组 × {ex.reps}</li>
                      ))}
                    </ul>
                  )}
              </div>
            </details>
          </div>
        );
      })}
    </div>
  );
}

// ============ Tab 3: 训练日历 ============
function CalendarTab({ schedules, weekStart, plans }: { schedules: any[]; weekStart: Date; plans: any[] }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    return {
      iso,
      label: WEEKDAY_NAMES[i],
      schedules: schedules.filter((s) => s.scheduleDate === iso),
    };
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => (
          <div key={d.iso} className="card text-center min-h-32">
            <div className="text-xs text-slate-500">{d.label}</div>
            <div className="text-cyan-brand text-sm">{d.iso.slice(5)}</div>
            <div className="mt-2 space-y-1">
              {d.schedules.length === 0 ? (
                <div className="text-xs text-slate-600">—</div>
              ) : d.schedules.map((s) => (
                <div key={s.id} className="text-xs text-mint-brand">
                  {s.scheduleTime} · {s.plan.planName}
                  <form action={deleteScheduleAction} className="inline">
                    <input type="hidden" name="id" value={s.id} />
                    <button className="text-rose-brand ml-1">×</button>
                  </form>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <form action={scheduleAction} className="card grid md:grid-cols-12 gap-2 items-end">
        <label className="md:col-span-4">
          <span className="label">选择计划</span>
          <select name="planId" className="input" required>
            <option value="">—</option>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.planName}</option>)}
          </select>
        </label>
        <label className="md:col-span-3">
          <span className="label">日期</span>
          <input type="date" className="input" name="scheduleDate" required />
        </label>
        <label className="md:col-span-2">
          <span className="label">时间</span>
          <input type="time" className="input" name="scheduleTime" defaultValue="18:00" />
        </label>
        <label className="md:col-span-2">
          <span className="label">周几(可选)</span>
          <select className="input" name="weekdayIndex" defaultValue="">
            <option value="">—</option>
            {WEEKDAY_NAMES.map((w, i) => <option key={i} value={i}>{w}</option>)}
          </select>
        </label>
        <button className="btn-primary md:col-span-1">安排</button>
      </form>
    </div>
  );
}

// ============ Tab 4: 今日训练 ============
function TodayTab({ session, schedules }: { session: any; schedules: any[] }) {
  if (session) {
    const exercises = JSON.parse(session.exercisesData ?? "[]");
    const totalSets = exercises.reduce((acc: number, e: any) => acc + (e.set_logs?.length ?? 0), 0);
    const doneSets = exercises.reduce((acc: number, e: any) => acc + (e.set_logs?.filter((s: any) => s.done).length ?? 0), 0);
    return (
      <div className="space-y-4">
        <div className="card border-cyan-brand/40">
          <div className="text-xs text-slate-500">PROGRESS</div>
          <h2 className="font-display text-2xl text-cyan-brand">{session.planName ?? "自由训练"}</h2>
          <div className="text-slate-300 text-sm mt-1">
            目标:{session.targetMuscle ?? "—"} · 进度 {doneSets}/{totalSets} 组
          </div>

          <div className="mt-4 space-y-3">
            {exercises.map((ex: any, ei: number) => (
              <div key={ei} className="rounded-lg p-3 bg-ink-900/50 border border-ink-600">
                <div className="font-bold text-slate-100">{ei + 1}. {ex.name}</div>
                <div className="text-xs text-slate-500 mb-2">目标:{ex.sets} 组 × {ex.reps}</div>
                <div className="space-y-1">
                  {(ex.set_logs ?? []).map((sl: any, si: number) => (
                    <form key={si} action={updateSetAction} className="flex items-center gap-2 text-sm">
                      <input type="hidden" name="sessionId" value={session.id} />
                      <input type="hidden" name="exIdx" value={ei} />
                      <input type="hidden" name="setIdx" value={si} />
                      <span className="w-8 text-slate-500">{si + 1}组</span>
                      <input className="input w-24" name="weight" defaultValue={sl.weight} placeholder="kg" />
                      <input className="input w-20" name="reps" defaultValue={sl.reps} placeholder="次" />
                      <button className={`text-xs px-3 py-1 rounded border ${sl.done ? "bg-mint-brand/20 border-mint-brand/60 text-mint-brand" : "border-ink-600 text-slate-400"}`}>
                        {sl.done ? "✓ 完成" : "记录"}
                      </button>
                    </form>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form action={finishSessionAction} className="mt-4 flex gap-2 items-end">
            <input type="hidden" name="id" value={session.id} />
            <label>
              <span className="label">用时(分钟)</span>
              <input type="number" className="input w-24" name="duration" defaultValue={45} />
            </label>
            <button className="btn-primary">✅ 结束训练</button>
          </form>
        </div>
      </div>
    );
  }

  const pendingTodaySch = schedules.find((s) => s.scheduleDate === new Date().toISOString().slice(0, 10) && s.status === "pending");
  if (pendingTodaySch) {
    const dayInfo = resolveDayInfo(pendingTodaySch);
    if (dayInfo.is_rest) {
      return <div className="card text-slate-300">💤 今日休息日</div>;
    }
    return (
      <form action={startSessionFromScheduleAction} className="card">
        <div className="text-cyan-brand font-bold">{pendingTodaySch.plan.planName} · {dayInfo.muscle_group}</div>
        <div className="text-xs text-slate-500 mt-1">{dayInfo.exercises.length} 个动作</div>
        <input type="hidden" name="planId" value={pendingTodaySch.plan.id} />
        <input type="hidden" name="planName" value={pendingTodaySch.plan.planName} />
        <input type="hidden" name="targetMuscle" value={dayInfo.muscle_group} />
        <input type="hidden" name="exercises" value={JSON.stringify(dayInfo.exercises)} />
        <input type="hidden" name="scheduleId" value={pendingTodaySch.id} />
        <ul className="my-3 space-y-1 text-slate-300 text-sm">
          {dayInfo.exercises.map((ex: any, i: number) => <li key={i}>{i + 1}. {ex.name}:{ex.sets}组 × {ex.reps}</li>)}
        </ul>
        <button className="btn-primary">➜ 开始训练</button>
      </form>
    );
  }

  return (
    <form action={startEmptySessionAction} className="card text-center">
      <p className="text-slate-300 mb-3">今天没有安排训练。</p>
      <button className="btn-primary">+ 开始自由训练</button>
    </form>
  );
}

// ============ Tab 5: AI 联动建议 ============
function AdviceTab({ recentSessions }: { recentSessions: any[] }) {
  const last5 = recentSessions.slice(0, 5);
  const totalVolumeRecent = last5.reduce((a, s) => a + (s.totalVolume ?? 0), 0);
  const musclesRecent = Array.from(new Set(last5.map((s) => s.targetMuscle).filter(Boolean))) as string[];
  return (
    <div className="space-y-4">
      <div className="card">
        <div className="card-title mb-2">最近 5 次训练概览</div>
        <div className="text-slate-300 text-sm">总容量 {Math.round(totalVolumeRecent)} kg·rep</div>
        <div className="text-slate-300 text-sm mt-1">涉及部位:{musclesRecent.join(", ") || "—"}</div>
      </div>

      <ChatBox
        module="training"
        initial={[]}
        starters={[
          "看我最近的训练,建议下次怎么练?",
          "我的训练量够吗?",
          "怎么安排接下来一周的训练?",
        ]}
        placeholder="向 AI 教练咨询基于我训练数据的建议..."
        height={300}
      />
    </div>
  );
}

// ============ Tab 6: 进步曲线 ============
function ChartTab({ data }: { data: { date: string; volume: number }[] }) {
  if (!data.length) {
    return <div className="card text-slate-400 text-sm text-center">还没有完成的训练。完成训练后这里会显示进步曲线。</div>;
  }
  const maxV = Math.max(...data.map((d) => d.volume), 1);
  return (
    <div className="card">
      <div className="card-title mb-3">📈 训练量趋势 (最近 {data.length} 次)</div>
      <div className="flex items-end gap-1 h-56 px-2 border-l border-b border-ink-600 mt-2">
        {data.map((d, i) => {
          const h = (d.volume / maxV) * 100;
          return (
            <div key={i} className="flex-1 flex flex-col items-center group">
              <div
                className="w-full bg-gradient-to-t from-cyan-brand/40 to-mint-brand/80 rounded-t hover:from-cyan-brand hover:to-mint-brand transition"
                style={{ height: `${h}%`, minHeight: 2 }}
                title={`${d.date}: ${d.volume} kg·rep`}
              />
              {i % Math.ceil(data.length / 8) === 0 && (
                <div className="text-[9px] text-slate-500 mt-1 -rotate-45 origin-top-left whitespace-nowrap">{d.date.slice(5)}</div>
              )}
            </div>
          );
        })}
      </div>
      <div className="text-xs text-slate-500 mt-6 text-right">峰值 {maxV} kg·rep</div>
    </div>
  );
}
