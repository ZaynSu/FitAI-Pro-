import type { Muscle } from "./intensity";

// 常见动作 → 主要肌群
export const EXERCISE_LIBRARY: { name: string; muscle: Muscle; compound?: boolean }[] = [
  // 胸
  { name: "杠铃卧推", muscle: "胸", compound: true },
  { name: "哑铃卧推", muscle: "胸", compound: true },
  { name: "上斜卧推", muscle: "胸", compound: true },
  { name: "下斜卧推", muscle: "胸", compound: true },
  { name: "哑铃飞鸟", muscle: "胸" },
  { name: "蝴蝶机夹胸", muscle: "胸" },
  { name: "双杠臂屈伸", muscle: "胸", compound: true },
  // 背
  { name: "硬拉", muscle: "背", compound: true },
  { name: "罗马尼亚硬拉", muscle: "腘绳", compound: true },
  { name: "引体向上", muscle: "背", compound: true },
  { name: "高位下拉", muscle: "背" },
  { name: "杠铃划船", muscle: "背", compound: true },
  { name: "哑铃单臂划船", muscle: "背" },
  { name: "坐姿划船", muscle: "背" },
  { name: "面拉", muscle: "肩" },
  // 肩
  { name: "杠铃推肩", muscle: "肩", compound: true },
  { name: "坐姿哑铃推肩", muscle: "肩", compound: true },
  { name: "侧平举", muscle: "肩" },
  { name: "反向飞鸟", muscle: "肩" },
  { name: "龙门架 Y 举", muscle: "肩" },
  // 手臂
  { name: "杠铃弯举", muscle: "二头" },
  { name: "哑铃弯举", muscle: "二头" },
  { name: "牧师凳弯举", muscle: "二头" },
  { name: "锤式弯举", muscle: "二头" },
  { name: "三头下压", muscle: "三头" },
  { name: "颈后臂屈伸", muscle: "三头" },
  { name: "窄距卧推", muscle: "三头", compound: true },
  // 腿
  { name: "深蹲", muscle: "股四", compound: true },
  { name: "前蹲", muscle: "股四", compound: true },
  { name: "腿举", muscle: "股四", compound: true },
  { name: "保加利亚分腿蹲", muscle: "股四", compound: true },
  { name: "腿屈伸", muscle: "股四" },
  { name: "腿弯举", muscle: "腘绳" },
  { name: "臀推", muscle: "臀", compound: true },
  { name: "小腿提踵", muscle: "小腿" },
  // 核心
  { name: "卷腹", muscle: "腹" },
  { name: "悬垂举腿", muscle: "腹" },
  { name: "平板支撑", muscle: "腹" },
];

export function exerciseToMuscle(name: string): Muscle {
  return (EXERCISE_LIBRARY.find((e) => e.name === name)?.muscle ?? "其他") as Muscle;
}
