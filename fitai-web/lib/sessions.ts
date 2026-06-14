// 训练会话/日程查询封装 — 对齐 database.py 的 list_sessions / get_today_session /
// get_schedules_by_date / _resolve_day_info 等
import { prisma, DEFAULT_USER_ID } from "./prisma";
import { loadProfile } from "./profile";
import { localTodayIso } from "./dates";

export async function listSessions(limit = 30) {
  return prisma.workoutSession.findMany({
    where: { userId: DEFAULT_USER_ID, status: "finished" },
    orderBy: [{ sessionDate: "desc" }, { id: "desc" }],
    take: limit,
  });
}

export async function getTodaySession() {
  const today = localTodayIso();
  return prisma.workoutSession.findFirst({
    where: { userId: DEFAULT_USER_ID, sessionDate: today, status: "in_progress" },
    orderBy: { id: "desc" },
  });
}

export async function getSchedulesByDate(date: string) {
  return prisma.schedule.findMany({
    where: { userId: DEFAULT_USER_ID, scheduleDate: date },
    include: { plan: true },
    orderBy: { scheduleTime: "asc" },
  });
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
