// 经期管理 — 对齐 database.py 的 get_menstrual_cycle / save_menstrual_cycle /
// menstrual_log / predict_period_dates / is_near_period

import { prisma, DEFAULT_USER_ID } from "./prisma";

import { toLocalIso } from "./dates";

const MS_DAY = 86400000;

function isoDate(d: Date) {
  return toLocalIso(d);
}
function parseIsoDate(s: string): Date {
  return new Date(s + "T00:00:00Z");
}

export async function getMenstrualCycle() {
  return prisma.menstrualCycle.findUnique({ where: { userId: DEFAULT_USER_ID } });
}

export async function saveMenstrualCycle(data: {
  lastStartDate: string | null;
  cycleLength?: number;
  periodLength?: number;
  autoAvoid?: number;
  notes?: string;
}) {
  return prisma.menstrualCycle.upsert({
    where: { userId: DEFAULT_USER_ID },
    create: {
      userId: DEFAULT_USER_ID,
      lastStartDate: data.lastStartDate,
      cycleLength: data.cycleLength ?? 28,
      periodLength: data.periodLength ?? 5,
      autoAvoid: data.autoAvoid ?? 1,
      notes: data.notes ?? null,
    },
    update: {
      lastStartDate: data.lastStartDate,
      cycleLength: data.cycleLength ?? 28,
      periodLength: data.periodLength ?? 5,
      autoAvoid: data.autoAvoid ?? 1,
      notes: data.notes ?? null,
    },
  });
}

export async function deleteMenstrualCycle() {
  await prisma.menstrualCycle.deleteMany({ where: { userId: DEFAULT_USER_ID } });
  await prisma.menstrualLog.deleteMany({ where: { userId: DEFAULT_USER_ID } });
}

export async function addMenstrualLog(startDate: string, endDate?: string, notes?: string) {
  // 对齐 database.py add_menstrual_log: 同步更新 menstrual_cycle.last_start_date,
  // 让预测自动跟着实际经期校准
  const cur = await prisma.menstrualCycle.findUnique({ where: { userId: DEFAULT_USER_ID } });
  if (cur) {
    await prisma.menstrualCycle.update({
      where: { userId: DEFAULT_USER_ID },
      data: { lastStartDate: startDate },
    });
  }
  return prisma.menstrualLog.create({
    data: {
      userId: DEFAULT_USER_ID,
      startDate,
      endDate: endDate || null,
      notes: notes || null,
    },
  });
}

export async function updateMenstrualLogEnd(id: number, endDate: string) {
  return prisma.menstrualLog.update({ where: { id }, data: { endDate } });
}

export async function getRecentMenstrualLogs(limit = 12) {
  return prisma.menstrualLog.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { startDate: "desc" },
    take: limit,
  });
}

/** 预测未来 N 周经期日期范围列表 */
export async function predictPeriodDates(weeksAhead = 8): Promise<Array<{ start: string; end: string }>> {
  const cycle = await getMenstrualCycle();
  if (!cycle?.lastStartDate) return [];
  const cycleLen = cycle.cycleLength;
  const periodLen = cycle.periodLength;
  const last = parseIsoDate(cycle.lastStartDate);
  const horizonMs = weeksAhead * 7 * MS_DAY;
  const out: Array<{ start: string; end: string }> = [];
  let cur = last.getTime();
  const today = Date.now();
  while (cur + cycleLen * MS_DAY < today) cur += cycleLen * MS_DAY;
  for (let i = 0; i < 20 && cur < today + horizonMs; i++) {
    const start = new Date(cur);
    const end = new Date(cur + (periodLen - 1) * MS_DAY);
    out.push({ start: isoDate(start), end: isoDate(end) });
    cur += cycleLen * MS_DAY;
  }
  return out;
}

/** 预测未来所有经期天数集合 (ISO date string) — 用于批量安排避开 */
export async function predictPeriodDateSet(weeksAhead = 12): Promise<Set<string>> {
  const ranges = await predictPeriodDates(weeksAhead);
  const set = new Set<string>();
  for (const r of ranges) {
    const s = parseIsoDate(r.start).getTime();
    const e = parseIsoDate(r.end).getTime();
    for (let t = s; t <= e; t += MS_DAY) set.add(isoDate(new Date(t)));
  }
  return set;
}

/**
 * is_near_period — 对齐 database.py
 * 返回: "in_period" | "pre_N" | "post_N" | null  (N 为字符串)
 */
export async function isNearPeriod(target: Date, bufferDays = 3): Promise<string | null> {
  const predictions = await predictPeriodDates(4);
  if (!predictions.length) return null;
  const tMs = parseIsoDate(isoDate(target)).getTime();
  for (const p of predictions) {
    const s = parseIsoDate(p.start).getTime();
    const e = parseIsoDate(p.end).getTime();
    if (tMs >= s && tMs <= e) return "in_period";
    const diffDays = Math.round((s - tMs) / MS_DAY);
    if (diffDays > 0 && diffDays <= bufferDays) return `pre_${diffDays}`;
    if (-diffDays > 0 && -diffDays <= bufferDays && tMs > e) {
      return `post_${Math.round((tMs - e) / MS_DAY)}`;
    }
  }
  return null;
}
