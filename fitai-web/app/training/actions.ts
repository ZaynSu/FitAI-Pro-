"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  savePlan, savePlanFromParsed, deletePlan, updatePlan,
  addSchedule, deleteSchedule, updateScheduleStatus, updateScheduleTime, markScheduleNotified,
  startSession, updateSession, finishSession, deleteSession, getPlan,
  setSetting, getSetting, checkAdjacentMuscle,
} from "@/lib/plans";
import { parseAiPlanSmart } from "@/lib/plan-parser";
import { predictPeriodDateSet, getMenstrualCycle, isNearPeriod, addMenstrualLog, updateMenstrualLogEnd, getRecentMenstrualLogs } from "@/lib/period";
import { loadProfile } from "@/lib/profile";
import { getSchedulesInRange } from "@/lib/plans";
import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { localTodayIso, toLocalIso, localDateBefore, localTimeHM } from "@/lib/dates";

function s(v: FormDataEntryValue | null): string {
  return v === null ? "" : String(v);
}
function n(v: FormDataEntryValue | null, def = 0): number {
  const x = Number(v);
  return Number.isFinite(x) ? x : def;
}

// ===== AI 计划:解析+保存 =====
export async function savePlanFromAiAction(formData: FormData) {
  const aiText = s(formData.get("aiText")).trim();
  const planName = s(formData.get("planName")).trim() || `AI计划_${new Date().toISOString().slice(5, 10)}`;
  const planTypeChoice = s(formData.get("planType")) || "single";
  const keepSetStr = s(formData.get("keepSet")); // 逗号分隔的 widx_idx 或 single_idx
  const userQuestion = s(formData.get("userQuestion"));
  if (!aiText) return;
  const parsed = parseAiPlanSmart(aiText, userQuestion);

  // 根据 keep set 过滤
  const keep = new Set(keepSetStr.split(",").filter(Boolean));
  const allowed = (widxOrSingle: string, idx: number) => keep.size === 0 || keep.has(`${widxOrSingle}_${idx}`);
  if (parsed.plan_type === "weekly") {
    for (const k of Object.keys(parsed.days_data)) {
      const day = parsed.days_data[k];
      if (day.is_rest) continue;
      day.exercises = day.exercises.filter((_, i) => allowed(k, i));
      if (!day.exercises.length) { day.is_rest = true; day.muscle_group = "休息"; }
    }
  } else {
    const sd = parsed.days_data.single;
    if (sd) sd.exercises = sd.exercises.filter((_, i) => allowed("single", i));
  }

  // 类型转换
  let finalType = planTypeChoice;
  let finalDays: any = parsed.days_data;
  if (planTypeChoice !== parsed.plan_type) {
    if (planTypeChoice === "single") {
      // weekly → single 合并
      const all: any[] = [];
      const seen = new Set<string>();
      for (const d of Object.values(parsed.days_data)) {
        if (!d.is_rest) for (const e of d.exercises) {
          if (!seen.has(e.name)) { all.push(e); seen.add(e.name); }
        }
      }
      finalDays = { single: { muscle_group: "全身", is_rest: false, exercises: all } };
    } else {
      // single → weekly:周一 + 其余休息
      const sd = parsed.days_data.single ?? { muscle_group: "训练", is_rest: false, exercises: [] };
      finalDays = { "0": sd };
      for (let w = 1; w < 7; w++) finalDays[String(w)] = { muscle_group: "休息", is_rest: true, exercises: [] };
    }
  }

  const hasAny = Object.values(finalDays).some((d: any) => d.exercises?.length);
  if (!hasAny) return;

  await savePlan({
    planName,
    description: aiText.slice(0, 200),
    planType: finalType,
    daysData: finalDays,
    source: "AI",
  });
  revalidatePath("/training");
}

// ===== 手动计划:新建/编辑/删除 =====
export async function createManualPlanAction(formData: FormData) {
  const planName = s(formData.get("planName")).trim();
  if (!planName) return;
  const daysJson = s(formData.get("daysData"));
  if (!daysJson) return;
  const planType = s(formData.get("planType")) || "single";
  await savePlan({
    planName,
    description: s(formData.get("description")),
    planType,
    daysData: daysJson,
    source: "手动",
  });
  revalidatePath("/training");
}

