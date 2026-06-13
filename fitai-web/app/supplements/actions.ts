"use server";
import { revalidatePath } from "next/cache";
import { addRating, likeRating, addSupplementCycle, endSupplementCycle } from "@/lib/supplements";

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
  await endSupplementCycle(id, new Date().toISOString().slice(0, 10), s(formData.get("endNote")) || undefined);
  revalidatePath("/supplements");
}
