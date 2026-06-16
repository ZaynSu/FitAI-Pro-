// 装备品牌/产品/社区评分 DB 操作 — 镜像 lib/supplements.ts
import { prisma } from "./prisma";

export async function getAllEquipBrands() {
  return prisma.equipBrand.findMany({ orderBy: [{ tier: "asc" }, { nameCn: "asc" }] });
}

export async function getEquipBrand(id: number) {
  return prisma.equipBrand.findUnique({ where: { id } });
}

export async function getEquipProductsByBrand(brandId: number) {
  return prisma.equipProduct.findMany({
    where: { brandId, verified: 1 },
    orderBy: [{ category: "asc" }, { seriesName: "asc" }],
  });
}

export async function getEquipProductsByCategory(category?: string, brandId?: number) {
  const where: any = { verified: 1 };
  if (category) where.category = category;
  if (brandId) where.brandId = brandId;
  return prisma.equipProduct.findMany({
    where,
    orderBy: [{ tier: "asc" }],
    include: { brand: true },
  });
}

export async function getEquipProduct(id: number) {
  return prisma.equipProduct.findUnique({ where: { id }, include: { brand: true } });
}

export async function getAllEquipCategories() {
  const r = await prisma.equipProduct.findMany({
    where: { verified: 1 },
    select: { category: true },
    distinct: ["category"],
  });
  return r.map((x) => x.category);
}

export async function getEquipRatings(productId: number, limit = 50) {
  return prisma.equipRating.findMany({
    where: { productId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getEquipScoreSummary(productId: number) {
  const ratings = await prisma.equipRating.findMany({ where: { productId } });
  if (!ratings.length) return null;
  const dims = [1, 2, 3, 4, 5].map((i) => {
    const scores = ratings.map((r) => (r as any)[`dim${i}Score`]).filter((v): v is number => typeof v === "number" && v > 0);
    return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  });
  const overall = ratings.reduce((a, r) => a + (r.overall ?? 0), 0) / ratings.length;
  return { overall, count: ratings.length, dim1: dims[0], dim2: dims[1], dim3: dims[2], dim4: dims[3], dim5: dims[4] };
}

export async function addEquipRating(args: {
  productId: number; userName: string; review: string;
  dim1Score: number; dim2Score: number; dim3Score: number; dim4Score: number; dim5Score: number;
}) {
  const overall = (args.dim1Score + args.dim2Score + args.dim3Score + args.dim4Score + args.dim5Score) / 5;
  return prisma.equipRating.create({ data: { ...args, overall } });
}

export async function likeEquipRating(id: number) {
  return prisma.equipRating.update({ where: { id }, data: { likes: { increment: 1 } } });
}

// ===== 提交新装备(待审核) =====
export async function addEquipBrandUnverified(data: {
  nameCn: string; nameEn?: string; country?: string; tier?: string; description?: string; logoEmoji?: string;
}) {
  return prisma.equipBrand.create({
    data: {
      nameCn: data.nameCn,
      nameEn: data.nameEn ?? null,
      country: data.country ?? null,
      tier: data.tier ?? "用户提交",
      description: data.description ?? null,
      logoEmoji: data.logoEmoji ?? "🔧",
      verified: 0,
    },
  });
}

export async function addEquipProductUnverified(data: {
  brandId: number; seriesName: string; category: string; description?: string;
  pros: string[]; cons: string[]; priceRange?: string; tier?: string; submittedBy?: string;
}) {
  return prisma.equipProduct.create({
    data: {
      brandId: data.brandId,
      seriesName: data.seriesName,
      category: data.category,
      description: data.description ?? null,
      pros: JSON.stringify(data.pros),
      cons: JSON.stringify(data.cons),
      priceRange: data.priceRange ?? null,
      tier: data.tier ?? "用户提交",
      submittedBy: data.submittedBy ?? "匿名",
      verified: 0,
    },
  });
}

export async function getPendingEquipProducts() {
  return prisma.equipProduct.findMany({
    where: { verified: 0 },
    include: { brand: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function verifyEquipProduct(id: number) {
  return prisma.equipProduct.update({ where: { id }, data: { verified: 1 } });
}

export function parseJsonField<T>(v: string | null | undefined, def: T): T {
  if (!v) return def;
  try { return JSON.parse(v) as T; } catch { return def; }
}
