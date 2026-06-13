"use server";

import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

function n(v: FormDataEntryValue | null): number | null {
  if (v === null || v === "") return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
}

export async function addGear(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  if (!name) return;
  const purchased = String(formData.get("purchasedAt") || "");
  await prisma.gear.create({
    data: {
      userId: DEFAULT_USER_ID,
      name,
      brand: String(formData.get("brand") || "") || null,
      category: String(formData.get("category") || "其他"),
      purchasedAt: purchased ? new Date(purchased) : null,
      priceCny: n(formData.get("priceCny")),
      rating: n(formData.get("rating")) ?? undefined,
      review: String(formData.get("review") || "") || null,
    },
  });
  revalidatePath("/gear");
}

export async function deleteGear(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  await prisma.gear.delete({ where: { id } });
  revalidatePath("/gear");
}

export async function toggleGearActive(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  const cur = await prisma.gear.findUnique({ where: { id } });
  if (!cur) return;
  await prisma.gear.update({ where: { id }, data: { active: !cur.active } });
  revalidatePath("/gear");
}
