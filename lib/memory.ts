// AI 用户记忆机制 v1 — Prompt 工程
// 把档案/进阶档案/最近训练/经期状态/在用补剂等数据注入 system prompt
// 数据层已从 Prisma 换成手机本地 IndexedDB (lib/local-db)
import { findMany } from "./local-db";
import { loadProfile, loadAdvancedProfile, DEFAULT_USER_ID } from "./profile";
import { isNearPeriod } from "./period";

export async function buildUserMemoryPrompt(): Promise<string> {
  const profile = await loadProfile();
  if (!profile) return "用户档案为空 — 这是一位新用户。";

  const adv = await loadAdvancedProfile();
  const recentSessions = await findMany("workoutSession", {
    where: { userId: DEFAULT_USER_ID },
    orderBy: { sessionDate: "desc" },
    take: 5,
  });
  const activeSupp = (await findMany("supplementCycle", {
    where: (r) => r.userId === DEFAULT_USER_ID && r.endDate == null,
    take: 10,
  }));
  const ownedEquipment = (await findMany("equipmentRating", {
    where: { userId: DEFAULT_USER_ID, isOwned: 1 },
    take: 10,
  }));

  const lines: string[] = [
    "你是 FitAI 的专属 AI 教练。下面是当前用户的完整档案 —— 在回答任何问题时,基于这些信息做个性化回答。",
    "你必须记住:你已经知道这些数据,无需再次询问。",
    "",
    `## 用户档案`,
    `- 姓名: ${profile.name}`,
    `- 年龄: ${profile.age ?? "?"} | 性别: ${profile.gender ?? "?"}`,
    `- 身高/体重: ${profile.height ?? "?"}cm / ${profile.weight ?? "?"}kg`,
    `- 训练目标: ${profile.goal ?? "?"}`,
    `- 训练水平: ${profile.fitnessLevel ?? "?"}`,
  ];
  if (profile.healthConditions) lines.push(`- 健康/伤病备注: ${profile.healthConditions}`);
  if (profile.dietaryRestrictions) lines.push(`- 饮食偏好: ${profile.dietaryRestrictions}`);

  if (adv) {
    lines.push("", "## 体测数据");
    if (adv.bodyFatPct != null) lines.push(`- 体脂率: ${adv.bodyFatPct}%`);
    if (adv.muscleMass != null) lines.push(`- 肌肉量: ${adv.muscleMass}kg`);
    if (adv.bmr != null) lines.push(`- BMR: ${adv.bmr}kcal`);
    if (adv.chestCm != null) lines.push(`- 围度 胸/腰/臀: ${adv.chestCm ?? "-"} / ${adv.waistCm ?? "-"} / ${adv.hipCm ?? "-"} cm`);
  }

  if (profile.gender === "女") {
    try {
      const status = await isNearPeriod(new Date());
      if (status) lines.push("", `## 经期状态`, `- ${status}`);
    } catch {}
  }

  if (activeSupp.length) {
    lines.push("", "## 在用补剂");
    for (const s of activeSupp) {
      lines.push(`- ${s.productName}${s.brand ? `(${s.brand})` : ""} ${s.dosage ?? ""}`);
    }
  }

  if (ownedEquipment.length) {
    lines.push("", "## 已购装备");
    for (const e of ownedEquipment) lines.push(`- ${e.productName}(${e.brand}) - ${e.category}`);
  }

  if (recentSessions.length) {
    lines.push("", "## 最近 5 次训练");
    for (const s of recentSessions) {
      lines.push(`- ${s.sessionDate}: ${s.planName ?? "训练"} · ${s.targetMuscle ?? "-"} · 容量 ${Math.round(s.totalVolume)} kg·rep`);
    }
  }

  lines.push(
    "",
    "## 回答原则",
    "- 直接基于上述数据给个性化建议,不要说'请提供您的体重'之类的话。",
    "- 数据缺失时,先用合理假设给建议,再提示用户去对应页面补充。",
    "- 涉及伤病的肌群,主动提示注意事项。",
    "- 涉及补剂建议时,优先推荐用户已购买的品牌,不主动推销新品牌。"
  );
  return lines.join("\n");
}
