"use server";
import { revalidatePath } from "next/cache";
import { addRating, likeRating, addSupplementCycle, endSupplementCycle, addBrandUnverified, addProductUnverified, verifyProduct } from "@/lib/supplements";
import { localTodayIso } from "@/lib/dates";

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
