"use server";
import { revalidatePath } from "next/cache";
import { saveEquipmentRating, addEquipmentJournal, deleteEquipmentJournal } from "@/lib/equipment";

function num(v: FormDataEntryValue | null, def = 0): number {
  if (v === null || v === "") return def;
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

export async function rateEquipmentAction(formData: FormData) {
  const productName = String(formData.get("productName") || "");
  const category = String(formData.get("category") || "");
  const brand = String(formData.get("brand") || "");
  if (!productName || !category) return;
  await saveEquipmentRating({
    category,
    brand,
    productName,
    ratings: {
      protection: num(formData.get("protection")),
      comfort: num(formData.get("comfort")),
      value: num(formData.get("value")),
      durability: num(formData.get("durability")),
      appearance: num(formData.get("appearance")),
    },
    isOwned: formData.get("isOwned") === "on",
  });
  revalidatePath("/equipment");
}

export async function addJournalAction(formData: FormData) {
  const productName = String(formData.get("productName") || "");
  const category = String(formData.get("category") || "");
  const content = String(formData.get("content") || "").trim();
  if (!productName || !category || !content) return;
  await addEquipmentJournal({
    productName,
    category,
    content,
    stars: num(formData.get("stars"), 5),
    usageDays: num(formData.get("usageDays"), 0),
  });
  revalidatePath("/equipment");
}

export async function deleteJournalAction(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  await deleteEquipmentJournal(id);
  revalidatePath("/equipment");
}
