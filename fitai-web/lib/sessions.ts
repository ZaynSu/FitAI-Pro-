// 训练会话查询封装 — 对齐 database.py 的 list_sessions / get_today_session
import { prisma, DEFAULT_USER_ID } from "./prisma";

export async function listSessions(limit = 30) {
  return prisma.workoutSession.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { sessionDate: "desc" },
    take: limit,
  });
}

export async function getTodaySession() {
  const today = new Date().toISOString().slice(0, 10);
  return prisma.workoutSession.findFirst({
    where: { userId: DEFAULT_USER_ID, sessionDate: today, status: "in_progress" },
    orderBy: { createdAt: "desc" },
  });
}

export async function getSchedulesByDate(date: string) {
  return prisma.schedule.findMany({
    where: { userId: DEFAULT_USER_ID, scheduleDate: date },
    include: { plan: true },
    orderBy: { scheduleTime: "asc" },
  });
}

/** 把 schedule + plan.daysData 解析出当天该训练的 day_info (muscle_group / exercises / is_rest) */
export function resolveDayInfo(schedule: { weekdayIndex: number | null; plan: { planType: string; daysData: string } }) {
  try {
    const days = JSON.parse(schedule.plan.daysData);
    if (schedule.plan.planType === "single") {
      return days.single ?? days[0] ?? { muscle_group: "训练", is_rest: false, exercises: [] };
    }
    const idx = schedule.weekdayIndex ?? new Date().getDay();
    return days[String(idx)] ?? days[idx] ?? { muscle_group: "训练", is_rest: false, exercises: [] };
  } catch {
    return { muscle_group: "训练", is_rest: false, exercises: [] };
  }
}
