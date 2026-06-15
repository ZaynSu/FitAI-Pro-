// 训练计划/日程/会话 DB 操作 — 对齐 database.py
import { prisma, DEFAULT_USER_ID } from "./prisma";
import { resolveDayInfoSync } from "./sessions";
import { localTodayIso, toLocalIso } from "./dates";
import type { ParsedPlan } from "./plan-parser";

// ===== 计划 =====
export async function savePlan(args: {
  planName: string; description?: string; planType: string;
  daysData: any; source?: string;
}) {
  return prisma.workoutPlan.create({
    data: {
      userId: DEFAULT_USER_ID,
      planName: args.planName,
      description: args.description ?? null,
      planType: args.planType,
      daysData: typeof args.daysData === "string" ? args.daysData : JSON.stringify(args.daysData),
      source: args.source ?? "AI",
    },
  });
}

/** 从 ParsedPlan 直接保存 */
export async function savePlanFromParsed(args: {
  planName: string; description?: string; parsed: ParsedPlan; source?: string;
}) {
  return savePlan({
    planName: args.planName,
    description: args.description,
    planType: args.parsed.plan_type,
    daysData: args.parsed.days_data,
    source: args.source,
  });
}

export async function listPlans() {
  return prisma.workoutPlan.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPlan(id: number) {
  return prisma.workoutPlan.findUnique({ where: { id } });
}

export async function updatePlan(id: number, args: {
  planName?: string; description?: string; planType?: string; daysData?: any;
}) {
  return prisma.workoutPlan.update({
    where: { id },
    data: {
      planName: args.planName,
      description: args.description,
      planType: args.planType,
      daysData: args.daysData ? (typeof args.daysData === "string" ? args.daysData : JSON.stringify(args.daysData)) : undefined,
    },
  });
}

export async function deletePlan(id: number) {
  // 关联 schedule 会因 onDelete: Cascade 自动清除
  return prisma.workoutPlan.delete({ where: { id } });
}

// ===== 日程 =====
export async function addSchedule(args: {
  planId: number; scheduleDate: string; scheduleTime: string; weekdayIndex?: number | null; notes?: string;
}) {
  return prisma.schedule.create({
    data: {
      userId: DEFAULT_USER_ID,
      planId: args.planId,
      scheduleDate: args.scheduleDate,
      scheduleTime: args.scheduleTime,
      weekdayIndex: args.weekdayIndex ?? null,
      notes: args.notes ?? null,
    },
  });
}

export async function getSchedulesInRange(startDate: string, endDate: string) {
  return prisma.schedule.findMany({
    where: { userId: DEFAULT_USER_ID, scheduleDate: { gte: startDate, lte: endDate } },
    include: { plan: true },
    orderBy: [{ scheduleDate: "asc" }, { scheduleTime: "asc" }],
  });
}

export async function deleteSchedule(id: number) {
  // 同步删掉当天 in_progress session
  const sch = await prisma.schedule.findUnique({ where: { id } });
  if (sch && sch.scheduleDate === localTodayIso()) {
    await prisma.workoutSession.deleteMany({
      where: { userId: DEFAULT_USER_ID, sessionDate: sch.scheduleDate, status: "in_progress" },
    });
  }
  return prisma.schedule.delete({ where: { id } });
}

export async function updateScheduleStatus(id: number, status: string) {
  return prisma.schedule.update({ where: { id }, data: { status } });
}

export async function updateScheduleTime(id: number, time: string) {
  return prisma.schedule.update({ where: { id }, data: { scheduleTime: time, notifyStatus: "none" } });
}

export async function markScheduleNotified(id: number) {
  return prisma.schedule.update({ where: { id }, data: { notifyStatus: "notified" } });
}

/** get_due_schedules — 今天接近/到点(提前 30 分钟内)且还没处理的待训练 */
export async function getDueSchedules() {
  const today = localTodayIso();
  // 提前 30 分钟就开始提醒("接近"训练时间)
  const d = new Date(Date.now() + 30 * 60000);
  const cutoff = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return prisma.schedule.findMany({
    where: {
      userId: DEFAULT_USER_ID,
      scheduleDate: today,
      scheduleTime: { lte: cutoff },
      status: "pending",
      notifyStatus: "none",
    },
    include: { plan: true },
    orderBy: { scheduleTime: "asc" },
  });
}

const MUSCLE_PARTS = ["胸", "背", "腿", "肩", "臂", "二头", "三头", "腹", "核心", "臀", "全身"];
function muscleOverlap(m1: string, m2: string): boolean {
  if (!m1 || !m2) return false;
  const p1 = new Set<string>();
  const p2 = new Set<string>();
  for (const kw of MUSCLE_PARTS) {
    if (m1.includes(kw)) p1.add(kw);
    if (m2.includes(kw)) p2.add(kw);
  }
  for (const x of p1) if (p2.has(x)) return true;
  return false;
}

/** check_adjacent_muscle — 检查前一天和后一天是否同肌群冲突 */
export async function checkAdjacentMuscle(scheduleDate: string, muscleGroup: string): Promise<Array<{ date: string; muscle: string; planName: string }>> {
  if (!muscleGroup || ["休息", "未指定", ""].includes(muscleGroup)) return [];
  const MS_DAY = 86400000;
  const d = new Date(scheduleDate + "T00:00:00Z").getTime();
  const prev = toLocalIso(new Date(d - MS_DAY));
  const next = toLocalIso(new Date(d + MS_DAY));
  const out: Array<{ date: string; muscle: string; planName: string }> = [];
  for (const chk of [prev, next]) {
    const list = await prisma.schedule.findMany({
      where: { userId: DEFAULT_USER_ID, scheduleDate: chk },
      include: { plan: true },
    });
    for (const s of list) {
      // 检查相邻同肌群冲突 — 这里不需要区分经期休息,日 is_rest 已经覆盖
      const di = resolveDayInfoSync(s, null);
      if (di.is_rest) continue;
      if (muscleOverlap(muscleGroup, di.muscle_group)) {
        out.push({ date: chk, muscle: di.muscle_group, planName: s.plan.planName });
      }
    }
  }
  return out;
}

// ===== 训练会话 =====
export async function startSession(args: {
  planId?: number | null; planName?: string | null; targetMuscle?: string | null; exercises: any[];
}) {
  return prisma.workoutSession.create({
    data: {
      userId: DEFAULT_USER_ID,
      planId: args.planId ?? null,
      planName: args.planName ?? null,
      sessionDate: localTodayIso(),
      targetMuscle: args.targetMuscle ?? null,
      exercisesData: JSON.stringify(args.exercises),
      totalVolume: 0,
      status: "in_progress",
    },
  });
}

export async function updateSession(id: number, exercises: any[], notes?: string | null) {
  let total = 0;
  for (const ex of exercises) {
    for (const sl of ex.set_logs ?? []) {
      if (sl.done) {
        const w = Number(sl.actual_weight ?? sl.weight) || 0;
        const r = Number(sl.actual_reps ?? sl.reps) || 0;
        total += w * r;
      }
    }
  }
  return prisma.workoutSession.update({
    where: { id },
    data: {
      exercisesData: JSON.stringify(exercises),
      totalVolume: total,
      notes: notes ?? undefined,
    },
  });
}

export async function finishSession(id: number, durationMinutes = 0) {
  return prisma.workoutSession.update({
    where: { id },
    data: { status: "finished", durationMinutes },
  });
}

export async function getSession(id: number) {
  return prisma.workoutSession.findUnique({ where: { id } });
}

export async function deleteSession(id: number) {
  return prisma.workoutSession.delete({ where: { id } });
}

// ===== 用户设置 (key-value) =====
export async function getSetting(key: string, def: string | null = null): Promise<string | null> {
  const r = await prisma.userSetting.findUnique({
    where: { userId_settingKey: { userId: DEFAULT_USER_ID, settingKey: key } },
  });
  return r?.settingValue ?? def;
}

export async function setSetting(key: string, value: string) {
  return prisma.userSetting.upsert({
    where: { userId_settingKey: { userId: DEFAULT_USER_ID, settingKey: key } },
    create: { userId: DEFAULT_USER_ID, settingKey: key, settingValue: value },
    update: { settingValue: value },
  });
}
