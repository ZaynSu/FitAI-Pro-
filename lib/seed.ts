// 首次启动时把补剂/装备目录灌进手机本地 IndexedDB。
// 目录数据 (seed-catalog.json) 由 prisma/prisma/dev.db 一次性导出，保留原始 id，
// 因此 product.brandId 外键引用在客户端依旧成立。
import { bulkLoadIfEmpty } from "./local-db";
import catalog from "./seed-catalog.json";

let _seeded: Promise<void> | null = null;

/** 幂等：表已有数据则跳过；多处并发调用只跑一次。 */
export function ensureCatalogSeeded(): Promise<void> {
  if (_seeded) return _seeded;
  _seeded = (async () => {
    await bulkLoadIfEmpty("suppBrand", (catalog as any).suppBrand ?? []);
    await bulkLoadIfEmpty("suppProduct", (catalog as any).suppProduct ?? []);
    await bulkLoadIfEmpty("equipBrand", (catalog as any).equipBrand ?? []);
    await bulkLoadIfEmpty("equipProduct", (catalog as any).equipProduct ?? []);
  })();
  return _seeded;
}
