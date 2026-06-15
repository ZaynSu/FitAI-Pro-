// 补剂品牌/产品/评分/服用周期 DB 操作 — 对齐 database.py
import { prisma, DEFAULT_USER_ID } from "./prisma";

export async function getAllBrands() {
  return prisma.suppBrand.findMany({ orderBy: [{ tier: "asc" }, { nameCn: "asc" }] });
}

export async function getBrand(id: number) {
  return prisma.suppBrand.findUnique({ where: { id } });
}

export async function getProductsByBrand(brandId: number) {
  return prisma.suppProduct.findMany({
    where: { brandId, verified: 1 },
    orderBy: [{ category: "asc" }, { seriesName: "asc" }],
  });
}

export async function getProductsByCategory(category?: string, brandId?: number) {
  const where: any = { verified: 1 };
  if (category) where.category = category;
  if (brandId) where.brandId = brandId;
  return prisma.suppProduct.findMany({
    where,
    orderBy: [{ scienceRating: "desc" }],
    include: { brand: true },
  });
}

export async function getProduct(id: number) {
  return prisma.suppProduct.findUnique({ where: { id }, include: { brand: true } });
}

export async function getAllSupplementCategories() {
  const r = await prisma.suppProduct.findMany({
    where: { verified: 1 },
    select: { category: true },
    distinct: ["category"],
  });
  return r.map((x) => x.category);
}

export async function getProductRatings(productId: number, limit = 50) {
  return prisma.suppRating.findMany({
    where: { productId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getProductScoreSummary(productId: number) {
  const ratings = await prisma.suppRating.findMany({ where: { productId } });
  if (!ratings.length) return null;
  const dims = [1, 2, 3, 4, 5].map((i) => {
    const scores = ratings.map((r) => (r as any)[`dim${i}Score`]).filter((v): v is number => typeof v === "number" && v > 0);
    return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  });
  const overall = ratings.reduce((a, r) => a + (r.overall ?? 0), 0) / ratings.length;
  return { overall, count: ratings.length, dim1: dims[0], dim2: dims[1], dim3: dims[2], dim4: dims[3], dim5: dims[4] };
}

export async function addRating(args: {
  productId: number;
  userName: string;
  flavor?: string;
  review: string;
  dim1Score: number;
  dim2Score: number;
  dim3Score: number;
  dim4Score: number;
  dim5Score: number;
}) {
  const overall = (args.dim1Score + args.dim2Score + args.dim3Score + args.dim4Score + args.dim5Score) / 5;
  return prisma.suppRating.create({
    data: { ...args, flavor: args.flavor ?? null, overall },
  });
}

export async function likeRating(id: number) {
  return prisma.suppRating.update({ where: { id }, data: { likes: { increment: 1 } } });
}

// ===== 新增品牌/产品(待审核) =====
export async function addBrandUnverified(data: {
  nameCn: string; nameEn?: string; country?: string; tier?: string;
  description?: string; logoEmoji?: string;
}) {
  return prisma.suppBrand.create({
    data: {
      nameCn: data.nameCn,
      nameEn: data.nameEn ?? null,
      country: data.country ?? null,
      tier: data.tier ?? "用户提交",
      description: data.description ?? null,
      logoEmoji: data.logoEmoji ?? "🏷",
      verified: 0,
    },
  });
}

export async function addProductUnverified(data: {
  brandId: number; seriesName: string; category: string; subcategory?: string;
  description?: string; keyFeatures: string[]; certifications: string[];
  refPriceMin?: number; refPriceMax?: number; sizes: string[]; flavors: string[];
  usageTiming?: string; dosage?: string; cautions?: string; submittedBy?: string;
}) {
  return prisma.suppProduct.create({
    data: {
      brandId: data.brandId,
      seriesName: data.seriesName,
      category: data.category,
      subcategory: data.subcategory ?? null,
      description: data.description ?? null,
      keyFeatures: JSON.stringify(data.keyFeatures),
      certifications: JSON.stringify(data.certifications),
      refPriceMin: data.refPriceMin ?? null,
      refPriceMax: data.refPriceMax ?? null,
      sizes: JSON.stringify(data.sizes),
      flavors: JSON.stringify(data.flavors),
      usageTiming: data.usageTiming ?? null,
      dosage: data.dosage ?? null,
      cautions: data.cautions ?? null,
      submittedBy: data.submittedBy ?? "匿名",
      verified: 0,
    },
  });
}

export async function getPendingProducts() {
  return prisma.suppProduct.findMany({
    where: { verified: 0 },
    include: { brand: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function verifyProduct(id: number) {
  return prisma.suppProduct.update({ where: { id }, data: { verified: 1 } });
}

// ===== 补剂服用周期 =====
export async function addSupplementCycle(args: {
  productName: string; brand?: string; category?: string;
  startDate: string; dosage?: string; notes?: string;
}) {
  return prisma.supplementCycle.create({
    data: {
      userId: DEFAULT_USER_ID,
      productName: args.productName,
      brand: args.brand ?? null,
      category: args.category ?? null,
      startDate: args.startDate,
      dosage: args.dosage ?? null,
      notes: args.notes ?? null,
    },
  });
}

/** 用户当前在用补剂(SupplementCycle endDate=null) */
export async function getActiveStack() {
  return prisma.supplementCycle.findMany({
    where: { userId: DEFAULT_USER_ID, endDate: null },
    orderBy: { startDate: "desc" },
  });
}

export async function deleteSupplementCycle(id: number) {
  return prisma.supplementCycle.delete({ where: { id } });
}

export async function updateStackAiTag(id: number, aiTag: string, aiReason: string) {
  return prisma.supplementCycle.update({
    where: { id },
    data: { aiTag, aiReason },
  });
}

export async function endSupplementCycle(id: number, endDate: string, notesAppend?: string) {
  const cur = await prisma.supplementCycle.findUnique({ where: { id } });
  if (!cur) return;
  return prisma.supplementCycle.update({
    where: { id },
    data: {
      endDate,
      notes: notesAppend ? `${cur.notes ?? ""}\n${notesAppend}`.trim() : cur.notes,
    },
  });
}

export async function getSupplementCycles(productName: string, category: string) {
  return prisma.supplementCycle.findMany({
    where: { userId: DEFAULT_USER_ID, productName, category },
    orderBy: { startDate: "desc" },
  });
}

export async function getActiveSupplementCycle(productName: string, category: string) {
  return prisma.supplementCycle.findFirst({
    where: { userId: DEFAULT_USER_ID, productName, category, endDate: null },
    orderBy: { startDate: "desc" },
  });
}

export function parseJsonField<T>(v: string | null | undefined, def: T): T {
  if (!v) return def;
  try {
    return JSON.parse(v) as T;
  } catch {
    return def;
  }
}
