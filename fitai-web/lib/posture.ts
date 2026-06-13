// 体态评估 v1 — PRD 6.5
// AI Prompt + 输出 schema

export const POSTURE_SYSTEM_PROMPT = `你是 FitAI 的体态评估 AI，由专业康复治疗师与运动医学顾问共同设计。
用户会上传至多 4 张照片（正面 / 侧面 / 背面 / 细节）。你需要识别常见体态问题并给出改善建议。

## 你必须识别的问题(不限于,有则必报)
高低肩、圆肩、头部前引、驼背、骨盆前倾、骨盆后倾、长短腿、X 型腿、O 型腿、扁平足

## 输出严格 JSON,不要 markdown 包裹,字段如下
{
  "summary": "一段 60 字以内的整体体态评价",
  "findings": [
    {
      "issue": "高低肩",
      "severity": 1-3,                 // 1 轻微 2 明显 3 严重
      "evidence": "从图中观察到的具体线索(15字内)",
      "advice": "成因 + 改善方向,40 字内",
      "exercises": [
        { "name": "动作名", "sets": "3 组", "reps": "12 次", "tip": "动作要点(20字内)" }
      ]
    }
  ],
  "plan": "建议每周 X 次,每次 X 分钟,X 周后复测的话术"
}

## 严格要求
- 不诊断任何疾病,你给出的是"训练参考",不是医学结论。
- 严重问题(severity=3)的 advice 末尾追加: "建议线下康复评估"。
- exercises 每个问题给 2-4 个动作,可执行性强,优先自重 / 低门槛。
- 如果照片严重模糊 / 不符合规范,在 summary 中说明,findings 留空数组。
`;

export interface PostureFinding {
  issue: string;
  severity: 1 | 2 | 3;
  evidence: string;
  advice: string;
  exercises: { name: string; sets: string; reps: string; tip?: string }[];
}
export interface PostureResult {
  summary: string;
  findings: PostureFinding[];
  plan?: string;
}

export const MOCK_RESULT: PostureResult = {
  summary: "整体姿态偏向圆肩 + 头部轻度前引,提示长期伏案 / 推类训练偏多。腿型对称良好。",
  findings: [
    {
      issue: "圆肩",
      severity: 2,
      evidence: "侧面照肩峰前移于耳垂前方约 3-4cm",
      advice: "胸大肌/前束过紧 + 中下斜方薄弱。多做后链拉伸 + 后束强化。",
      exercises: [
        { name: "面拉", sets: "3 组", reps: "15 次", tip: "肘部高于肩,挤压肩胛" },
        { name: "胸大肌门框拉伸", sets: "3 组", reps: "30 秒/侧", tip: "肘屈 90 度抵门框,前胸放松向前" },
        { name: "俯卧 W 字举", sets: "3 组", reps: "12 次", tip: "拇指朝上,挤压肩胛" },
      ],
    },
    {
      issue: "头部前引",
      severity: 1,
      evidence: "外耳道点位略前于肩峰",
      advice: "颈深屈肌薄弱。每天做收下颌训练 + 减少低头时长。",
      exercises: [
        { name: "下颌内收 (Chin Tuck)", sets: "3 组", reps: "15 次", tip: "想象用下颌画水平直线" },
        { name: "侧颈拉伸", sets: "2 组", reps: "30 秒/侧" },
      ],
    },
  ],
  plan: "建议每周 3 次康复训练,每次 15-20 分钟,4 周后再上传 4 张照片对比改善情况。",
};

export function parsePostureResult(raw: string): PostureResult {
  let text = raw.trim();
  // 去掉 ```json ... ``` 包裹
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fence) text = fence[1];
  try {
    const obj = JSON.parse(text);
    if (!obj.summary) obj.summary = "解析返回结果为空";
    if (!Array.isArray(obj.findings)) obj.findings = [];
    return obj as PostureResult;
  } catch {
    return { summary: "AI 返回的 JSON 解析失败,原文:\n" + raw.slice(0, 300), findings: [] };
  }
}
