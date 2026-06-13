// AI 训练计划智能解析 — 完整对齐 training_helpers.py
// parse_ai_plan_smart 把 AI 自由文本切成 {plan_type, days_data}

const TYPO_FIXES: Record<string, string> = {
  哑铲: "哑铃", 亚铃: "哑铃", 亚玲: "哑铃", 哑玲: "哑铃",
  扛铃: "杠铃", 杠玲: "杠铃", 杠零: "杠铃",
  壶玲: "壶铃", 壶零: "壶铃",
  史密斯机: "史密斯架", 史密斯机器: "史密斯架",
  深躯: "深蹲", 深蹭: "深蹲",
  硬来: "硬拉", 硬力: "硬拉",
  罗玛尼亚: "罗马尼亚", 保加里亚: "保加利亚",
  卧堆: "卧推", 推剧: "推举", 推具: "推举",
  弯距: "弯举", 划装: "划船", 下垃: "下拉", 提中: "提踵",
  肱二投: "肱二头", 肱三投: "肱三头",
  胸不: "胸部", 背不: "背部", 腿不: "腿部", 肩不: "肩部",
};

export function fixTypos(text: string): string {
  let out = text;
  for (const [bad, good] of Object.entries(TYPO_FIXES)) out = out.split(bad).join(good);
  return out;
}

const ACTION_KEYWORDS = [
  "深蹲", "硬拉", "蹲", "腿举", "蹬腿", "弓步", "保加利亚", "哈克", "前蹲", "后蹲",
  "高脚杯", "罗马尼亚", "RDL", "腿屈伸", "腿弯举", "提踵", "髋外展", "髋内收", "臀冲", "臀推", "臀桥",
  "卧推", "推举", "推胸", "肩推", "推", "夹胸", "飞鸟", "三头", "下压", "臂屈伸", "颈后", "过头",
  "划船", "下拉", "引体", "弯举", "二头", "面拉", "耸肩", "屈臂", "拉力", "拉绳", "拉",
  "侧平举", "前平举", "后束", "三角", "反向飞鸟", "侧向提举", "提举", "侧抬", "前抬", "侧举", "前举", "前提", "抬举",
  "卷腹", "仰卧起坐", "平板支撑", "俄罗斯转体", "悬挂举腿", "举腿", "山羊挺身", "罗马椅", "支撑",
  "杠铃", "哑铃", "壶铃", "史密斯", "绳索", "拉索", "龙门架", "坐姿", "站姿", "俯身", "上斜", "下斜", "平板", "T杠",
  "俯卧撑", "深蹲跳", "波比", "登山者",
  "蹲举", "划", "伸展", "伸", "飞",
];

const SKIP_KEYWORDS = [
  "热身", "拉伸", "放松", "休息", "组间", "建议", "注意", "提示",
  "胸部和", "背部和", "腿部和", "肩部和", "手臂和",
  "训练日", "可选", "替换",
  "完成后", "完成指定", "完成时", "保持", "专注于", "确保",
  "从一个", "根据你", "组间休息", "使用", "冷却",
];

const WEEKDAY_MAP: Record<string, number> = {
  周一: 0, 星期一: 0, 礼拜一: 0, "周1": 0, 第一天: 0, "第1天": 0, day1: 0, "day 1": 0,
  周二: 1, 星期二: 1, 礼拜二: 1, "周2": 1, 第二天: 1, "第2天": 1, day2: 1, "day 2": 1,
  周三: 2, 星期三: 2, 礼拜三: 2, "周3": 2, 第三天: 2, "第3天": 2, day3: 2, "day 3": 2,
  周四: 3, 星期四: 3, 礼拜四: 3, "周4": 3, 第四天: 3, "第4天": 3, day4: 3, "day 4": 3,
  周五: 4, 星期五: 4, 礼拜五: 4, "周5": 4, 第五天: 4, "第5天": 4, day5: 4, "day 5": 4,
  周六: 5, 星期六: 5, 礼拜六: 5, "周6": 5, 第六天: 5, "第6天": 5, day6: 5, "day 6": 5,
  周日: 6, 周天: 6, 星期日: 6, 星期天: 6, 礼拜日: 6, 礼拜天: 6, "周7": 6, 第七天: 6, "第7天": 6, day7: 6, "day 7": 6,
};

