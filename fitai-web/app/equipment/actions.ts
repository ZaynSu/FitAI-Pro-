"use server";
import { revalidatePath } from "next/cache";
import {
  addEquipRating, likeEquipRating,
  addEquipBrandUnverified, addEquipProductUnverified, verifyEquipProduct,
} from "@/lib/equip-store";

function num(v: FormDataEntryValue | null, def = 0): number {
  if (v === null || v === "") return def;
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}
function s(v: FormDataEntryValue | null): string {
  return v === null ? "" : String(v);
}

// ===== 我要打分(社区五维评分) =====
export async function submitEquipRatingAction(formData: FormData) {
  const productId = num(formData.get("productId"));
  if (!productId) return;
  const review = s(formData.get("review")).trim();
  if (!review) return;
  await addEquipRating({
    productId,
    userName: s(formData.get("userName")) || "匿名用户",
    review,
    dim1Score: num(formData.get("dim1"), 7),
    dim2Score: num(formData.get("dim2"), 7),
    dim3Score: num(formData.get("dim3"), 7),
    dim4Score: num(formData.get("dim4"), 7),
    dim5Score: num(formData.get("dim5"), 7),
  });
  revalidatePath("/equipment");
}

export async function likeEquipRatingAction(formData: FormData) {
  const id = num(formData.get("id"));
  if (!id) return;
  await likeEquipRating(id);
  revalidatePath("/equipment");
}

// ===== 提交新装备 =====
export async function submitEquipProductAction(formData: FormData) {
  const mode = s(formData.get("brandMode"));
  let brandId = num(formData.get("brandId"));
  if (mode === "new") {
    const nameCn = s(formData.get("newBrandName")).trim();
    if (!nameCn) return;
    const b = await addEquipBrandUnverified({
      nameCn,
      nameEn: s(formData.get("newBrandNameEn")),
      country: s(formData.get("newBrandCountry")),
      description: s(formData.get("newBrandDesc")),
      logoEmoji: s(formData.get("newBrandEmoji")) || "🔧",
    });
    brandId = b.id;
  }
  if (!brandId) return;
  const seriesName = s(formData.get("seriesName")).trim();
  if (!seriesName) return;
  await addEquipProductUnverified({
    brandId,
    seriesName,
    category: s(formData.get("category")),
    description: s(formData.get("description")),
    pros: s(formData.get("pros")).split("\n").map((x) => x.trim()).filter(Boolean),
    cons: s(formData.get("cons")).split("\n").map((x) => x.trim()).filter(Boolean),
    priceRange: s(formData.get("priceRange")),
    submittedBy: s(formData.get("submitter")) || "匿名",
  });
  revalidatePath("/equipment");
}

export async function verifyEquipProductAction(formData: FormData) {
  const id = num(formData.get("id"));
  if (!id) return;
  await verifyEquipProduct(id);
  revalidatePath("/equipment");
}
