// 体态评估 — 客户端函数(原 Server Action,静态导出无服务端)。
// 照片在浏览器侧转 base64 直接喂视觉 AI(经 CapacitorHttp 原生直发千问 VL),
// 结果(文本+findings)存进手机本地 IndexedDB。页面不回显照片,故不持久化图片。
import { insert, deleteMany } from "@/lib/local-db";
import { DEFAULT_USER_ID } from "@/lib/profile";
import { visionChat, isVisionConfigured } from "@/lib/deepseek";
import { POSTURE_SYSTEM_PROMPT, parsePostureResult, MOCK_RESULT } from "@/lib/posture";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error ?? new Error("读取图片失败"));
    r.readAsDataURL(file);
  });
}

export async function runPostureAssessment(formData: FormData): Promise<void> {
  const files = [
    formData.get("front") as File | null,
    formData.get("side") as File | null,
    formData.get("back") as File | null,
    formData.get("detail") as File | null,
  ];
  const present = files.filter((f): f is File => !!f && f.size > 0);
  if (present.length === 0) throw new Error("请至少上传一张照片");

  let result;
  let usedMock = false;
  if (isVisionConfigured()) {
    try {
      const dataUrls: string[] = [];
      for (const f of present) dataUrls.push(await fileToDataUrl(f));
      const raw = await visionChat({
        systemPrompt: POSTURE_SYSTEM_PROMPT,
        userPrompt: "下面是用户的体态照片(正面/侧面/背面/细节,可能不齐全)。请按 system 中定义的 JSON schema 输出。",
        images: dataUrls,
      });
      result = parsePostureResult(raw);
    } catch (e: any) {
      usedMock = true;
      result = {
        ...MOCK_RESULT,
        summary: `[AI 视觉调用失败,以下为示例结果] ${e?.message ?? e}\n\n` + MOCK_RESULT.summary,
      };
    }
  } else {
    usedMock = true;
    result = {
      ...MOCK_RESULT,
      summary:
        "📌 尚未配置视觉服务,以下为【示例结果】演示功能形态。\n" +
        "如需真实体态 AI 分析:去阿里云百炼申请通义千问 VL 的 API Key,\n" +
        "填入 NEXT_PUBLIC_VISION_API_KEY 后重新打包即可。\n\n" +
        MOCK_RESULT.summary,
    };
  }

  await insert("postureAssessment", {
    userId: DEFAULT_USER_ID,
    frontUrl: null,
    sideUrl: null,
    backUrl: null,
    detailUrl: null,
    findings: JSON.stringify(result.findings),
    summary: result.summary + (usedMock ? "\n\n(示例结果)" : ""),
    createdAt: new Date().toISOString(),
  });
}

export async function deleteAssessment(formData: FormData): Promise<void> {
  const id = Number(formData.get("id"));
  if (!id) return;
  await deleteMany("postureAssessment", { id });
}