const MUSCLE_PATTERNS: [string, string[]][] = [
  ["胸+三头", ["胸", "三头"]],
  ["背+二头", ["背", "二头"]],
  ["胸+肩", ["胸", "肩"]],
  ["背+肩", ["背", "肩"]],
  ["肩+臂", ["肩", "臂"]],
  ["肩+腹", ["肩", "腹"]],
  ["肩+核心", ["肩", "核心"]],
  ["腿+肩", ["腿", "肩"]],
  ["腿+臀", ["腿", "臀"]],
  ["胸", ["胸部", "胸肌", "胸"]],
  ["背", ["背部", "背"]],
  ["腿", ["腿部", "腿"]],
  ["肩", ["肩部", "肩"]],
  ["臂", ["手臂", "臂"]],
  ["臀", ["臀"]],
  ["核心", ["腹", "核心"]],
  ["全身", ["全身"]],
];

export interface ParsedExercise { name: string; sets: number; reps: string; weight: string; notes: string }
export interface DayInfo { muscle_group: string; is_rest: boolean; exercises: ParsedExercise[] }
export interface ParsedPlan { plan_type: "single" | "weekly"; days_data: Record<string, DayInfo> }

function detectWeekday(line: string): { widx: number; isRest: boolean; muscle: string } | null {
  const lineLower = line.toLowerCase().trim();
  const lineClean = lineLower.replace(/[【】\[\]()():。.,，、]/g, " ");

  // 是动作行(含 N组 + 数字+次/秒/下)
  if (/\d+\s*组/.test(line) && /\d+\s*[次秒下个]/.test(line)) return null;

  let matchedWidx: number | null = null;
  for (const [kw, widx] of Object.entries(WEEKDAY_MAP)) {
    if (lineClean.includes(kw)) {
      matchedWidx = widx;
      break;
    }
  }
  if (matchedWidx === null) return null;

  const isRest = ["休息", "Rest", "rest", "REST"].some((kw) => line.includes(kw));

  let muscle = "未指定";
  if (!isRest) {
    for (const [label, parts] of MUSCLE_PATTERNS) {
      if (parts.every((p) => line.includes(p))) {
        muscle = label;
        break;
      }
    }
  }
  return { widx: matchedWidx, isRest, muscle };
}

function parseExerciseLine(line: string): ParsedExercise | null {
  if (!line || line.length < 4) return null;
  if (/^[-·•—*◦○]/.test(line)) return null;
  if (SKIP_KEYWORDS.some((k) => line.includes(k))) return null;
  if (!ACTION_KEYWORDS.some((k) => line.includes(k))) return null;

  const mSets = line.match(/(\d+)\s*组/);
  const mReps = line.match(/(\d+(?:[-～~至到]\d+)?)\s*(次|下|个|rep|秒|分钟|分)/i);
  const mXY = line.match(/(\d+)\s*[xX×*]\s*(\d+(?:[-～~]\d+)?)/);

  let sets: number | null = null;
  let reps: string | null = null;
  let repsUnit = "次";

  if (mSets && mReps) {
    sets = parseInt(mSets[1], 10);
    reps = mReps[1].replace(/[～~至到]/g, "-");
    const u = mReps[2];
    if (u === "秒" || u === "分钟" || u === "分") repsUnit = u;
  } else if (mSets && mXY) {
    sets = parseInt(mSets[1], 10);
    reps = mXY[2].replace(/[～~]/g, "-");
    const after = line.slice(mXY.index! + mXY[0].length, mXY.index! + mXY[0].length + 8);
    if (/秒|分钟|分/.test(after)) repsUnit = after.includes("秒") ? "秒" : "分钟";
  } else if (mXY) {
    sets = parseInt(mXY[1], 10);
    reps = mXY[2].replace(/[～~]/g, "-");
  } else {
    return null;
  }
  if (sets === null || reps === null || sets < 1 || sets > 10) return null;

  const repsDisplay = repsUnit !== "次" ? `${reps}${repsUnit}` : reps;

  let name = line;
  name = name.replace(/^\s*[\d①②③④⑤⑥⑦⑧⑨⑩.、)\-—\s]+/, "");
  name = name.split(/[：:]/)[0];
  name = name.replace(/\d+\s*组.*$/, "");
  name = name.replace(/\d+\s*[xX×]\s*\d+.*$/, "");
  name = name.replace(/[(（].*?[)）]/g, "");
  name = name.replace(/[，,。.\s]+$/, "").trim();
  name = fixTypos(name);
  if (name.length < 2 || name.length > 25) return null;

  return { name, sets, reps: repsDisplay, weight: "", notes: "" };
}

