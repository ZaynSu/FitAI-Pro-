"use server";

import { revalidatePath } from "next/cache";
import { saveProfile, saveAdvancedProfile, clearAdvancedProfile } from "@/lib/profile";
import { saveMenstrualCycle, deleteMenstrualCycle, addMenstrualLog } from "@/lib/period";

function n(v: FormDataEntryValue | null): number | null {
  if (v === null || v === "") return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
}
function s(v: FormDataEntryValue | null): string {
  return v === null ? "" : String(v);
}

export async function saveProfileAction(formData: FormData) {
  const name = s(formData.get("name")).trim();
  if (!name) return;
  await saveProfile({
    name,
    age: n(formData.get("age")),
    gender: s(formData.get("gender")) || null,
    height: n(formData.get("height")),
    weight: n(formData.get("weight")),
    goal: s(formData.get("goal")) || null,
    fitnessLevel: s(formData.get("fitnessLevel")) || null,
    healthConditions: s(formData.get("healthConditions")) || null,
    dietaryRestrictions: s(formData.get("dietaryRestrictions")) || null,
  });
  revalidatePath("/profile");
  revalidatePath("/");
}

export async function saveAdvancedAction(formData: FormData) {
  await saveAdvancedProfile({
    bodyFatPct: n(formData.get("bodyFatPct")),
    muscleMass: n(formData.get("muscleMass")),
    fatFreeMass: n(formData.get("fatFreeMass")),
    visceralFat: n(formData.get("visceralFat")),
    boneMass: n(formData.get("boneMass")),
    bmr: n(formData.get("bmr")),
    bodyWaterPct: n(formData.get("bodyWaterPct")),
    chestCm: n(formData.get("chestCm")),
    waistCm: n(formData.get("waistCm")),
    hipCm: n(formData.get("hipCm")),
    leftThighCm: n(formData.get("leftThighCm")),
    rightThighCm: n(formData.get("rightThighCm")),
    leftArmCm: n(formData.get("leftArmCm")),
    rightArmCm: n(formData.get("rightArmCm")),
    leftCalfCm: n(formData.get("leftCalfCm")),
    rightCalfCm: n(formData.get("rightCalfCm")),
    measuredAt: s(formData.get("measuredAt")) || null,
    notes: s(formData.get("notes")) || null,
  });
  revalidatePath("/profile");
}

export async function clearAdvancedAction() {
  await clearAdvancedProfile();
  revalidatePath("/profile");
}

export async function saveCycleAction(formData: FormData) {
  await saveMenstrualCycle({
    lastStartDate: s(formData.get("lastStartDate")) || null,
    cycleLength: n(formData.get("cycleLength")) ?? 28,
    periodLength: n(formData.get("periodLength")) ?? 5,
    autoAvoid: formData.get("autoAvoid") === "on" ? 1 : 0,
    notes: s(formData.get("cycleNotes")) || "",
  });
  revalidatePath("/profile");
  revalidatePath("/");
}

export async function deleteCycleAction() {
  await deleteMenstrualCycle();
  revalidatePath("/profile");
}

export async function addCycleLogAction(formData: FormData) {
  const start = s(formData.get("logStartDate"));
  if (!start) return;
  await addMenstrualLog(start, s(formData.get("logEndDate")) || undefined, s(formData.get("logNotes")) || undefined);
  revalidatePath("/profile");
}
