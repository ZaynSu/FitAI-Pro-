// 营养建议 + 渐进超负荷 — 完整对齐 training_helpers.py 的 get_nutrition_advice / progressive_overload_tip

export interface SupplementSuggestion { category: string; reason: string; priority: "core" | "advanced" }
export interface NutritionAdvice {
  post_workout: string[];
  supplements: SupplementSuggestion[];
}

export function getNutritionAdvice(targetMuscle: string, exercises: any[]): NutritionAdvice {
  const t = targetMuscle ?? "";
  const exNames = (exercises ?? []).map((e) => e?.name ?? "").join(" ");
  const combined = (t + " " + exNames).toLowerCase();

  const advice: NutritionAdvice = { post_workout: [], supplements: [] };
  const isLeg = ["腿", "深蹲", "硬拉", "蹲", "腿举", "蹬腿", "臀"].some((k) => combined.includes(k));
  const isChest = ["胸", "卧推", "飞鸟", "夹胸", "俯卧撑"].some((k) => combined.includes(k));
  const isBack = ["背", "引体", "划船", "下拉", "硬拉"].some((k) => combined.includes(k));
  const isChestShoulder = isChest || ["肩", "推举", "侧平举", "前平举"].some((k) => combined.includes(k));

  advice.post_workout.push("训练后 30 分钟黄金窗口期内补充蛋白+碳水");
  advice.supplements.push({ category: "乳清蛋白粉", reason: "训练后立即补充20-30g蛋白质促进肌肉合成", priority: "core" });
  if (isLeg || isBack) {
    advice.supplements.push({ category: "肌酸", reason: "大肌群训练后补充5g肌酸帮助恢复", priority: "core" });
    advice.post_workout.push("大肌群训练后建议补充快碳(香蕉/葡萄糖)+ 慢碳(米饭/燕麦)");
  }
  if (isChestShoulder) {
    advice.supplements.push({ category: "鱼油Omega-3", reason: "上肢推类动作对肩关节有压力,Omega-3可减少炎症", priority: "advanced" });
  }
  advice.supplements.push({ category: "BCAA/EAA", reason: "减少肌肉分解,加速恢复", priority: "advanced" });
  advice.supplements.push({ category: "ZMA", reason: "睡前补充改善睡眠质量,促进恢复", priority: "advanced" });
  return advice;
}

/** 连续 3 次相同 weight×reps → 建议 +5% */
export function progressiveOverloadTip(historySessions: any[], exerciseName: string): string {
  if (!historySessions?.length) return "";
  const recent: { weight: number; reps: number; date: string }[] = [];
  for (const s of historySessions.slice(0, 5)) {
    const exs = s.exercises_data ?? s.exercisesData ?? [];
    for (const ex of exs) {
      if (ex.name !== exerciseName) continue;
      for (const sl of ex.set_logs ?? []) {
        if (sl.done && sl.actual_weight) {
          recent.push({
            weight: Number(sl.actual_weight),
            reps: Number(sl.actual_reps ?? 0),
            date: s.session_date ?? s.sessionDate,
          });
        }
      }
    }
  }
  if (recent.length < 2) return "";
  const top3 = recent.slice(0, 3);
  const weights = top3.map((r) => r.weight);
  const reps = top3.map((r) => r.reps);
  const sameW = new Set(weights).size === 1;
  const sameR = new Set(reps).size === 1;
  if (sameW && sameR && top3.length >= 3) {
    const newW = weights[0] * 1.05;
    return `💡 ${exerciseName} 已稳定在 ${weights[0]}kg × ${reps[0]}次 连续 3 次,建议下次尝试 ${newW.toFixed(1)}kg 或增加 2 次`;
  }
  return "";
}

/** check_injury_risk — 完整对齐 training_helpers.py 第 397-541 行 */
export interface InjuryWarning { message: string }