export async function updatePlanAction(formData: FormData) {
  const id = n(formData.get("id"));
  if (!id) return;
  const daysJson = s(formData.get("daysData"));
  await updatePlan(id, {
    planName: s(formData.get("planName")),
    description: s(formData.get("description")),
    planType: s(formData.get("planType")) || undefined,
    daysData: daysJson || undefined,
  });
  revalidatePath("/training");
}

export async function deletePlanAction(formData: FormData) {
  const id = n(formData.get("id"));
  if (!id) return;
  await deletePlan(id);
  revalidatePath("/training");
}

// ===== 日程 =====
export async function setDefaultTimeAction(formData: FormData) {
  await setSetting("default_workout_time", s(formData.get("time")) || "18:00");
  revalidatePath("/training");
}

export async function quickScheduleAction(formData: FormData) {
  const planId = n(formData.get("planId"));
  const scheduleDate = s(formData.get("scheduleDate"));
  const scheduleTime = s(formData.get("scheduleTime")) || "18:00";
  if (!planId || !scheduleDate) return;
  // 用本地时间解析,避免 UTC 跨天偏差导致 weekday 错位
  const [yy, mm, dd] = scheduleDate.split("-").map(Number);
  const d = new Date(yy, mm - 1, dd);
  const weekdayIndex = (d.getDay() + 6) % 7;
  // 经期休息标记(仅女性+auto_avoid),用全经期日期集判定(不只是 in_period 那一天)
  let notes: string | undefined;
  const profile = await loadProfile();
  if (profile?.gender === "女") {
    const cycle = await getMenstrualCycle();
    if (cycle?.autoAvoid === 1) {
      const set = await predictPeriodDateSet(12);
      if (set.has(scheduleDate)) notes = "period_rest";
    }
  }
  await addSchedule({ planId, scheduleDate, scheduleTime, weekdayIndex, notes });
  revalidatePath("/training");
  revalidatePath("/");
}

export async function batchScheduleAction(formData: FormData) {
  const planId = n(formData.get("planId"));
  const startDate = s(formData.get("startDate"));
  const weeks = n(formData.get("weeks"), 1);
  if (!planId || !startDate) return;
  const plan = await getPlan(planId);
  if (!plan) return;
  const time = (await getSetting("default_workout_time", "18:00")) ?? "18:00";
  const MS_DAY = 86400000;
  const start = new Date(startDate + "T00:00:00Z").getTime();
  const end = toLocalIso(new Date(start + (weeks * 7 - 1) * MS_DAY));
  // 删除区间内旧安排
  const existing = await getSchedulesInRange(startDate, end);
  for (const sch of existing) await deleteSchedule(sch.id);

  const profile = await loadProfile();
  let periodSet = new Set<string>();
  if (profile?.gender === "女") {
    const cycle = await getMenstrualCycle();
    if (cycle?.autoAvoid === 1) {
      periodSet = await predictPeriodDateSet(12);
    }
  }
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const date = toLocalIso(new Date(start + (w * 7 + d) * MS_DAY));
      const widx = d;
      const isPeriod = periodSet.has(date);
      await addSchedule({
        planId,
        scheduleDate: date,
        scheduleTime: time,
        weekdayIndex: widx,
        notes: isPeriod ? "period_rest" : undefined,
      });
    }
  }
  revalidatePath("/training");
  revalidatePath("/");
}


export async function deleteScheduleAction(formData: FormData) {
  const id = n(formData.get("id"));
  if (!id) return;
  await deleteSchedule(id);
  revalidatePath("/training");
  revalidatePath("/");
}

export async function updateScheduleStatusAction(formData: FormData) {
  const id = n(formData.get("id"));
  const status = s(formData.get("status")) || "skipped";
  if (!id) return;
  await updateScheduleStatus(id, status);
  await markScheduleNotified(id);
  revalidatePath("/training");
  revalidatePath("/");
}