function guessMuscleFromExercises(exercises: ParsedExercise[]): string {
  if (!exercises.length) return "未指定";
  const text = exercises.map((e) => e.name).join(" ");
  const scores: Record<string, number> = { 胸: 0, 背: 0, 腿: 0, 肩: 0, 二头: 0, 三头: 0, 核心: 0, 臀: 0 };
  const strong: Record<string, string[]> = {
    胸: ["卧推", "推胸", "夹胸", "胸"],
    背: ["下拉", "划船", "引体", "背"],
    腿: ["深蹲", "腿举", "蹬腿", "腿屈伸", "腿弯举", "弓步"],
    肩: ["肩推", "侧平举", "前平举", "侧抬", "前抬", "推举"],
    二头: ["弯举", "二头"],
    三头: ["三头", "下压", "臂屈伸", "颈后"],
    核心: ["卷腹", "平板", "支撑", "举腿", "俄罗斯转体", "核心"],
    臀: ["臀冲", "臀桥", "臀推"],
  };
  const weak: Record<string, string[]> = {
    背: ["硬拉", "面拉"],
    腿: ["硬拉", "臀桥", "臀冲"],
    胸: ["飞鸟", "俯卧撑"],
  };
  const countAll = (s: string, sub: string) => s.split(sub).length - 1;
  for (const [m, kws] of Object.entries(strong)) for (const kw of kws) scores[m] += countAll(text, kw) * 2;
  for (const [m, kws] of Object.entries(weak)) for (const kw of kws) scores[m] += countAll(text, kw);

  const detected = new Set(Object.entries(scores).filter(([, v]) => v >= 2).map(([k]) => k));
  if (!detected.size) return "未指定";
  if (detected.size === 1) return [...detected][0];
  if (detected.has("胸") && detected.has("三头")) return "胸+三头";
  if (detected.has("背") && detected.has("二头")) return "背+二头";
  if (detected.has("肩") && detected.has("核心")) return "肩+核心";
  if (detected.has("腿") && detected.has("肩")) return "腿+肩";
  if (detected.has("腿") && detected.has("臀")) return "腿+臀";
  if (detected.has("胸") && detected.has("肩") && detected.has("三头")) return "胸+肩+三头";
  if (detected.size >= 4) return "全身";
  const top2 = [...detected].sort((a, b) => scores[b] - scores[a]).slice(0, 2);
  return top2.join("+");
}

/**
 * @param aiText 最后一条 AI 回复
 * @param userQuestion 最近一条用户提问(用于推断单日 vs 周计划 + 部位)
 */
export function parseAiPlanSmart(aiText: string, userQuestion = ""): ParsedPlan {
  const lines = aiText.split("\n");
  const dayMarkers: { lineIdx: number; widx: number; isRest: boolean; muscle: string }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const info = detectWeekday(lines[i].trim());
    if (info) dayMarkers.push({ lineIdx: i, ...info });
  }

  // 用户明确说"一天/单日"→ 强制单日
  const forceSingle = ["一天", "单日", "当天", "今天", "明天", "一次", "一日"].some((k) => userQuestion.includes(k));
  const isRealWeekly = dayMarkers.length >= 2 && !forceSingle;

  if (!isRealWeekly) {
    // 单日(也覆盖只有 1 个天标题 / 没天标题)
    const exercises: ParsedExercise[] = [];
    const seen = new Set<string>();
    for (const line of lines) {
      const ex = parseExerciseLine(line.trim());
      if (ex && !seen.has(ex.name)) {
        exercises.push(ex);
        seen.add(ex.name);
      }
    }
    if (!exercises.length) return { plan_type: "single", days_data: {} };
    // 部位推断:先从用户提问+AI 标题区(前 800 字)按关键词计数
    const partKws: Record<string, string[]> = {
      胸: ["胸"], 背: ["背"],
      腿: ["腿", "股四头", "股二头", "腘绳"],
      臀: ["臀", "屁股"],
      肩: ["肩", "三角肌"],
      二头: ["二头", "肱二头"],
      三头: ["三头", "肱三头"],
      核心: ["核心", "腹肌", "卷腹"],
      手臂: ["手臂", "胳膊"],
    };
    const titleZone = userQuestion + "\n" + aiText.slice(0, 800);
    const titleScores: Record<string, number> = {};
    for (const [p, kws] of Object.entries(partKws)) {
      let s = 0;
      for (const kw of kws) s += titleZone.split(kw).length - 1;
      if (s > 0) titleScores[p] = s;
    }
    let muscle = "未指定";
    const sorted = Object.entries(titleScores).sort((a, b) => b[1] - a[1]);
    if (sorted.length === 1) muscle = sorted[0][0];
    else if (sorted.length > 1) {
      const top2 = sorted[1][1];
      const top1 = sorted[0][1];
      if (top2 >= 1 && top2 >= top1 * 0.25) muscle = `${sorted[0][0]}+${sorted[1][0]}`;
      else muscle = sorted[0][0];
    }
    if (muscle === "未指定") muscle = guessMuscleFromExercises(exercises);
    return {
      plan_type: "single",
      days_data: { single: { muscle_group: muscle, is_rest: false, exercises } },
    };
  }

  const daysData: Record<number, DayInfo> = {};
  for (let mi = 0; mi < dayMarkers.length; mi++) {
    const { lineIdx, widx, isRest, muscle } = dayMarkers[mi];
    const nextIdx = mi + 1 < dayMarkers.length ? dayMarkers[mi + 1].lineIdx : lines.length;
    if (isRest) {
      daysData[widx] = { muscle_group: "休息", is_rest: true, exercises: [] };
    } else {
      const dayEx: ParsedExercise[] = [];
      const seen = new Set<string>();
      for (let j = lineIdx + 1; j < nextIdx; j++) {
        const ex = parseExerciseLine(lines[j].trim());
        if (ex && !seen.has(ex.name)) {
          dayEx.push(ex);
          seen.add(ex.name);
        }
      }
      const m = muscle === "未指定" && dayEx.length ? guessMuscleFromExercises(dayEx) : muscle;
      daysData[widx] = { muscle_group: m, is_rest: false, exercises: dayEx };
    }
  }
  const validDays = Object.values(daysData).filter((d) => d.exercises.length || d.is_rest);
  if (validDays.length >= 2) {
    for (let w = 0; w < 7; w++) {
      if (!(w in daysData)) daysData[w] = { muscle_group: "休息", is_rest: true, exercises: [] };
    }
    const stringKeyed: Record<string, DayInfo> = {};
    for (let w = 0; w < 7; w++) stringKeyed[String(w)] = daysData[w];
    return { plan_type: "weekly", days_data: stringKeyed };
  }
  // 只有 1 天
  const first = Object.values(daysData)[0];
  if (first) return { plan_type: "single", days_data: { single: first } };
  return { plan_type: "single", days_data: {} };
}

