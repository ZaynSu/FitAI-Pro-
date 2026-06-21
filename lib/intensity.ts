// 力量训练专用强度模型 - PRD 6.3
// 容量 = Σ(weight × reps)
// 相对强度 = 主动作最大重量 / 用户 PR (e1RM)
// 频率 = 周内训练同肌群次数
// 恢复时间预测: 按肌群差异化

export type Muscle = "胸" | "背" | "肩" | "三头" | "二头" | "前臂" | "腹" | "下背" | "臀" | "股四" | "腘绳" | "小腿" | "其他";

export const MUSCLE_LIST: Muscle[] = [
  "胸", "背", "肩", "三头", "二头", "前臂",
  "腹", "下背", "臀", "股四", "腘绳", "小腿", "其他",
];

/** 各肌群配色 — 进步曲线按部位分色(同部位对比才有意义) */
export const MUSCLE_COLORS: Record<Muscle, string> = {
  胸: "#ff5757",   // 红
  背: "#00f5a0",   // 绿
  三头: "#00d9f5", // 蓝
  二头: "#c8b6ff", // 浅紫(代替"黑",深色背景上可见)
  肩: "#ffaa3c",   // 橙
  股四: "#7b61ff", // 紫
  腘绳: "#ff79b4", // 粉
  臀: "#ff9d3c",   // 橙红
  小腿: "#5ad1e6", // 青
  前臂: "#a0e060", // 黄绿
  腹: "#ffe066",   // 黄
  下背: "#e0856b", // 砖红
  其他: "#8ca0b8", // 灰
};

/** 各肌群【可再高强度训练】间隔上限 (小时)。
 *  注意:这不是"完全恢复"(那要更久),而是"恢复到能再次高强度训练"的时间 —
 *  肌肉蛋白合成 24-48h 达峰,所以大肌群练到力竭也约 2 天即可再练。
 *  实际值会按本次疲劳度在 [下限, 上限] 间缩放,见 predictRecoveryHours。 */
export const RECOVERY_HOURS: Record<Muscle, number> = {
  胸: 48, 背: 52, 股四: 56, 腘绳: 48, 臀: 44,
  肩: 36, 三头: 28, 二头: 28, 前臂: 16, 小腿: 28,
  腹: 18, 下背: 36, 其他: 36,
};

const BIG_MUSCLES: Muscle[] = ["胸", "背", "股四", "腘绳", "臀"];

/**
 * 按本次训练疲劳度预测"下次可高强度训练"的间隔。
 * 轻量训练(几组)→ 接近下限;练到力竭/大容量 → 接近上限。
 * 例:4 组卧推(疲劳~3.5) → 约 30h;练到力竭(疲劳~8) → 约 42h。
 */
export function predictRecoveryHours(muscle: Muscle, fatigueLevel: number): number {
  const max = RECOVERY_HOURS[muscle];
  const min = BIG_MUSCLES.includes(muscle) ? 20 : 10; // 大肌群最少约 1 天,小肌群约半天
  const t = Math.max(0, Math.min(10, fatigueLevel)) / 10;
  return Math.round(min + (max - min) * t);
}

/** 动作名 → 主要肌群推断(优先级从精确到泛化) */
const MUSCLE_RULES: { kws: string[]; muscle: Muscle }[] = [
  { kws: ["卧推", "推胸", "夹胸", "飞鸟", "胸"], muscle: "胸" },
  { kws: ["下拉", "划船", "引体", "硬拉", "背", "面拉", "屈臂"], muscle: "背" },
  { kws: ["肩推", "推举", "侧平举", "前平举", "肩", "三角"], muscle: "肩" },
  { kws: ["三头", "下压", "臂屈伸", "颈后"], muscle: "三头" },
  // 腘绳(腿弯举/勾腿)必须排在二头之前 —— 否则"腿弯举"会命中二头的"弯举"关键词
  { kws: ["腿弯举", "腿后", "腘绳", "勾腿", "俯卧腿弯举", "坐姿腿弯举"], muscle: "腘绳" },
  { kws: ["二头", "弯举"], muscle: "二头" },
  { kws: ["前臂"], muscle: "前臂" },
  { kws: ["卷腹", "腹", "平板", "悬挂举腿", "俄罗斯转体", "山羊"], muscle: "腹" },
  { kws: ["下背", "罗马椅"], muscle: "下背" },
  { kws: ["臀冲", "臀桥", "臀推", "臀"], muscle: "臀" },
  { kws: ["深蹲", "蹲", "腿举", "蹬腿", "腿屈伸", "弓步", "保加利亚"], muscle: "股四" },
  { kws: ["提踵", "小腿"], muscle: "小腿" },
];

export function inferMuscleFromName(name: string): Muscle {
  for (const r of MUSCLE_RULES) {
    if (r.kws.some((k) => name.includes(k))) return r.muscle;
  }
  return "其他";
}

// 徒手/自重动作关键词 — 这些动作打卡时不填重量,只记次数/时长
const BODYWEIGHT_KWS = [
  "俯卧撑", "平板支撑", "卷腹", "仰卧起坐", "臀桥", "臀冲", "徒手深蹲", "深蹲跳",
  "登山者", "波比", "引体", "双杠臂屈伸", "悬挂举腿", "悬垂举腿", "山羊挺身",
  "猫牛", "桥式", "鸽子式", "婴儿式", "下犬", "战士", "树式", "船式", "拉伸",
  "平板", "支撑", "卷体", "俄罗斯转体",
];

