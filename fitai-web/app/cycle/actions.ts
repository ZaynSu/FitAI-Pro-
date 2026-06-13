"use server";

import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function addCycle(formData: FormData) {
  const startStr = String(formData.get("startDate") || "");
  if (!startStr) return;
  const endStr = String(formData.get("endDate") || "");
  await prisma.cycleRecord.create({
    data: {
      userId: DEFAULT_USER_ID,
      startDate: new Date(startStr),
      endDate: endStr ? new Date(endStr) : null,
      flow: String(formData.get("flow") || "") || null,
      symptoms: String(formData.get("symptoms") || "") || null,
      notes: String(formData.get("notes") || "") || null,
    },
  });
  revalidatePath("/cycle");
}

export async function deleteCycle(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  await prisma.cycleRecord.delete({ where: { id } });
  revalidatePath("/cycle");
}