// ============ 伤病预警 ============
export interface InjuryWarning { level: "high" | "medium"; message: string }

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

export function checkInjuryRisk(notes: string): InjuryWarning[] {
  if (!notes) return [];
  const sentences = notes.split(/[，。；！？,;!?\n]/).map((s) => s.trim()).filter(Boolean);
  const out: InjuryWarning[] = [];
  const reported = new Set<string>();
  for (const sentence of sentences) {
    for (const [body, kws] of Object.entries(BODY_PARTS)) {
      if (!kws.some((k) => sentence.includes(k))) continue;
      for (const [disc, dkws] of Object.entries(DISCOMFORTS)) {
        if (!dkws.some((k) => sentence.includes(k))) continue;
        const key = `${body}-${disc}`;
        if (reported.has(key)) continue;
        reported.add(key);
        switch (disc) {
          case "异响":
            out.push({ level: "high", message: `🚨 训练备注中提到「${body}部出现异响」。建议:① 立即停止该动作 ② 24-48小时内观察是否伴随疼痛 ③ 如反复出现或加重,前往「伤病筛查」或就医检查 ④ 下次训练前充分热身,避免该动作或减重 50%` });
            break;
          case "疼痛":
            out.push({ level: "high", message: `🚨 训练备注中提到「${body}部疼痛」。建议:① 立即停止训练该部位 ② 应用 RICE 原则 ③ 24小时内观察,如疼痛持续或加重请就医 ④ 强烈建议前往「伤病筛查」详细描述症状` });
            break;
          case "受伤":
            out.push({ level: "high", message: `🚨 训练备注中显示「${body}部疑似受伤」。立即:① 停止训练 ② RICE 原则(休息+冰敷15分钟+加压+抬高) ③ 如有明显肿胀或无法承重,请立即就医 ④ 前往「伤病筛查」获取详细康复建议` });
            break;
          case "麻木":
            out.push({ level: "high", message: `🚨 训练备注中提到「${body}部麻木」。可能是神经压迫或循环问题。建议:① 立即停止训练 ② 检查训练姿势 ③ 如麻木持续超 30 分钟请就医` });
            break;
          case "抽搐":
            out.push({ level: "high", message: `🚨 训练备注中提到「${body}部抽搐/痉挛」。原因可能是:电解质失衡、训练强度过大、脱水、肌肉过度疲劳、热身不足。措施:停止训练→缓慢拉伸→按摩→补电解质。如反复发作请就医。` });
            break;
          default:
            out.push({ level: "medium", message: `⚠️ 训练备注中提到「${body}部${disc}」。建议加强热身、控制重量、关注恢复。` });
        }
      }
    }
  }
  return out;
}