/** 判断动作是否为徒手/自重(打卡免重量) */
export function isBodyweight(name: string): boolean {
  if (!name) return false;
  return BODYWEIGHT_KWS.some((kw) => name.includes(kw));
}

/** Epley 公式估算 1RM (用最近一组的真实数据) */
export function estimate1RM(weight: number, reps: number): number {
  if (reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export interface SetInput {
  exerciseName: string;
  weightKg: number;
  reps: number;
  done?: boolean;
}

export interface MuscleVolume {
  muscle: Muscle;
  volume: number;        // kg·rep
  workingSets: number;
  recoveryHours: number;
  fatigueLevel: number;  // 0-10
}

export interface SessionIntensity {
  totalVolume: number;
  totalWorkingSets: number;
  relIntensity: number | null;
  loadGrade: "不足" | "合理" | "过载";
  muscleStats: MuscleVolume[];
}

/** 单次训练:容量+强度+按肌群疲劳 */
export function computeSessionIntensity(sets: SetInput[], userPR1RM: Record<string, number> = {}): SessionIntensity {
  // 工作组: 完成 + 有次数。徒手动作 weightKg=0 也算(只看次数),负重动作要求 weight>0。
  const working = sets.filter((s) => {
    if (!(s.done ?? true) || s.reps <= 0) return false;
    return s.weightKg > 0 || isBodyweight(s.exerciseName);
  });

  const byMuscle = new Map<Muscle, { volume: number; workingSets: number }>();
  for (const s of working) {
    const m = inferMuscleFromName(s.exerciseName);
    const v = byMuscle.get(m) ?? { volume: 0, workingSets: 0 };
    v.volume += s.weightKg * s.reps;
    v.workingSets += 1;
    byMuscle.set(m, v);
  }

  // 疲劳度:单肌群 <=8 组线性 0-7, 9-15 组 7-9, >15 组 9-10 过载
  const fatigueOf = (n: number) => {
    if (n <= 8) return Math.min(7, (n / 8) * 7);
    if (n <= 15) return 7 + ((n - 8) / 7) * 2;
    return Math.min(10, 9 + (n - 15) / 10);
  };

  const muscleStats: MuscleVolume[] = [...byMuscle.entries()]
    .map(([m, v]) => {
      const fatigueLevel = Number(fatigueOf(v.workingSets).toFixed(1));
      return {
        muscle: m,
        volume: v.volume,
        workingSets: v.workingSets,
        // 恢复时间按本次疲劳度动态预测,而非固定满负荷上限
        recoveryHours: predictRecoveryHours(m, fatigueLevel),
        fatigueLevel,
      };
    })
    .sort((a, b) => b.volume - a.volume);

  const totalVolume = working.reduce((acc, s) => acc + s.weightKg * s.reps, 0);

  // 主动作 = volume 最高的动作 → 相对强度 vs PR
  let relIntensity: number | null = null;
  if (working.length) {
    const exVol = new Map<string, number>();
    for (const s of working) exVol.set(s.exerciseName, (exVol.get(s.exerciseName) ?? 0) + s.weightKg * s.reps);
    const main = [...exVol.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const mainTopWeight = Math.max(...working.filter((s) => s.exerciseName === main).map((s) => s.weightKg));
    const pr = userPR1RM[main];
    if (pr && pr > 0) relIntensity = mainTopWeight / pr;
  }

  let loadGrade: "不足" | "合理" | "过载";
  if (working.length < 10) loadGrade = "不足";
  else if (working.length <= 25) loadGrade = "合理";
  else loadGrade = "过载";

  return {
    totalVolume: Math.round(totalVolume),
    totalWorkingSets: working.length,
    relIntensity,
    loadGrade,
    muscleStats,
  };
}

/** 疲劳度 0-10 → HSL 色: 0 青蓝 → 5 黄 → 10 红 */
export function fatigueColor(level: number): string {
  const t = Math.max(0, Math.min(10, level)) / 10;
  const h = 200 - 200 * t;
  return `hsl(${h.toFixed(0)} 80% 50%)`;
}

/** 多次训练的频率统计:返回 {muscle: 周内次数} */
export function computeWeeklyFrequency(sessions: Array<{ sessionDate: string; exercisesData: string }>, daysBack = 7): Record<Muscle, number> {
  const sinceMs = Date.now() - daysBack * 86400000;
  const counts: Record<Muscle, number> = Object.fromEntries(MUSCLE_LIST.map((m) => [m, 0])) as any;
  for (const s of sessions) {
    const d = new Date(s.sessionDate + "T00:00:00").getTime();
    if (d < sinceMs) continue;
    try {
      const exs = JSON.parse(s.exercisesData);
      const muscleSet = new Set<Muscle>();
      for (const ex of exs) muscleSet.add(inferMuscleFromName(ex.name ?? ""));
      for (const m of muscleSet) counts[m]++;
    } catch {}
  }
  return counts;
}

/** 从已有 PR 表构建 {exerciseName: e1RM} 映射 */
export function buildPRMap(prs: Array<{ exerciseName: string; e1rm: number }>): Record<string, number> {
  const m: Record<string, number> = {};
  for (const p of prs) {
    if (!m[p.exerciseName] || p.e1rm > m[p.exerciseName]) m[p.exerciseName] = p.e1rm;
  }
  return m;
}