export async function delayScheduleAction(formData: FormData) {
  const id = n(formData.get("id"));
  const minutes = n(formData.get("minutes"), 30);
  if (!id) return;
  const sch = await prisma.schedule.findUnique({ where: { id } });
  if (!sch) return;
  const [h, m] = sch.scheduleTime.split(":").map(Number);
  const total = (h * 60 + m + minutes) % (24 * 60);
  const newTime = `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  await updateScheduleTime(id, newTime);
  revalidatePath("/training");
}

// ===== 经期决策 (训练页顶部弹窗) =====
export async function periodDecisionAction(formData: FormData) {
  const decision = s(formData.get("decision")); // rest / continue / started / ended
  const today = localTodayIso();
  const todaySchs = await prisma.schedule.findMany({
    where: { userId: DEFAULT_USER_ID, scheduleDate: today, status: "pending" },
  });
  if (decision === "rest" || decision === "started") {
    if (decision === "started") {
      await addMenstrualLog(today, undefined, "提前开始");
    }
    for (const sch of todaySchs) {
      await updateScheduleStatus(sch.id, "skipped");
      await markScheduleNotified(sch.id);
    }
  } else if (decision === "ended") {
    const daysAgo = n(formData.get("days"), 0);
    const logs = await getRecentMenstrualLogs(1);
    if (logs[0] && !logs[0].endDate) {
      const endDate = localDateBefore(daysAgo);
      await updateMenstrualLogEnd(logs[0].id, endDate);
    }
  }
  revalidatePath("/training");
  revalidatePath("/");
}

// ===== 训练会话 =====
export async function startFromScheduleAction(formData: FormData) {
  const scheduleId = n(formData.get("scheduleId"));
  if (!scheduleId) return;
  const sch = await prisma.schedule.findUnique({ where: { id: scheduleId }, include: { plan: true } });
  if (!sch?.plan) return;
  let day: any = {};
  try {
    const days = JSON.parse(sch.plan.daysData);
    if (sch.plan.planType === "weekly") {
      const widx = sch.weekdayIndex ?? 0;
      day = days[String(widx)] ?? {};
    } else {
      day = days.single ?? {};
    }
  } catch {}
  if (day.is_rest || !(day.exercises?.length)) return;
  const exercises = day.exercises.map((ex: any) => ({
    name: ex.name ?? "",
    target_sets: ex.sets ?? 3,
    target_reps: ex.reps ?? "10",
    target_weight: ex.weight ?? "",
    set_logs: Array.from({ length: Number(ex.sets) || 3 }, () => ({ done: false, actual_reps: 0, actual_weight: 0 })),
  }));
  await startSession({
    planId: sch.plan.id,
    planName: sch.plan.planName,
    targetMuscle: day.muscle_group ?? "",
    exercises,
  });
  await updateScheduleStatus(scheduleId, "completed");
  revalidatePath("/training");
  revalidatePath("/");
}

export async function startFromPlanAction(formData: FormData) {
  const planId = n(formData.get("planId"));
  if (!planId) return;
  const plan = await getPlan(planId);
  if (!plan) return;
  const today = new Date();
  const weekdayIdx = (today.getDay() + 6) % 7;
  let day: any = {};
  try {
    const days = JSON.parse(plan.daysData);
    if (plan.planType === "weekly") day = days[String(weekdayIdx)] ?? {};
    else day = days.single ?? {};
  } catch {}
  if (day.is_rest || !(day.exercises?.length)) return;
  // 创建临时安排 + 启动
  const sch = await addSchedule({
    planId,
    scheduleDate: toLocalIso(today),
    scheduleTime: localTimeHM(),
    weekdayIndex: weekdayIdx,
  });
  const exercises = day.exercises.map((ex: any) => ({
    name: ex.name ?? "",
    target_sets: ex.sets ?? 3,
    target_reps: ex.reps ?? "10",
    target_weight: ex.weight ?? "",
    set_logs: Array.from({ length: Number(ex.sets) || 3 }, () => ({ done: false, actual_reps: 0, actual_weight: 0 })),
  }));
  await startSession({
    planId: plan.id,
    planName: plan.planName,
    targetMuscle: day.muscle_group ?? "",
    exercises,
  });
  await updateScheduleStatus(sch.id, "completed");
  revalidatePath("/training");
  revalidatePath("/");
}

export async function saveSessionAction(formData: FormData) {
  const sessionId = n(formData.get("sessionId"));
  const finish = s(formData.get("finish")) === "1";
  const notes = s(formData.get("notes"));
  if (!sessionId) return;
  const sess = await prisma.workoutSession.findUnique({ where: { id: sessionId } });
  if (!sess) return;
  const exercises = JSON.parse(sess.exercisesData);

  // 从 FormData 收集每个 set 的 done/weight/reps:
  // 字段名:done_{ei}_{si}, w_{ei}_{si}, r_{ei}_{si}
  for (let ei = 0; ei < exercises.length; ei++) {
    const ex = exercises[ei];
    for (let si = 0; si < (ex.set_logs ?? []).length; si++) {
      const sl = ex.set_logs[si];
      sl.done = formData.get(`done_${ei}_${si}`) === "on";
      const w = s(formData.get(`w_${ei}_${si}`));
      const r = s(formData.get(`r_${ei}_${si}`));
      sl.actual_weight = w ? Number(w) || 0 : 0;
      sl.actual_reps = r ? parseInt(r, 10) || 0 : 0;
    }
  }
  await updateSession(sessionId, exercises, notes);
  if (finish) {
    const start = sess.createdAt.getTime();
    const dur = Math.round((Date.now() - start) / 60000);
    await finishSession(sessionId, dur);
  }
  revalidatePath("/training");
  revalidatePath("/");
  // 完成训练 → 直接跳到训后总结 tab(redirect 必须在 try/catch 外,它会抛 NEXT_REDIRECT)
  if (finish) redirect("/training?tab=report");
}

export async function abandonSessionAction(formData: FormData) {
  const id = n(formData.get("id"));
  if (!id) return;
  await deleteSession(id);
  revalidatePath("/training");
  revalidatePath("/");
}

// ===== 训后 AI 总结(DeepSeek) =====
export async function generateSessionReportAction(formData: FormData) {
  const id = n(formData.get("sessionId"));
  if (!id) return;
  const session = await prisma.workoutSession.findUnique({ where: { id } });
  if (!session) return;

  const { computeSessionIntensity } = await import("@/lib/intensity");
  const { chat, isConfigured } = await import("@/lib/deepseek");
  const { buildUserMemoryPrompt } = await import("@/lib/memory");

  let exs: any[] = [];
  try { exs = JSON.parse(session.exercisesData); } catch {}
  const sets = exs.flatMap((ex: any) =>
    (ex.set_logs ?? []).filter((sl: any) => sl.done).map((sl: any) => ({
      exerciseName: ex.name,
      weightKg: Number(sl.actual_weight) || 0,
      reps: Number(sl.actual_reps) || 0,
    }))
  );
  const stats = computeSessionIntensity(sets);

  let summary = "";
  if (!isConfigured()) {
    summary = `[未配置 DEEPSEEK_API_KEY,以下为本地分析]\n训练量 ${stats.totalVolume} kg·rep · ${stats.totalWorkingSets} 工作组 · 负荷:${stats.loadGrade}\n各肌群:${stats.muscleStats.map((m) => `${m.muscle}(${m.workingSets}组 疲劳${m.fatigueLevel}/10)`).join(" / ")}`;
  } else {
    try {
      const memory = await buildUserMemoryPrompt();
      const setsText = sets.map((s) => `${s.exerciseName} ${s.weightKg}kg × ${s.reps}`).join("\n");
      const muscleText = stats.muscleStats.map((m) => `${m.muscle}:${m.workingSets}组/${Math.round(m.volume)}kg·rep (疲劳 ${m.fatigueLevel}/10)`).join("; ");
      summary = await chat({
        messages: [
          { role: "system", content: memory },
          {
            role: "user",
            content:
              `请基于以下数据为我生成本次训练总结(200字以内,分 3 段):\n` +
              `1) 一句话评价强度;\n2) 哪些肌群充分/不足;\n3) 下次训练具体建议。\n\n` +
              `## 本次训练\n训练量 ${stats.totalVolume} kg·rep | 工作组 ${stats.totalWorkingSets} | 负荷 ${stats.loadGrade}` +
              `${stats.relIntensity ? ` | 相对强度 ${(stats.relIntensity * 100).toFixed(0)}%` : ""}\n\n` +
              `## 各肌群\n${muscleText}\n\n## 动作列表\n${setsText}`,
          },
        ],
        temperature: 0.6,
      });
    } catch (e: any) {
      summary = `[AI 调用失败] ${e.message}`;
    }
  }

  const fatigueMap: Record<string, number> = {};
  for (const m of stats.muscleStats) fatigueMap[m.muscle] = m.fatigueLevel;

  await prisma.workoutSession.update({
    where: { id },
    data: { aiReport: JSON.stringify({ summary, fatigueMap, stats }) },
  });
  revalidatePath("/training");
}
