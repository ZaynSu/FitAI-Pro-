"use server";
import { revalidatePath } from "next/cache";
import { saveChat } from "@/lib/chat";

export async function submitInjuryForm(formData: FormData) {
  const area = String(formData.get("area") || "");
  const painType = String(formData.get("painType") || "");
  const painLevel = String(formData.get("painLevel") || "");
  const duration = String(formData.get("duration") || "");
  const trigger = String(formData.get("trigger") || "");
  const extra = String(formData.get("extra") || "");

  const question = `请帮我评估以下运动伤病症状:
- 部位:${area}
- 疼痛性质:${painType}
- 疼痛程度:${painLevel}/10
- 持续时间:${duration}
- 触发原因:${trigger}
- 补充信息:${extra.trim() || "无"}

请分5点回答:1)可能原因 2)风险等级 3)应急处理 4)是否需要就医 5)康复训练建议`;

  await saveChat("injury", "user", question);
  revalidatePath("/injury");
}
