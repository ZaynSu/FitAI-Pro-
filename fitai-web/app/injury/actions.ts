"use server";
import { revalidatePath } from "next/cache";
import { saveChat } from "@/lib/chat";
import { chat, isConfigured } from "@/lib/deepseek";
import { buildUserMemoryPrompt } from "@/lib/memory";
import { SYSTEM_PROMPTS } from "@/lib/prompts";

/**
 * 症状表单评估 — 直接调用 AI 返回评估文本(同时把 Q&A 存入 injury 对话历史,
 * 这样「深度筛查」tab 能继承上下文继续追问)。
 * 返回的文本由前端一次性显示在表单下方。
 */
export async function assessInjuryAction(formData: FormData): Promise<string> {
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

  // 存用户提问到对话历史
  await saveChat("injury", "user", question);

  if (!isConfigured()) {
    const tip = "（未配置 DEEPSEEK_API_KEY，无法调用 AI 评估。请在 fitai-web/.env 填入后重启。）";
    await saveChat("injury", "assistant", tip);
    return tip;
  }

  let reply: string;
  try {
    const memory = await buildUserMemoryPrompt();
    const sysPrompt = SYSTEM_PROMPTS.injury + "\n\n" + memory;
    reply = await chat({
      messages: [
        { role: "system", content: sysPrompt },
        { role: "user", content: question },
      ],
      temperature: 0.6,
    });
  } catch (e: any) {
    reply = `[AI 评估失败] ${e?.message ?? e}`;
  }

  // 存 AI 回复 → 深度筛查 tab 继承上下文
  await saveChat("injury", "assistant", reply);
  revalidatePath("/injury");
  return reply;
}
