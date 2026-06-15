"use server";
import { revalidatePath } from "next/cache";
import { addRating, likeRating, addSupplementCycle, endSupplementCycle, addBrandUnverified, addProductUnverified, verifyProduct, getActiveStack, deleteSupplementCycle, updateStackAiTag } from "@/lib/supplements";
import { localTodayIso } from "@/lib/dates";
import { chat, isConfigured } from "@/lib/deepseek";
import { buildUserMemoryPrompt } from "@/lib/memory";

function num(v: FormDataEntryValue | null, def = 0): number {
  if (v === null || v === "") return def;
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}
function s(v: FormDataEntryValue | null): string {
  return v === null ? "" : String(v);
}

export async function submitRatingAction(formData: FormData) {
  const productId = num(formData.get("productId"));
  if (!productId) return;
  const review = s(formData.get("review")).trim();
  if (!review) return;
  await addRating({
    productId,
    userName: s(formData.get("userName")) || "匿名用户",
    flavor: s(formData.get("flavor")) || undefined,
    review,
    dim1Score: num(formData.get("dim1"), 7),
    dim2Score: num(formData.get("dim2"), 7),
    dim3Score: num(formData.get("dim3"), 7),
    dim4Score: num(formData.get("dim4"), 7),
    dim5Score: num(formData.get("dim5"), 7),
  });
  revalidatePath("/supplements");
}

export async function likeRatingAction(formData: FormData) {
  const id = num(formData.get("id"));
  if (!id) return;
  await likeRating(id);
  revalidatePath("/supplements");
}

export async function startCycleAction(formData: FormData) {
  const productName = s(formData.get("productName"));
  const category = s(formData.get("category"));
  const brand = s(formData.get("brand"));
  const startDate = s(formData.get("startDate"));
  if (!productName || !category || !startDate) return;
  await addSupplementCycle({
    productName, category, brand,
    startDate,
    dosage: s(formData.get("dosage")) || undefined,
    notes: s(formData.get("notes")) || undefined,
  });
  revalidatePath("/supplements");
}

export async function endCycleAction(formData: FormData) {
  const id = num(formData.get("id"));
  if (!id) return;
  await endSupplementCycle(id, localTodayIso(), s(formData.get("endNote")) || undefined);
  revalidatePath("/supplements");
}

// ===== 提交新产品 (Tab 5) =====
export async function submitProductAction(formData: FormData) {
  const mode = s(formData.get("brandMode")); // "existing" | "new"
  let brandId = num(formData.get("brandId"));
  if (mode === "new") {
    const nameCn = s(formData.get("newBrandName")).trim();
    if (!nameCn) return;
    const b = await addBrandUnverified({
      nameCn,
      nameEn: s(formData.get("newBrandNameEn")),
      country: s(formData.get("newBrandCountry")),
      description: s(formData.get("newBrandDesc")),
      logoEmoji: s(formData.get("newBrandEmoji")) || "🏷",
    });
    brandId = b.id;
  }
  if (!brandId) return;
  const seriesName = s(formData.get("seriesName")).trim();
  if (!seriesName) return;
  await addProductUnverified({
    brandId,
    seriesName,
    category: s(formData.get("category")),
    subcategory: s(formData.get("subcategory")),
    description: s(formData.get("description")),
    keyFeatures: s(formData.get("keyFeatures")).split("\n").map((x) => x.trim()).filter(Boolean),
    certifications: s(formData.get("certifications")).split("/").map((x) => x.trim()).filter(Boolean),
    refPriceMin: num(formData.get("refPriceMin"), 0),
    refPriceMax: num(formData.get("refPriceMax"), 0),
    sizes: s(formData.get("sizes")).split("/").map((x) => x.trim()).filter(Boolean),
    flavors: s(formData.get("flavors")).split("/").map((x) => x.trim()).filter(Boolean),
    usageTiming: s(formData.get("usageTiming")),
    dosage: s(formData.get("dosage")),
    cautions: s(formData.get("cautions")),
    submittedBy: s(formData.get("submitter")) || "匿名",
  });
  revalidatePath("/supplements");
}