const BODY_PARTS: Record<string, string[]> = {
  肩: ["肩", "肩膀", "三角肌", "肩袖", "锁骨"],
  腰: ["腰", "腰部", "下背", "腰椎", "椎间盘"],
  膝: ["膝", "膝盖", "膝关节", "髌骨", "半月板"],
  腿: ["腿", "大腿", "小腿", "后腿", "前腿", "股四头", "股二头", "腘绳", "腿后", "腿前", "腘窝", "小腿肚"],
  臀: ["臀", "屁股", "臀部", "梨状肌"],
  肘: ["肘", "胳膊肘", "肘关节"],
  腕: ["腕", "手腕", "腕关节"],
  踝: ["踝", "脚踝", "跟腱"],
  脚: ["脚底", "脚趾", "足弓"],
  颈: ["颈", "脖子", "颈椎"],
  髋: ["髋", "胯", "胯部"],
  背: ["上背", "背部", "背"],
  胸: ["胸口", "胸部"],
  手臂: ["手臂", "胳膊", "二头", "三头", "肱二头", "肱三头"],
};
const DISCOMFORTS: Record<string, string[]> = {
  异响: ["异响", "咔嗒", "咯吱", "响声", "咯咯", "嘎吱", "弹响", "响"],
  疼痛: ["疼", "痛", "刺痛", "剧痛", "酸痛得厉害"],
  抽搐: ["抽搐", "抽筋", "痉挛"],
  不适: ["不适", "难受", "酸胀", "紧绷", "僵硬", "卡住", "不舒服", "不太舒服", "酸", "胀", "累得不行", "发紧"],
  受伤: ["受伤", "扭伤", "拉伤", "闪到", "拉到", "闪了"],
  麻木: ["发麻", "麻木", "刺麻", "有点麻", "麻"],
};

const RISK_RULES = [
  { keywords: ["膝", "半月板", "髌骨", "膝关节"], match: ["深蹲", "蹲", "弓步", "腿举", "蹬腿", "跳"], msg: "⚠ 档案显示有膝部问题,今天的训练包含蹲类动作。建议:① 充分热身 ② 重量减少20-30% ③ 控制下蹲深度不低于平行 ④ 训练后冰敷15分钟" },
  { keywords: ["腰", "椎间盘", "腰肌劳损", "腰椎"], match: ["硬拉", "深蹲", "划船", "弯举", "俯身"], msg: "⚠ 档案显示有腰部问题。建议:① 全程保持核心收紧 ② 避免负重过大 ③ 硬拉类改用六角杆或换为臀冲 ④ 训练前做猫牛式激活" },
  { keywords: ["肩", "肩袖", "肩周炎", "冈上肌"], match: ["卧推", "推举", "引体", "侧平举", "过顶"], msg: "⚠ 档案显示有肩部问题。建议:① 训练前做肩关节灵活性练习 ② 减少过顶推举重量 ③ 卧推减少下放幅度 ④ 增加肩袖肌群激活" },
  { keywords: ["肘", "网球肘", "高尔夫肘"], match: ["弯举", "下压", "引体", "俯卧撑"], msg: "⚠ 档案显示有肘部问题。建议:① 减小重量 ② 训练前佩戴肘部护具 ③ 避免直杆弯举改用曲杆或哑铃 ④ 训练后冰敷" },
  { keywords: ["心", "高血压", "心脏"], match: [] as string[], msg: "⚠ 档案显示有心血管问题。请注意:① 避免憋气 ② 控制重量在中等强度 ③ 组间充分休息 ④ 出现胸闷立即停止" },
  { keywords: ["糖尿病"], match: [] as string[], msg: "⚠ 糖尿病人群训练注意:① 训练前后监测血糖 ② 携带糖块 ③ 避免空腹训练" },
];

