"use server";
import { revalidatePath } from "next/cache";
import {
  savePlan, deletePlan, updatePlan, addSchedule, deleteSchedule, updateScheduleStatus,
  startSession, updateSession, finishSession, deleteSession,
} from "@/lib/plans";
import { parseAiPlanSmart } from "@/lib/plan-parser";

function s(v: FormDataEntryValue | null): string {
  return v === null ? "" : String(v);
}
function n(v: FormDataEntryValue | null): number {
  return Number(v) || 0;
}

export async function savePlanFromTextAction(formData: FormData) {
  const text = s(formData.get("aiText")).trim();
  const planName = s(formData.get("planName")).trim() || `AI计划 ${new Date().toISOString().slice(0, 10)}`;
  if (!text) return;
  const parsed = parseAiPlanSmart(text);
  await savePlan({ planName, description: text.slice(0, 200), parsed, source: "AI" });
  revalidatePath("/training");
}

export async function deletePlanAction(formData: FormData) {
  const id = n(formData.get("id"));
  if (!id) return;
  await deletePlan(id);
  revalidatePath("/training");
}

export async function renamePlanAction(formData: FormData) {
  const id = n(formData.get("id"));
  if (!id) return;
  await updatePlan(id, { planName: s(formData.get("planName")) });
  revalidatePath("/training");
}

export async function scheduleAction(formData: FormData) {
  const planId = n(formData.get("planId"));
  const scheduleDate = s(formData.get("scheduleDate"));
  if (!planId || !scheduleDate) return;
  const widxStr = s(formData.get("weekdayIndex"));
  await addSchedule({
    planId,
    scheduleDate,
    scheduleTime: s(formData.get("scheduleTime")) || "18:00",
    weekdayIndex: widxStr ? Number(widxStr) : null,
  });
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

export async function startSessionFromScheduleAction(formData: FormData) {
  const planId = n(formData.get("planId"));
  const planName = s(formData.get("planName"));
  const targetMuscle = s(formData.get("targetMuscle"));
  const exercisesJson = s(formData.get("exercises"));
  if (!planId || !exercisesJson) return;
  const exercises = JSON.parse(exercisesJson);
  // 每个 ex 加上 set_logs
  const withLogs = exercises.map((ex: any) => ({
    ...ex,
    set_logs: Array.from({ length: ex.sets ?? 3 }, (_, i) => ({
      idx: i + 1,
      weight: "",
      reps: ex.reps ?? "",
      done: false,
    })),
  }));
  await startSession({ planId, planName, targetMuscle, exercises: withLogs });
  const schId = n(formData.get("scheduleId"));
  if (schId) await updateScheduleStatus(schId, "done");
  revalidatePath("/training");
  revalidatePath("/");
}

export async function startEmptySessionAction(formData: FormData) {
  await startSession({ exercises: [], targetMuscle: "自由训练" });
  revalidatePath("/training");
}

export async function updateSetAction(formData: FormData) {
  const sessionId = n(formData.get("sessionId"));
  const exIdx = n(formData.get("exIdx"));
  const setIdx = n(formData.get("setIdx"));
  const weight = s(formData.get("weight"));
  const reps = s(formData.get("reps"));
  if (!sessionId) return;
  const session = await (await import("@/lib/prisma")).prisma.workoutSession.findUnique({ where: { id: sessionId } });
  if (!session) return;
  const exercises = JSON.parse(session.exercisesData);
  if (exercises[exIdx]?.set_logs?.[setIdx]) {
    exercises[exIdx].set_logs[setIdx].weight = weight;
    exercises[exIdx].set_logs[setIdx].reps = reps;
    exercises[exIdx].set_logs[setIdx].done = true;
  }
  await updateSession(sessionId, exercises);
  revalidatePath("/training");
}

export async function finishSessionAction(formData: FormData) {
  const id = n(formData.get("id"));
  const dur = n(formData.get("duration")) || 0;
  if (!id) return;
  await finishSession(id, dur);
  revalidatePath("/training");
  revalidatePath("/");
}

export async function deleteSessionAction(formData: FormData) {
  const id = n(formData.get("id"));
  if (!id) return;
  await deleteSession(id);
  revalidatePath("/training");
}
