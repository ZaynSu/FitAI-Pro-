// 训练计划/日程/会话 DB 操作 — 对齐 database.py
// 数据层已从 Prisma 换成手机本地 IndexedDB (lib/local-db)
import { findMany, findFirst, insert, update, upsert, deleteMany } from "./local-db";
import { DEFAULT_USER_ID } from "./profile";
import { resolveDayInfoSync } from "./sessions";
import { localTodayIso, toLocalIso } from "./dates";
import type { ParsedPlan } from "./plan-parser";

// 去掉值为 undefined 的字段(对齐 Prisma 对 undefined 的「忽略」语义)
function defined<T extends Record<string, any>>(o: T): Partial<T> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) out[k] = v;
  return out as Partial<T>;
}

/** 把 schedule 行手动 join 上 plan */
async function attachPlans(schedules: any[]): Promise<any[]> {
  if (!schedules.length) return [];
  const plans = await findMany("workoutPlan");
  const byId = new Map(plans.map((p) => [p.id, p]));
  return schedules.map((s) => ({ ...s, plan: byId.get(s.planId) ?? null }));
}

// ===== 计划 =====
export async function savePlan(args: {
  planName: string; description?: string; planType: string;
  daysData: any; source?: string;
}) {
  return insert("workoutPlan", {
    userId: DEFAULT_USER_ID,
    planName: args.planName,
    description: args.description ?? null,
    planType: args.planType,
    daysData: typeof args.daysData === "string" ? args.daysData : JSON.stringify(args.daysData),
    source: args.source ?? "AI",
    createdAt: new Date().toISOString(),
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
  const rows = await findMany("workoutPlan", { where: { userId: DEFAULT_USER_ID } });
  rows.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  return rows;
}

export async function getPlan(id: number) {
  return findFirst("workoutPlan", { where: { id } });
}

export async function updatePlan(id: number, args: {
  planName?: string; description?: string; planType?: string; daysData?: any;
}) {
  return update("workoutPlan", { id }, defined({
    planName: args.planName,
    description: args.description,
    planType: args.planType,
    daysData: args.daysData ? (typeof args.daysData === "string" ? args.daysData : JSON.stringify(args.daysData)) : undefined,
  }));
}

export async function deletePlan(id: number) {
  // 手动级联清除关联 schedule (local-db 无 onDelete: Cascade)
  await deleteMany("schedule", { planId: id });
  return deleteMany("workoutPlan", { id });
}

// ===== 日程 =====
export async function addSchedule(args: {
  planId: number; scheduleDate: string; scheduleTime: string; weekdayIndex?: number | null; notes?: string;
}) {
  return insert("schedule", {
    userId: DEFAULT_USER_ID,
    planId: args.planId,
    scheduleDate: args.scheduleDate,
    scheduleTime: args.scheduleTime,
    weekdayIndex: args.weekdayIndex ?? null,
    notes: args.notes ?? null,
    status: "pending",
    notifyStatus: "none",
  });
}

export async function getSchedulesInRange(startDate: string, endDate: string) {
  const rows = await findMany("schedule", {
    where: (r) => r.userId === DEFAULT_USER_ID && r.scheduleDate >= startDate && r.scheduleDate <= endDate,
  });
  rows.sort((a, b) => {
    if (a.scheduleDate !== b.scheduleDate) return a.scheduleDate < b.scheduleDate ? -1 : 1;
    return String(a.scheduleTime ?? "").localeCompare(String(b.scheduleTime ?? ""));
  });
  return attachPlans(rows);
}

export async function deleteSchedule(id: number) {
  // 同步删掉当天 in_progress session
  const sch = await findFirst("schedule", { where: { id } });
  if (sch && sch.scheduleDate === localTodayIso()) {
    await deleteMany("workoutSession", (r: any) =>
      r.userId === DEFAULT_USER_ID && r.sessionDate === sch.scheduleDate && r.status === "in_progress");
  }
  return deleteMany("schedule", { id });
}

export async function updateScheduleStatus(id: number, status: string) {
  return update("schedule", { id }, { status });
}

export async function updateScheduleTime(id: number, time: string) {
  return update("schedule", { id }, { scheduleTime: time, notifyStatus: "none" });
}

export async function markScheduleNotified(id: number) {
  return update("schedule", { id }, { notifyStatus: "notified" });
}

/** get_due_schedules — 今天接近/到点(提前 30 分钟内)且还没处理的待训练 */
export async function getDueSchedules() {
  const today = localTodayIso();
  // 提前 30 分钟就开始提醒("接近"训练时间)
  const d = new Date(Date.now() + 30 * 60000);
  const cutoff = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const rows = await findMany("schedule", {
    where: (r) =>
      r.userId === DEFAULT_USER_ID &&
      r.scheduleDate === today &&
      String(r.scheduleTime ?? "") <= cutoff &&
      r.status === "pending" &&
      (r.notifyStatus ?? "none") === "none",
  });
  rows.sort((a, b) => String(a.scheduleTime ?? "").localeCompare(String(b.scheduleTime ?? "")));
  return attachPlans(rows);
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
    const raw = await findMany("schedule", { where: { userId: DEFAULT_USER_ID, scheduleDate: chk } });
    const list = await attachPlans(raw);
    for (const s of list) {
      if (!s.plan) continue;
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
  return insert("workoutSession", {
    userId: DEFAULT_USER_ID,
    planId: args.planId ?? null,
    planName: args.planName ?? null,
    sessionDate: localTodayIso(),
    targetMuscle: args.targetMuscle ?? null,
    exercisesData: JSON.stringify(args.exercises),
    totalVolume: 0,
    status: "in_progress",
    createdAt: new Date().toISOString(),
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
  return update("workoutSession", { id }, defined({
    exercisesData: JSON.stringify(exercises),
    totalVolume: total,
    notes: notes ?? undefined,
  }));
}

export async function finishSession(id: number, durationMinutes = 0) {
  return update("workoutSession", { id }, { status: "finished", durationMinutes });
}

export async function getSession(id: number) {
  return findFirst("workoutSession", { where: { id } });
}

export async function deleteSession(id: number) {
  return deleteMany("workoutSession", { id });
}

// ===== 用户设置 (key-value) =====
export async function getSetting(key: string, def: string | null = null): Promise<string | null> {
  const r = await findFirst("userSetting", { where: { userId: DEFAULT_USER_ID, settingKey: key } });
  return r?.settingValue ?? def;
}

export async function setSetting(key: string, value: string) {
  return upsert(
    "userSetting",
    { userId: DEFAULT_USER_ID, settingKey: key },
    { userId: DEFAULT_USER_ID, settingKey: key, settingValue: value },
    { settingValue: value },
  );
}
