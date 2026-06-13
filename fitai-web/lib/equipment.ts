// 装备评分/日记 DB 操作 — 对齐 database.py 同名函数
import { prisma, DEFAULT_USER_ID } from "./prisma";

export async function saveEquipmentRating(args: {
  category: string;
  brand: string;
  productName: string;
  ratings: Record<string, number>;
  review?: string;
  isOwned?: boolean;
}) {
  const r = args.ratings;
  return prisma.equipmentRating.upsert({
    where: { userId_category_productName: { userId: DEFAULT_USER_ID, category: args.category, productName: args.productName } },
    create: {
      userId: DEFAULT_USER_ID,
      category: args.category,
      brand: args.brand,
      productName: args.productName,
      protection: r.protection ?? 0,
      comfort: r.comfort ?? 0,
      value: r.value ?? 0,
      durability: r.durability ?? 0,
      appearance: r.appearance ?? 0,
      review: args.review ?? null,
      isOwned: args.isOwned ? 1 : 0,
    },
    update: {
      brand: args.brand,
      protection: r.protection ?? 0,
      comfort: r.comfort ?? 0,
      value: r.value ?? 0,
      durability: r.durability ?? 0,
      appearance: r.appearance ?? 0,
      review: args.review ?? undefined,
      isOwned: args.isOwned ? 1 : 0,
    },
  });
}

export async function getEquipmentRating(productName: string, category: string) {
  return prisma.equipmentRating.findUnique({
    where: { userId_category_productName: { userId: DEFAULT_USER_ID, category, productName } },
  });
}

export async function getAllEquipmentRatings() {
  return prisma.equipmentRating.findMany({
    where: { userId: DEFAULT_USER_ID },
    orderBy: { createdAt: "desc" },
  });
}

export async function addEquipmentJournal(args: { productName: string; category: string; content: string; stars: number; usageDays: number }) {
  return prisma.equipmentJournal.create({
    data: { userId: DEFAULT_USER_ID, ...args },
  });
}

export async function getEquipmentJournals(productName: string, category: string) {
  return prisma.equipmentJournal.findMany({
    where: { userId: DEFAULT_USER_ID, productName, category },
    orderBy: { createdAt: "desc" },
  });
}

export async function deleteEquipmentJournal(id: number) {
  return prisma.equipmentJournal.delete({ where: { id } });
}
