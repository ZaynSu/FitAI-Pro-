// 装备品牌/产品/社区评分 DB 操作 — 镜像 lib/supplements.ts
// 数据层已从 Prisma 换成手机本地 IndexedDB (lib/local-db)
import { findMany, findFirst, insert, update, type Row } from "./local-db";
import { ensureCatalogSeeded } from "./seed";

// 把产品行手动 join 上品牌
async function attachBrand(products: Row[]): Promise<Row[]> {
  if (!products.length) return [];
  const brands = await findMany("equipBrand");
  const byId = new Map(brands.map((b) => [b.id, b]));
  return products.map((p) => ({ ...p, brand: byId.get(p.brandId) ?? null }));
}

export async function getAllEquipBrands() {
  await ensureCatalogSeeded();
  const rows = await findMany("equipBrand");
  rows.sort((a, b) =>
    String(a.tier ?? "").localeCompare(String(b.tier ?? "")) ||
    String(a.nameCn ?? "").localeCompare(String(b.nameCn ?? "")));
  return rows;
}

export async function getEquipBrand(id: number) {
  await ensureCatalogSeeded();
  return findFirst("equipBrand", { where: { id } });
}

export async function getEquipProductsByBrand(brandId: number) {
  await ensureCatalogSeeded();
  const rows = await findMany("equipProduct", { where: { brandId, verified: 1 } });
  rows.sort((a, b) =>
    String(a.category ?? "").localeCompare(String(b.category ?? "")) ||
    String(a.seriesName ?? "").localeCompare(String(b.seriesName ?? "")));
  return rows;
}

export async function getEquipProductsByCategory(category?: string, brandId?: number) {
  await ensureCatalogSeeded();
  const rows = await findMany("equipProduct", {
    where: (r) => r.verified === 1 && (!category || r.category === category) && (!brandId || r.brandId === brandId),
  });
  rows.sort((a, b) => String(a.tier ?? "").localeCompare(String(b.tier ?? "")));
  return attachBrand(rows);
}

export async function getEquipProduct(id: number) {
  await ensureCatalogSeeded();
  const p = await findFirst("equipProduct", { where: { id } });
  if (!p) return null;
  return (await attachBrand([p]))[0];
}

export async function getAllEquipCategories() {
  await ensureCatalogSeeded();
  const rows = await findMany("equipProduct", { where: { verified: 1 } });
  return Array.from(new Set(rows.map((x) => x.category).filter(Boolean)));
}

export async function getEquipRatings(productId: number, limit = 50) {
  const rows = await findMany("equipRating", { where: { productId } });
  rows.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  return rows.slice(0, limit);
}

export async function getEquipScoreSummary(productId: number) {
  const ratings = await findMany("equipRating", { where: { productId } });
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
  return insert("equipRating", { ...args, overall, likes: 0, createdAt: new Date().toISOString() });
}

export async function likeEquipRating(id: number) {
  const r = await findFirst("equipRating", { where: { id } });
  if (!r) return null;
  return update("equipRating", { id }, { likes: (r.likes ?? 0) + 1 });
}

// ===== 提交新装备(待审核) =====
export async function addEquipBrandUnverified(data: {
  nameCn: string; nameEn?: string; country?: string; tier?: string; description?: string; logoEmoji?: string;
}) {
  return insert("equipBrand", {
    nameCn: data.nameCn,
    nameEn: data.nameEn ?? null,
    country: data.country ?? null,
    tier: data.tier ?? "用户提交",
    description: data.description ?? null,
    logoEmoji: data.logoEmoji ?? "🔧",
    verified: 0,
    createdAt: new Date().toISOString(),
  });
}

export async function addEquipProductUnverified(data: {
  brandId: number; seriesName: string; category: string; description?: string;
  pros: string[]; cons: string[]; priceRange?: string; tier?: string; submittedBy?: string;
}) {
  return insert("equipProduct", {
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
    createdAt: new Date().toISOString(),
  });
}

export async function getPendingEquipProducts() {
  const rows = await findMany("equipProduct", { where: { verified: 0 } });
  rows.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  return attachBrand(rows);
}

export async function verifyEquipProduct(id: number) {
  return update("equipProduct", { id }, { verified: 1 });
}

export function parseJsonField<T>(v: string | null | undefined, def: T): T {
  if (!v) return def;
  try { return JSON.parse(v) as T; } catch { return def; }
}
