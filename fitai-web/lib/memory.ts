// AI 用户记忆机制 v1 — Prompt 工程
// PRD 6.7：把用户档案 / PR / 训练历史 / 在用补剂 / 伤病 塞进 system prompt

import { prisma, DEFAULT_USER_ID } from "./prisma";

export async function buildUserMemoryPrompt(): Promise<string> {
  const user = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } });
  if (!user) return "用户档案为空——这是一位新用户。";

  const prs = await prisma.pR.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { e1rm: "desc" },
    take: 8,
  });
  const supps = await prisma.userSupplement.findMany({
    where: { userId: DEFAULT_USER_ID, active: true },
  });
  const injuries = await prisma.injury.findMany({
    where: { userId: DEFAULT_USER_ID, recovered: false },
  });
  const recent = await prisma.session.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { startedAt: "desc" },
    take: 5,
    include: { sets: { select: { exerciseName: true, weightKg: true, reps: true } } },
  });

  const lines = [
    "你是 FitAI 的专属 AI 教练。下面是当前用户的完整档案 —— 在回答任何问题时,基于这些信息做个性化回答 ——",
    "你必须记住:你已经知道这些数据,无需再次询问。",
    "",
    `## 用户档案`,
    `- 姓名: ${user.name}`,
    `- 年龄: ${user.age ?? "?"} | 性别: ${user.gender ?? "?"}`,
    `- 身高/体重: ${user.heightCm ?? "?"}cm / ${user.weightKg ?? "?"}kg`,
    `- 训练目标: ${user.goal ?? "?"}`,
    `- 训练水平: ${user.fitnessLevel ?? "?"}`,
    `- 训练年限: ${user.trainingYears ?? "?"} 年`,
  ];

  if (prs.length) {
    lines.push("", "## 当前 PR (按估算 1RM 排序)");
    for (const p of prs) lines.push(`- ${p.exerciseName}: ${p.weightKg}kg × ${p.reps} (e1RM ${p.e1rm.toFixed(1)}kg)`);
  }

  if (supps.length) {
    lines.push("", "## 在用补剂");
    for (const s of supps) lines.push(`- ${s.name}${s.brand ? `(${s.brand})` : ""} - ${s.dose ?? ""} ${s.timing ?? ""}`);
  } else {
    lines.push("", "## 在用补剂", "- (未填写)");
  }

  if (injuries.length) {
    lines.push("", "## 现存伤病 (必须避免恶化)");
    for (const i of injuries) lines.push(`- ${i.bodyPart}: ${i.description} (严重度 ${i.severity}/5)`);
  }

  if (recent.length) {
    lines.push("", "## 最近 5 次训练");
    for (const s of recent) {
      const totalSets = s.sets.length;
      const muscles = Array.from(new Set(s.sets.map((x) => x.exerciseName))).slice(0, 4).join(", ");
      lines.push(`- ${s.startedAt.toISOString().slice(0, 10)}: ${totalSets} 组 / 涉及 ${muscles || "无"}`);
    }
  }

  lines.push(
    "",
    "## 回答原则",
    "- 直接基于上述数据给个性化建议,不要说 '请提供您的体重' 之类的话。",
    "- 数据缺失时,先用合理假设给建议,再提示用户去对应页面补充。",
    "- 涉及伤病的肌群,主动提示注意事项。",
    "- 涉及补剂建议时,优先推荐用户已购买的品牌,不主动推销新品牌。"
  );
  return lines.join("\n");
}
