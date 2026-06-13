import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["query", "warn", "error"] : ["error"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export const DEFAULT_USER_ID = 1;

export async function ensureDefaultUser() {
  const u = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } });
  if (!u) {
    await prisma.user.create({
      data: {
        id: DEFAULT_USER_ID,
        name: "Zayn",
        age: 21,
        gender: "male",
        heightCm: 178,
        weightKg: 72,
        goal: "肌肥大",
        fitnessLevel: "进阶",
        trainingYears: 2,
      },
    });
  }
}