export async function verifyProductAction(formData: FormData) {
  const id = num(formData.get("id"));
  if (!id) return;
  await verifyProduct(id);
  revalidatePath("/supplements");
}

// ===== 我的补剂使用清单 =====
export async function addToMyStackAction(formData: FormData) {
  const productName = s(formData.get("productName")).trim();
  if (!productName) return;
  await addSupplementCycle({
    productName,
    brand: s(formData.get("brand")) || undefined,
    category: s(formData.get("category")) || undefined,
    startDate: localTodayIso(),
    dosage: s(formData.get("dosage")) || undefined,
    notes: s(formData.get("notes")) || undefined,
  });
  revalidatePath("/supplements");
  revalidatePath("/training");
}

export async function removeFromMyStackAction(formData: FormData) {
  const id = num(formData.get("id"));
  if (!id) return;
  await deleteSupplementCycle(id);
  revalidatePath("/supplements");
  revalidatePath("/training");
}

/**
 * AI 三分类: 推荐 (recommend) / 安慰 (placebo) / 不符合 (mismatch)
 * 基于用户档案 + 在用补剂清单,逐条标记
 */
export async function analyzeMyStackAction() {
  const list = await getActiveStack();
  if (list.length === 0) return;

  if (!isConfigured()) {
    // 简单启发式 mock
    for (const item of list) {
      const name = `${item.productName} ${item.brand ?? ""}`.toLowerCase();
      let tag = "recommend";
      let reason = "未配置 DEEPSEEK_API_KEY,这是示例分类。乳清蛋白、肌酸科学证据强 → 推荐";
      if (/bcaa|β-丙氨酸|谷氨酰胺/i.test(name)) {
        tag = "placebo";
        reason = "示例: BCAA / 谷氨酰胺等临床证据有限,日常蛋白足够时性价比低";
      }
      if (/燃脂|脂肪燃烧|fat burner/i.test(name)) {
        tag = "mismatch";
        reason = "示例: 燃脂剂往往含咖啡因/育亨宾,对训练人群效果不显著,可能影响心率";
      }
      await updateStackAiTag(item.id, tag, reason);
    }
    revalidatePath("/supplements");
    return;
  }

  const memory = await buildUserMemoryPrompt();
  const items = list.map((s) => `id=${s.id}|name=${s.productName}|brand=${s.brand ?? ""}|cat=${s.category ?? ""}|dosage=${s.dosage ?? ""}`).join("\n");
  const raw = await chat({
    messages: [
      {
        role: "system",
        content:
          memory +
          "\n\n你现在是 FitAI 的补剂顾问。原则: 不卖货 / 数据驱动 / 个体化 / 可申诉。\n" +
          "针对用户传入的补剂清单,严格按 JSON 数组输出三分类,严格只输出 JSON,不要 markdown 包裹。",
      },
      {
        role: "user",
        content:
          `下面是我的在用补剂清单(每行格式 id=N|name=...|brand=...|cat=...|dosage=...):\n${items}\n\n` +
          `请输出 JSON 数组,每项:\n` +
          `{ "id": 数字, "tag": "recommend|placebo|mismatch", "reason": "1-2 句解释" }\n` +
          `tag 含义: recommend=科学证据强且适合我; placebo=证据弱可省钱; mismatch=对我有冲突/风险。`,
      },
    ],
    responseFormat: "json_object",
    temperature: 0.3,
  });

  let parsed: any[] = [];
  try {
    let text = raw.trim();
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fence) text = fence[1];
    const obj = JSON.parse(text);
    parsed = Array.isArray(obj) ? obj : Array.isArray(obj.results) ? obj.results : [];
  } catch {
    console.error("[supplements analyze] parse failed:", raw.slice(0, 200));
    return;
  }
  for (const item of parsed) {
    if (!item.id) continue;
    await updateStackAiTag(Number(item.id), String(item.tag ?? ""), String(item.reason ?? ""));
  }
  revalidatePath("/supplements");
}
