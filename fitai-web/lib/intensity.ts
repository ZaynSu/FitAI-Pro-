// 力量训练专用强度模型 — PRD 6.3
// 公式: 强度 = 容量 × 相对强度 × 频率
//   容量 = Σ(weight × reps)
//   相对强度 = 主动作重量 / 用户 PR(e1RM)
//   频率 = 周内训练同肌群次数

export type Muscle =
  | "胸" | "背" | "肩" | "三头" | "二头" | "前臂"
  | "腹" | "下背" | "臀" | "股四" | "腘绳" | "小腿" | "其他";

export const MUSCLE_LIST: Muscle[] = [
  "胸", "背", "肩", "三头", "二头", "前臂",
  "腹", "下背", "臀", "股四", "腘绳", "小腿", "其他",
];

// 大/小肌群恢复时间 (小时)
const RECOVERY_HOURS: Record<Muscle, number> = {
  胸: 60, 背: 60, 股四: 60, 腘绳: 60, 臀: 60,        // 大肌群
  肩: 48, 三头: 36, 二头: 36, 前臂: 24, 小腿: 36,    // 小肌群
  腹: 24, 下背: 48, 其他: 48,
};

export interface SetInput {
  exerciseName: string;
  primaryMuscle: Muscle;
  weightKg: number;
  reps: number;
  isWarmup?: boolean;
  rpe?: number;
}

export interface MuscleVolume {
  muscle: Muscle;
  volume: number;        // kg·rep
  workingSets: number;
  recoveryHours: number;
  fatigueLevel: number;  // 0-10 颜色分级
}

/** Epley 公式估算 1RM */
export function estimate1RM(weight: number, reps: number) {
  if (reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

/** 计算本次训练每肌群容量 + 疲劳度 */
export function computeSessionIntensity(sets: SetInput[], userPR1RM: Record<string, number> = {}) {
  const working = sets.filter((s) => !s.isWarmup);

  const byMuscle = new Map<Muscle, { volume: number; workingSets: number }>();
  for (const s of working) {
    const m = s.primaryMuscle;
    const v = byMuscle.get(m) ?? { volume: 0, workingSets: 0 };
    v.volume += s.weightKg * s.reps;
    v.workingSets += 1;
    byMuscle.set(m, v);
  }

  // 疲劳度 0-10 经验校准:
  //   单肌群 <8 组: 线性 0-7
  //   8-15 组: 7-9
  //   >15 组: 9-10 (过载)
  const fatigueOf = (workingSets: number) => {
    if (workingSets <= 8) return Math.min(7, (workingSets / 8) * 7);
    if (workingSets <= 15) return 7 + ((workingSets - 8) / 7) * 2;
    return Math.min(10, 9 + (workingSets - 15) / 10);
  };

  const muscleStats: MuscleVolume[] = Array.from(byMuscle.entries()).map(([m, v]) => ({
    muscle: m,
    volume: v.volume,
    workingSets: v.workingSets,
    recoveryHours: RECOVERY_HOURS[m],
    fatigueLevel: Number(fatigueOf(v.workingSets).toFixed(1)),
  })).sort((a, b) => b.volume - a.volume);

  const totalVolume = working.reduce((acc, s) => acc + s.weightKg * s.reps, 0);

  // 相对强度: 主动作 = volume 最高的动作 / 该用户 PR
  let relIntensity: number | null = null;
  if (working.length) {
    const exerciseVolume = new Map<string, number>();
    for (const s of working) {
      exerciseVolume.set(s.exerciseName, (exerciseVolume.get(s.exerciseName) ?? 0) + s.weightKg * s.reps);
    }
    const main = [...exerciseVolume.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const mainTopWeight = Math.max(...working.filter((s) => s.exerciseName === main).map((s) => s.weightKg));
    const pr = userPR1RM[main];
    if (pr && pr > 0) relIntensity = mainTopWeight / pr;
  }

  // 训练负荷分级
  let loadGrade: "不足" | "合理" | "过载";
  const totalWorkingSets = working.length;
  if (totalWorkingSets < 10) loadGrade = "不足";
  else if (totalWorkingSets <= 25) loadGrade = "合理";
  else loadGrade = "过载";

  return {
    totalVolume: Math.round(totalVolume),
    totalWorkingSets,
    relIntensity,
    loadGrade,
    muscleStats,
  };
}

/** 疲劳度 0-10 → CSS HSL 颜色: 0 蓝青 → 5 黄 → 10 红 */
export function fatigueColor(level: number) {
  const t = Math.max(0, Math.min(10, level)) / 10;
  // 蓝 (200) → 红 (0)
  const h = 200 - 200 * t;
  const s = 80;
  const l = 50;
  return `hsl(${h.toFixed(0)} ${s}% ${l}%)`;
}