export function checkInjuryRisk(
  profile: { healthConditions?: string | null } | null,
  exercises: any[],
  sessionNotes = ""
): string[] {
  const warnings: string[] = [];
  if (!exercises?.length && !sessionNotes) return warnings;

  const healthRaw = profile?.healthConditions ?? "";
  const health = (healthRaw === "无" ? "" : healthRaw).toLowerCase();
  const notes = (sessionNotes ?? "").toLowerCase();
  const exNames = (exercises ?? []).map((e) => e?.name ?? "").join(" ");

  // 第一类:备注里的实时不适信号(按句拆分,避免跨句误判)
  const sentences = notes.split(/[，。；！？,;!?\n]/).map((s) => s.trim()).filter(Boolean);
  const reported = new Set<string>();

  for (const sentence of sentences) {
    for (const [body, bodyKws] of Object.entries(BODY_PARTS)) {
      if (!bodyKws.some((kw) => sentence.includes(kw))) continue;
      for (const [disc, dKws] of Object.entries(DISCOMFORTS)) {
        if (!dKws.some((kw) => sentence.includes(kw))) continue;
        const key = `${body}-${disc}`;
        if (reported.has(key)) continue;
        reported.add(key);
        switch (disc) {
          case "异响":
            warnings.push(`🚨 训练备注中提到「${body}部出现异响」。\n建议:① **立即停止该动作**,异响可能是关节、肌腱、滑膜出现问题的信号 ② 24-48小时内观察是否伴随疼痛或活动受限 ③ 如反复出现或加重,强烈建议**前往「伤病筛查」详细描述症状**或就医检查 ④ 下次训练前充分热身,避免该动作或减重 50%`);
            break;
          case "疼痛":
            warnings.push(`🚨 训练备注中提到「${body}部疼痛」。\n建议:① **立即停止训练该部位** ② 应用 RICE 原则(休息+冰敷+加压+抬高) ③ 24小时内观察,如疼痛持续或加重请就医 ④ 强烈建议**前往「伤病筛查」详细描述症状**,让 AI 康复师给出针对性建议`);
            break;
          case "受伤":
            warnings.push(`🚨 训练备注中显示**${body}部疑似受伤**。\n立即措施:① 停止训练 ② RICE 原则(休息+冰敷15分钟+加压包扎+抬高) ③ **如有明显肿胀、关节变形、无法承重,请立即就医** ④ 前往「伤病筛查」获取详细康复建议`);
            break;
          case "麻木":
            warnings.push(`🚨 训练备注中提到「${body}部麻木」。\n⚠ 这可能是神经压迫或循环问题的信号。建议:① 立即停止训练 ② 检查训练姿势是否压迫到神经 ③ **如麻木持续超过30分钟或伴随其他症状请就医**`);
            break;
          case "抽搐":
            warnings.push(`🚨 训练备注中提到「${body}部抽搐/痉挛」。\n原因可能是:① **电解质失衡**(钠/钾/镁/钙不足) ② 训练强度过大或脱水 ③ 肌肉过度疲劳 ④ 热身不充分。\n立即措施:① 停止训练 ② 缓慢拉伸抽搐肌肉 ③ 按摩放松 ④ 补充含电解质的水或运动饮料 ⑤ 注意保暖。\n建议:今后训练前充分热身,训练中适量饮水,可考虑补充镁/钾。如反复发作,请前往「伤病筛查」或就医检查`);
            break;
          default:
            warnings.push(`⚠ 训练备注中提到「${body}部${disc}」。\n建议:① 评估严重程度 ② 减少该部位训练强度 ③ 训练前后做针对性拉伸和按摩 ④ 如持续 3 天以上请前往「伤病筛查」`);
        }
      }
    }
  }

  // 通用伤病词但没匹配到部位
  if (!warnings.length && notes) {
    const general = ["拉伤", "扭伤", "受伤", "严重疼痛", "剧痛"];
    if (general.some((kw) => notes.includes(kw))) {
      warnings.push(`🚨 训练备注显示有伤病信号。\n建议:① 立即停止训练 ② **前往「伤病筛查」详细描述症状**让 AI 评估 ③ 如严重请就医`);
    }
  }

  // 第二类:档案里的预存健康状况 + 当次动作匹配
  if (health) {
    for (const rule of RISK_RULES) {
      if (!rule.keywords.some((kw) => health.includes(kw))) continue;
      if (!rule.match.length || rule.match.some((m) => exNames.includes(m))) {
        warnings.push(rule.msg);
      }
    }
  }
  return warnings;
}
