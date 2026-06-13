// 用户档案读写 — 对齐原 database.py 的 load_profile / save_profile / advanced_profile

import { prisma, DEFAULT_USER_ID } from "./prisma";

export async function loadProfile() {
  // 原 load_profile() 返回最新一条 (ORDER BY id DESC LIMIT 1)
  return prisma.userProfile.findFirst({ orderBy: { id: "desc" } });
}

export async function saveProfile(data: {
  name: string;
  age?: number | null;
  gender?: string | null;
  height?: number | null;
  weight?: number | null;
  goal?: string | null;
  fitnessLevel?: string | null;
  healthConditions?: string | null;
  dietaryRestrictions?: string | null;
}) {
  // 原 save_profile() 先 DELETE 全部再 INSERT,这里行为对齐
  await prisma.userProfile.deleteMany({});
  return prisma.userProfile.create({ data });
}

export async function loadAdvancedProfile() {
  return prisma.advancedProfile.findUnique({ where: { userId: DEFAULT_USER_ID } });
}

export async function saveAdvancedProfile(data: Record<string, any>) {
  const fields = [
    "bodyFatPct", "muscleMass", "fatFreeMass", "visceralFat", "boneMass", "bmr",
    "bodyWaterPct", "chestCm", "waistCm", "hipCm",
    "leftThighCm", "rightThighCm", "leftArmCm", "rightArmCm",
    "leftCalfCm", "rightCalfCm", "measuredAt", "notes",
  ];
  const clean: Record<string, any> = {};
  for (const k of fields) {
    const v = data[k];
    if (v === undefined || v === null || v === "") {
      clean[k] = null;
    } else if (k === "visceralFat" || k === "bmr") {
      const n = Number.parseInt(String(v), 10);
      clean[k] = Number.isFinite(n) ? n : null;
    } else if (k === "measuredAt" || k === "notes") {
      clean[k] = String(v);
    } else {
      const n = Number(v);
      clean[k] = Number.isFinite(n) ? n : null;
    }
  }
  return prisma.advancedProfile.upsert({
    where: { userId: DEFAULT_USER_ID },
    create: { userId: DEFAULT_USER_ID, ...clean },
    update: clean,
  });
}

export async function clearAdvancedProfile() {
  await prisma.advancedProfile.deleteMany({ where: { userId: DEFAULT_USER_ID } });
}
