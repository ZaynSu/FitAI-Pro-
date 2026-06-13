"use server";

import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { computeSessionIntensity, estimate1RM } from "@/lib/intensity";
import { exerciseToMuscle } from "@/lib/exercises";
import { buildUserMemoryPrompt } from "@/lib/memory";
import { chat, isConfigured } from "@/lib/deepseek";

export async function startSession(formData: FormData) {
  const energy = Number(formData.get("energy") || 3);
  await prisma.session.create({
    data: {
      userId: DEFAULT_USER_ID,
      energyLevel: Number.isFinite(energy) ? energy : null,
    },
  });
  revalidatePath("/training");
}

export async function addSet(formData: FormData) {
  const sessionId = Number(formData.get("sessionId"));
  const exerciseName = String(formData.get("exerciseName") || "").trim();
  const weight = Number(formData.get("weightKg") || 0);
  const reps = Number(formData.get("reps") || 0);
  const rpe = Number(formData.get("rpe") || 0) || null;
  const isWarmup = formData.get("isWarmup") === "on";

  if (!sessionId || !exerciseName || weight < 0 || reps <= 0) return;

  const muscle = exerciseToMuscle(exerciseName);
  const last = await prisma.setRecord.findFirst({
    where: { sessionId },
    orderBy: { order: "desc" },
  });
  const order = (last?.order ?? -1) + 1;

  await prisma.setRecord.create({
    data: {
      sessionId,
      order,
      exerciseName,
      primaryMuscle: muscle,
      weightKg: weight,
      reps,
      rpe: rpe ?? undefined,
      isWarmup,
    },
  });

  // PR 自动更新
  if (!isWarmup) {
    const e1 = estimate1RM(weight, reps);
    const existing = await prisma.pR.findFirst({
      where: { userId: DEFAULT_USER_ID, exerciseName },
      orderBy: { e1rm: "desc" },
    });
    if (!existing || e1 > existing.e1rm) {
      await prisma.pR.create({
        data: {
          userId: DEFAULT_USER_ID,
          exerciseName,
          weightKg: weight,
          reps,
          e1rm: e1,
        },
      });
    }
  }

  revalidatePath("/training");
}

export async function deleteSet(formData: FormData) {
  const id = Number(formData.get("setId"));
  if (!id) return;
  await prisma.setRecord.delete({ where: { id } });
  revalidatePath("/training");
}

export async function endSession(formData: FormData) {
  const sessionId = Number(formData.get("sessionId"));
  if (!sessionId) return;
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { sets: true },
  });
  if (!session) return;

  const prs = await prisma.pR.findMany({ where: { userId: DEFAULT_USER_ID } });
  const prMap: Record<string, number> = {};
  for (const p of prs) {
    if (!prMap[p.exerciseName] || p.e1rm > prMap[p.exerciseName]) prMap[p.exerciseName] = p.e1rm;
  }

  const stats = computeSessionIntensity(
    session.sets.map((s) => ({
      exerciseName: s.exerciseName,
      primaryMuscle: s.primaryMuscle as any,
      weightKg: s.weightKg,
      reps: s.reps,
      isWarmup: s.isWarmup,
      rpe: s.rpe ?? undefined,
    })),
    prMap
  );

  let aiSummary: string | null = null;
  if (isConfigured()) {
    try {
      const memory = await buildUserMemoryPrompt();
      const setsText = session.sets
        .filter((s) => !s.isWarmup)
        .map((s) => `${s.exerciseName} ${s.weightKg}kg×${s.reps}${s.rpe ? ` RPE${s.rpe}` : ""}`)
        .join("\n");
      const muscleText = stats.muscleStats
        .map((m) => `${m.muscle}: ${m.workingSets}组/${Math.round(m.volume)}kg·rep (疲劳 ${m.fatigueLevel}/10)`)
        .join("; ");
      aiSummary = await chat({
        messages: [
          { role: "system", content: memory },
          {
            role: "user",
            content:
              `请基于以下数据为我生成本次训练的总结报告(150字以内),分3段:\n` +
              `1) 一句话评价强度;\n2) 哪个肌群充分/不足;\n3) 下次训练具体建议。\n\n` +
              `## 本次训练\n训练量: ${stats.totalVolume} kg·rep | 工作组: ${stats.totalWorkingSets} | 负荷: ${stats.loadGrade}` +
              `${stats.relIntensity ? ` | 相对强度: ${(stats.relIntensity * 100).toFixed(0)}%` : ""}\n\n` +
              `## 各肌群\n${muscleText}\n\n## 动作列表\n${setsText}`,
          },
        ],
        temperature: 0.6,
      });
    } catch (e: any) {
      aiSummary = `[AI 总结失败: ${e.message}]`;
    }
  } else {
    aiSummary = `[未配置 DEEPSEEK_API_KEY,跳过 AI 总结]\n训练量 ${stats.totalVolume} kg·rep / ${stats.totalWorkingSets} 组工作集 / 负荷 ${stats.loadGrade}.`;
  }

  await prisma.session.update({
    where: { id: sessionId },
    data: {
      endedAt: new Date(),
      totalVolume: stats.totalVolume,
      relIntensity: stats.relIntensity ?? undefined,
      aiSummary: aiSummary ?? undefined,
    },
  });
  revalidatePath("/training");
  revalidatePath("/");
  revalidatePath("/anatomy");
}
