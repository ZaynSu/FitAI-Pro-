"use server";

import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

function n(v: FormDataEntryValue | null): number | null {
  if (v === null || v === "") return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
}

export async function saveProfile(formData: FormData) {
  await prisma.user.update({
    where: { id: DEFAULT_USER_ID },
    data: {
      name: String(formData.get("name") || "FitAI 用户"),
      age: n(formData.get("age")) ?? undefined,
      gender: String(formData.get("gender") || "male"),
      heightCm: n(formData.get("heightCm")) ?? undefined,
      weightKg: n(formData.get("weightKg")) ?? undefined,
      goal: String(formData.get("goal") || ""),
      fitnessLevel: String(formData.get("fitnessLevel") || ""),
      trainingYears: n(formData.get("trainingYears")) ?? undefined,
    },
  });
  revalidatePath("/profile");
  revalidatePath("/");
}
