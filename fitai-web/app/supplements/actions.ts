"use server";

import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { chat, isConfigured } from "@/lib/deepseek";
import { buildUserMemoryPrompt } from "@/lib/memory";

export async function addSupplement(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  if (!name) return;
  await prisma.userSupplement.create({
    data: {
      userId: DEFAULT_USER_ID,
      name,
      brand: String(formData.get("brand") || "") || null,
      category: String(formData.get("category") || "") || null,
      dose: String(formData.get("dose") || "") || null,
      timing: String(formData.get("timing") || "") || null,
    },
  });
  revalidatePath("/supplements");
}

export async function deleteSupplement(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  await prisma.userSupplement.delete({ where: { id } });
  revalidatePath("/supplements");
}

export async function analyzeSupplements() {
  const list = await prisma.userSupplement.findMany({
    where: { userId: DEFAULT_USER_ID, active: true },
  });
  if (list.length === 0) return;

  if (!isConfigured()) {
    // Mock
    for (const s of list) {
      await prisma.userSupplement.update({
        where: { id: s.id },
        data: {
          aiTag: s.name.includes("BCAA") ? "placebo" : "recommend",
          aiReason: "(未配置 DEEPSEEK_API_KEY,这是示例分类)",
        },
      });
    }
    revalidatePath("/supplements");
    return;
  }

  const memory = await buildUserMemoryPrompt();
  const items = list.map((s) => `${s.id}|${s.name}|${s.brand ?? ""}|${s.dose ?? ""}|${s.timing ?? ""}`).join("\n");

  const raw = await chat({
    messages: [
      {
        role: "system",
        content:
          memory +
          "\n\n你现在是 FitAI 的补剂顾问。原则:不卖货 / 数据驱动 / 个体化 / 可申诉。" +
          "针对用户传入的补剂清单,严格按 JSON schema 输出三分类。",
      },
      {
        role: "user",
        content:
          `下面是我的在用补剂清单(格式: id|名称|品牌|剂量|时机):\n${items}\n\n` +
          `请输出 JSON 数组,每项: { "id": 数字, "tag": "recommend|placebo|mismatch", "reason": "1-2 句解释" }\n` +
          `tag 含义: recommend=科学证据强且适合我; placebo=证据弱可省钱; mismatch=对我有冲突/风险。\n` +
          `严格只输出 JSON 数组,不要 markdown 包裹。`,
      },
    ],
    responseFormat: "json_object",
    temperature: 0.3,
  });

  let parsed: any[] = [];
  try {
    let text = raw.trim();
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fence) text = fence[1];
    const obj = JSON.parse(text);
    parsed = Array.isArray(obj) ? obj : Array.isArray(obj.results) ? obj.results : [];
  } catch {
    console.error("AI 返回解析失败:", raw.slice(0, 200));
    return;
  }

  for (const item of parsed) {
    if (!item.id) continue;
    await prisma.userSupplement.update({
      where: { id: Number(item.id) },
      data: { aiTag: String(item.tag ?? ""), aiReason: String(item.reason ?? "") },
    });
  }
  revalidatePath("/supplements");
}
