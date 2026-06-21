// 训练会话/日程查询封装 — 对齐 database.py 的 list_sessions / get_today_session /
// get_schedules_by_date / _resolve_day_info 等
// 数据层已从 Prisma 换成手机本地 IndexedDB (lib/local-db)
import { findMany, findFirst } from "./local-db";
import { loadProfile, DEFAULT_USER_ID } from "./profile";
import { localTodayIso } from "./dates";

export async function listSessions(limit = 30) {
  const rows = await findMany("workoutSession", {
    where: { userId: DEFAULT_USER_ID, status: "finished" },
  });
  // 多键排序: sessionDate desc, id desc
  rows.sort((a, b) => {
    if (a.sessionDate !== b.sessionDate) return a.sessionDate < b.sessionDate ? 1 : -1;
    return b.id - a.id;
  });
  return rows.slice(0, limit);
}

export async function getTodaySession() {
  const today = localTodayIso();
  return findFirst("workoutSession", {
    where: { userId: DEFAULT_USER_ID, sessionDate: today, status: "in_progress" },
    orderBy: { id: "desc" },
  });
}

/** 把 schedule 行手动 join 上 plan (local-db 不做关系连接) */
async function attachPlans(schedules: any[]): Promise<any[]> {
  if (!schedules.length) return [];
  const plans = await findMany("workoutPlan");
  const byId = new Map(plans.map((p) => [p.id, p]));
  return schedules.map((s) => ({ ...s, plan: byId.get(s.planId) ?? null }));
}

export async function getSchedulesByDate(date: string) {
  const rows = await findMany("schedule", {
    where: { userId: DEFAULT_USER_ID, scheduleDate: date },
  });
  rows.sort((a, b) => String(a.scheduleTime ?? "").localeCompare(String(b.scheduleTime ?? "")));
  return attachPlans(rows);
}

export interface ResolvedDay {
  muscle_group: string;
  is_rest: boolean;
  is_period: boolean;
  exercises: any[];
}

/** 完整对齐 database.py 的 _resolve_day_info — 含 period_rest 处理 + 性别检查 */
export async function resolveDayInfo(schedule: {
  notes?: string | null;
  weekdayIndex?: number | null;
  plan: { planType: string; daysData: string };
}): Promise<ResolvedDay> {
  const notes = (schedule.notes ?? "").toLowerCase();
  if (notes === "period_rest") {
    const profile = await loadProfile();
    if (profile?.gender === "女") {
      return { muscle_group: "经期休息", is_rest: true, is_period: true, exercises: [] };
    }
  }
  let day: any = {};
  try {
    const days = JSON.parse(schedule.plan.daysData);
    if (schedule.plan.planType === "single") day = days.single ?? {};
    else {
      const widx = schedule.weekdayIndex ?? 0;
      day = days[String(widx)] ?? days[widx] ?? {};
    }
  } catch {}
  return {
    muscle_group: day.muscle_group ?? "未指定",
    is_rest: !!day.is_rest,
    is_period: false,
    exercises: day.exercises ?? [],
  };
}

/**
 * 同步版(给已传入 plan.daysData 的组件用)
 * @param gender 当前用户性别 — 仅当为 "女" 时才识别 period_rest 标记
 *               (对齐 database.py _resolve_day_info 的性别检查)
 */
export function resolveDayInfoSync(
  schedule: {
    notes?: string | null;
    weekdayIndex?: number | null;
    plan: { planType: string; daysData: string };
  },
  gender?: string | null
): ResolvedDay {
  const notes = (schedule.notes ?? "").toLowerCase();
  if (notes === "period_rest" && gender === "女") {
    return { muscle_group: "经期休息", is_rest: true, is_period: true, exercises: [] };
  }
  let day: any = {};
  try {
    const days = JSON.parse(schedule.plan.daysData);
    if (schedule.plan.planType === "single") day = days.single ?? {};
    else {
      const widx = schedule.weekdayIndex ?? 0;
      day = days[String(widx)] ?? days[widx] ?? {};
    }
  } catch {}
  return {
    muscle_group: day.muscle_group ?? "未指定",
    is_rest: !!day.is_rest,
    is_period: false,
    exercises: day.exercises ?? [],
  };
}
