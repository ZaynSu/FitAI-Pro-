// 补剂品牌/产品/评分/服用周期 DB 操作 — 对齐 database.py
// 数据层已从 Prisma 换成手机本地 IndexedDB (lib/local-db)
import { findMany, findFirst, insert, update, deleteMany, type Row } from "./local-db";
import { DEFAULT_USER_ID } from "./profile";
import { ensureCatalogSeeded } from "./seed";

// 把产品行手动 join 上品牌 (local-db 不做关系连接)
async function attachBrand(products: Row[]): Promise<Row[]> {
  if (!products.length) return [];
  const brands = await findMany("suppBrand");
  const byId = new Map(brands.map((b) => [b.id, b]));
  return products.map((p) => ({ ...p, brand: byId.get(p.brandId) ?? null }));
}

export async function getAllBrands() {
  await ensureCatalogSeeded();
  const rows = await findMany("suppBrand");
  rows.sort((a, b) =>
    String(a.tier ?? "").localeCompare(String(b.tier ?? "")) ||
    String(a.nameCn ?? "").localeCompare(String(b.nameCn ?? "")));
  return rows;
}

export async function getBrand(id: number) {
  await ensureCatalogSeeded();
  return findFirst("suppBrand", { where: { id } });
}

export async function getProductsByBrand(brandId: number) {
  await ensureCatalogSeeded();
  const rows = await findMany("suppProduct", { where: { brandId, verified: 1 } });
  rows.sort((a, b) =>
    String(a.category ?? "").localeCompare(String(b.category ?? "")) ||
    String(a.seriesName ?? "").localeCompare(String(b.seriesName ?? "")));
  return rows;
}

export async function getProductsByCategory(category?: string, brandId?: number) {
  await ensureCatalogSeeded();
  const rows = await findMany("suppProduct", {
    where: (r) => r.verified === 1 && (!category || r.category === category) && (!brandId || r.brandId === brandId),
  });
  rows.sort((a, b) => (b.scienceRating ?? 0) - (a.scienceRating ?? 0));
  return attachBrand(rows);
}

export async function getProduct(id: number) {
  await ensureCatalogSeeded();
  const p = await findFirst("suppProduct", { where: { id } });
  if (!p) return null;
  return (await attachBrand([p]))[0];
}

export async function getAllSupplementCategories() {
  await ensureCatalogSeeded();
  const rows = await findMany("suppProduct", { where: { verified: 1 } });
  return Array.from(new Set(rows.map((x) => x.category).filter(Boolean)));
}

export async function getProductRatings(productId: number, limit = 50) {
  const rows = await findMany("suppRating", { where: { productId } });
  rows.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  return rows.slice(0, limit);
}

export async function getProductScoreSummary(productId: number) {
  const ratings = await findMany("suppRating", { where: { productId } });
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
  return insert("suppRating", { ...args, flavor: args.flavor ?? null, overall, likes: 0, createdAt: new Date().toISOString() });
}

export async function likeRating(id: number) {
  const r = await findFirst("suppRating", { where: { id } });
  if (!r) return null;
  return update("suppRating", { id }, { likes: (r.likes ?? 0) + 1 });
}

// ===== 新增品牌/产品(待审核) =====
export async function addBrandUnverified(data: {
  nameCn: string; nameEn?: string; country?: string; tier?: string;
  description?: string; logoEmoji?: string;
}) {
  return insert("suppBrand", {
    nameCn: data.nameCn,
    nameEn: data.nameEn ?? null,
    country: data.country ?? null,
    tier: data.tier ?? "用户提交",
    description: data.description ?? null,
    logoEmoji: data.logoEmoji ?? "🏷",
    verified: 0,
    createdAt: new Date().toISOString(),
  });
}

export async function addProductUnverified(data: {
  brandId: number; seriesName: string; category: string; subcategory?: string;
  description?: string; keyFeatures: string[]; certifications: string[];
  refPriceMin?: number; refPriceMax?: number; sizes: string[]; flavors: string[];
  usageTiming?: string; dosage?: string; cautions?: string; submittedBy?: string;
}) {
  return insert("suppProduct", {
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
    scienceRating: 0,
    verified: 0,
    createdAt: new Date().toISOString(),
  });
}

export async function getPendingProducts() {
  const rows = await findMany("suppProduct", { where: { verified: 0 } });
  rows.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  return attachBrand(rows);
}

export async function verifyProduct(id: number) {
  return update("suppProduct", { id }, { verified: 1 });
}

// ===== 补剂服用周期 =====
export async function addSupplementCycle(args: {
  productName: string; brand?: string; category?: string;
  startDate: string; dosage?: string; notes?: string;
}) {
  return insert("supplementCycle", {
    userId: DEFAULT_USER_ID,
    productName: args.productName,
    brand: args.brand ?? null,
    category: args.category ?? null,
    startDate: args.startDate,
    endDate: null,
    dosage: args.dosage ?? null,
    notes: args.notes ?? null,
    aiTag: null,
    aiReason: null,
  });
}

/** 用户当前在用补剂(SupplementCycle endDate=null) */
export async function getActiveStack() {
  const rows = await findMany("supplementCycle", {
    where: (r) => r.userId === DEFAULT_USER_ID && r.endDate == null,
  });
  rows.sort((a, b) => String(b.startDate ?? "").localeCompare(String(a.startDate ?? "")));
  return rows;
}

export async function deleteSupplementCycle(id: number) {
  return deleteMany("supplementCycle", { id });
}

export async function updateStackAiTag(id: number, aiTag: string, aiReason: string) {
  return update("supplementCycle", { id }, { aiTag, aiReason });
}

export async function endSupplementCycle(id: number, endDate: string, notesAppend?: string) {
  const cur = await findFirst("supplementCycle", { where: { id } });
  if (!cur) return;
  return update("supplementCycle", { id }, {
    endDate,
    notes: notesAppend ? `${cur.notes ?? ""}\n${notesAppend}`.trim() : cur.notes,
  });
}

export async function getSupplementCycles(productName: string, category: string) {
  const rows = await findMany("supplementCycle", {
    where: { userId: DEFAULT_USER_ID, productName, category },
  });
  rows.sort((a, b) => String(b.startDate ?? "").localeCompare(String(a.startDate ?? "")));
  return rows;
}

export async function getActiveSupplementCycle(productName: string, category: string) {
  const rows = await findMany("supplementCycle", {
    where: (r) => r.userId === DEFAULT_USER_ID && r.productName === productName && r.category === category && r.endDate == null,
  });
  rows.sort((a, b) => String(b.startDate ?? "").localeCompare(String(a.startDate ?? "")));
  return rows[0] ?? null;
}

export function parseJsonField<T>(v: string | null | undefined, def: T): T {
  if (!v) return def;
  try {
    return JSON.parse(v) as T;
  } catch {
    return def;
  }
}
