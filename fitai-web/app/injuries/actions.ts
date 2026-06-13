"use server";

import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { chat, isConfigured } from "@/lib/deepseek";
import { buildUserMemoryPrompt } from "@/lib/memory";

export async function addInjury(formData: FormData) {
  const bodyPart = String(formData.get("bodyPart") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const severity = Number(formData.get("severity") || 2);
  if (!bodyPart || !description) return;
  await prisma.injury.create({
    data: {
      userId: DEFAULT_USER_ID,
      bodyPart,
      description,
      severity: Math.min(5, Math.max(1, severity)),
    },
  });
  revalidatePath("/injuries");
}

export async function toggleRecovered(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  const cur = await prisma.injury.findUnique({ where: { id } });
  if (!cur) return;
  await prisma.injury.update({ where: { id }, data: { recovered: !cur.recovered } });
  revalidatePath("/injuries");
}

export async function deleteInjury(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  await prisma.injury.delete({ where: { id } });
  revalidatePath("/injuries");
}

export async function aiInjuryAdvice(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  const injury = await prisma.injury.findUnique({ where: { id } });
  if (!injury) return;

  let advice: string;
  if (!isConfigured()) {
    advice = "（未配置 DEEPSEEK_API_KEY，跳过 AI 建议。请按 RICE 原则：休息、冰敷、加压、抬高。严重持续不退请就医。）";
  } else {
    try {
      const memory = await buildUserMemoryPrompt();
      advice = await chat({
        messages: [
          { role: "system", content: memory + "\n\n你现在是运动伤病顾问，不做诊断，给训练调整建议和何时就医的判断。" },
          {
            role: "user",
            content: `我的伤病记录:\n部位: ${injury.bodyPart}\n症状: ${injury.description}\n严重度: ${injury.severity}/5\n开始时间: ${injury.startedAt.toISOString().slice(0, 10)}\n\n请基于我的训练目标和水平给出:\n1) 训练中要避免的动作\n2) 可替代的动作\n3) 自助康复方向\n4) 何时该看医生(红旗信号)\n\n200 字内,口语化。`,
          },
        ],
        temperature: 0.5,
      });
    } catch (e: any) {
      advice = "[AI 调用失败] " + e.message;
    }
  }
  await prisma.injury.update({ where: { id }, data: { description: injury.description + "\n\n---AI 建议---\n" + advice } });
  revalidatePath("/injuries");
}
