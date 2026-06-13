"use server";

import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { visionChat, isConfigured } from "@/lib/deepseek";
import { POSTURE_SYSTEM_PROMPT, parsePostureResult, MOCK_RESULT } from "@/lib/posture";

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads", "posture");

async function saveFile(f: File | null, prefix: string): Promise<string | null> {
  if (!f || f.size === 0) return null;
  if (!existsSync(UPLOAD_ROOT)) await mkdir(UPLOAD_ROOT, { recursive: true });
  const ext = (f.type.split("/")[1] || "jpg").replace(/[^a-z0-9]/gi, "");
  const fname = `${prefix}_${Date.now()}.${ext}`;
  const buf = Buffer.from(await f.arrayBuffer());
  await writeFile(path.join(UPLOAD_ROOT, fname), buf);
  return `/uploads/posture/${fname}`;
}

function fileToDataUrl(buf: Buffer, mime: string) {
  return `data:${mime};base64,${buf.toString("base64")}`;
}

export async function runPostureAssessment(formData: FormData) {
  const files = {
    front: formData.get("front") as File | null,
    side: formData.get("side") as File | null,
    back: formData.get("back") as File | null,
    detail: formData.get("detail") as File | null,
  };

  // 至少要 1 张照片
  const hasAny = Object.values(files).some((f) => f && f.size > 0);
  if (!hasAny) return;

  // 保存到磁盘
  const urls = {
    frontUrl: await saveFile(files.front, "front"),
    sideUrl: await saveFile(files.side, "side"),
    backUrl: await saveFile(files.back, "back"),
    detailUrl: await saveFile(files.detail, "detail"),
  };

  // 准备 data URL 给视觉模型
  let result;
  let usedMock = false;
  if (isConfigured()) {
    try {
      const dataUrls: string[] = [];
      for (const [k, f] of Object.entries(files) as [string, File | null][]) {
        if (f && f.size > 0) {
          const buf = Buffer.from(await f.arrayBuffer());
          dataUrls.push(fileToDataUrl(buf, f.type || "image/jpeg"));
        }
      }
      const raw = await visionChat({
        systemPrompt: POSTURE_SYSTEM_PROMPT,
        userPrompt:
          "下面是用户的体态照片(正面/侧面/背面/细节,可能不齐全)。请按 system 中定义的 JSON schema 输出。",
        images: dataUrls,
      });
      result = parsePostureResult(raw);
    } catch (e: any) {
      // 视觉模型不可用 → 退回到 mock + 错误提示
      usedMock = true;
      result = {
        ...MOCK_RESULT,
        summary: `[AI 视觉调用失败,以下为示例结果供 UI 预览] ${e.message}\n` + MOCK_RESULT.summary,
      };
    }
  } else {
    usedMock = true;
    result = MOCK_RESULT;
  }

  await prisma.postureAssessment.create({
    data: {
      userId: DEFAULT_USER_ID,
      frontUrl: urls.frontUrl,
      sideUrl: urls.sideUrl,
      backUrl: urls.backUrl,
      detailUrl: urls.detailUrl,
      findings: JSON.stringify(result.findings),
      summary: result.summary + (usedMock ? "\n\n(示例结果)" : ""),
    },
  });

  revalidatePath("/posture");
}

export async function deleteAssessment(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  await prisma.postureAssessment.delete({ where: { id } });
  revalidatePath("/posture");
}
