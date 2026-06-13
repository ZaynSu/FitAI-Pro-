// 训练计划/日程/会话 DB 操作 — 对齐 database.py
import { prisma, DEFAULT_USER_ID } from "./prisma";
import type { ParsedPlan } from "./plan-parser";

export async function savePlan(args: {
  planName: string;
  description?: string;
  parsed: ParsedPlan;
  source?: string;
}) {
  return prisma.workoutPlan.create({
    data: {
      userId: DEFAULT_USER_ID,
      planName: args.planName,
      description: args.description ?? null,
      planType: args.parsed.plan_type,
      daysData: JSON.stringify(args.parsed.days_data),
      source: args.source ?? "AI",
    },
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

export async function deletePlan(id: number) {
  return prisma.workoutPlan.delete({ where: { id } });
}

export async function updatePlan(id: number, args: { planName?: string; description?: string }) {
  return prisma.workoutPlan.update({ where: { id }, data: args });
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
  return prisma.schedule.delete({ where: { id } });
}

export async function updateScheduleStatus(id: number, status: string) {
  return prisma.schedule.update({ where: { id }, data: { status } });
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
      sessionDate: new Date().toISOString().slice(0, 10),
      targetMuscle: args.targetMuscle ?? null,
      exercisesData: JSON.stringify(args.exercises),
      totalVolume: 0,
      status: "in_progress",
    },
  });
}

export async function updateSession(id: number, exercises: any[], notes?: string) {
  // 计算 total_volume
  let total = 0;
  for (const ex of exercises) {
    for (const sl of ex.set_logs ?? []) {
      if (sl.done) {
        const w = Number(sl.weight) || 0;
        const r = Number(String(sl.reps).split(/[-~]/)[0]) || 0;
        total += w * r;
      }
    }
  }
  return prisma.workoutSession.update({
    where: { id },
    data: { exercisesData: JSON.stringify(exercises), totalVolume: total, notes: notes ?? undefined },
  });
}

export async function finishSession(id: number, durationMinutes = 0) {
  return prisma.workoutSession.update({
    where: { id },
    data: { status: "finished", durationMinutes },
  });
}

export async function deleteSession(id: number) {
  return prisma.workoutSession.delete({ where: { id } });
}
