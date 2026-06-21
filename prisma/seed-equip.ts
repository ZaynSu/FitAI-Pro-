// 装备品牌/产品 seed — 从 lib/equipment-data.ts 的 EQUIPMENT_BRANDS 迁移进 DB
// 运行: npx tsx prisma/seed-equip.ts
import { PrismaClient } from "@prisma/client";
import { EQUIPMENT_BRANDS } from "../lib/equipment-data";

const prisma = new PrismaClient();

// 品牌 → 国家/简介(从产品数据归纳)
const BRAND_META: Record<string, { country: string; desc: string; emoji: string }> = {
  SBD: { country: "🇬🇧 英国", desc: "国际力量举顶级护具品牌,IPF 认证", emoji: "🏆" },
  Inzer: { country: "🇺🇸 美国", desc: "美国老牌力量举装备,杠杆腰带闻名", emoji: "🇺🇸" },
  "海德 Hyder": { country: "🇨🇳 中国", desc: "国产性价比护具之选,健身房常见", emoji: "🛡️" },
  迷宝赫: { country: "🇨🇳 中国", desc: "国产入门护具,价格亲民", emoji: "🧤" },
  Schiek: { country: "🇺🇸 美国", desc: "美国老牌护腕/助力带", emoji: "💪" },
  Keep: { country: "🇨🇳 中国", desc: "Keep 出品,颜值高性价比好", emoji: "📱" },
  Rehband: { country: "🇸🇪 瑞典", desc: "瑞典医用级护具,康复期首选", emoji: "🩹" },
  李宁: { country: "🇨🇳 中国", desc: "国产专业运动品牌", emoji: "🇨🇳" },
  "Versa Gripps": { country: "🇺🇸 美国", desc: "美国专业助力带,免缠绕", emoji: "🧤" },
  "Friction Labs": { country: "🇺🇸 美国", desc: "攀岩界顶级镁粉", emoji: "✋" },
  京东京造: { country: "🇨🇳 中国", desc: "京东自营性价比品牌", emoji: "📦" },
  Adidas: { country: "🇩🇪 德国", desc: "举重鞋天花板 Adipower 系列", emoji: "👟" },
  Nike: { country: "🇺🇸 美国", desc: "Romaleos 举重鞋系列", emoji: "👟" },
  Hyperice: { country: "🇺🇸 美国", desc: "顶级筋膜枪品牌", emoji: "🔫" },
  Theragun: { country: "🇺🇸 美国", desc: "招牌筋膜枪,深层放松", emoji: "🔫" },
  小米米家: { country: "🇨🇳 中国", desc: "米家性价比恢复工具", emoji: "📱" },
  倍益康: { country: "🇨🇳 中国", desc: "国产专业医用级恢复设备", emoji: "🩺" },
  TriggerPoint: { country: "🇺🇸 美国", desc: "美国专业泡沫轴", emoji: "🧴" },
};

async function main() {
  const existing = await prisma.equipBrand.count();
  if (existing > 0) {
    console.log(`✓ 已有 ${existing} 个装备品牌,跳过 seed`);
    await prisma.$disconnect();
    return;
  }

  const brandIdMap = new Map<string, number>();
  let productCount = 0;

  for (const p of EQUIPMENT_BRANDS) {
    let brandId = brandIdMap.get(p.brand);
    if (!brandId) {
      const meta = BRAND_META[p.brand] ?? { country: p.country, desc: "", emoji: "🔧" };
      const b = await prisma.equipBrand.create({
        data: {
          nameCn: p.brand,
          country: meta.country || p.country,
          tier: p.tier,
          description: meta.desc,
          logoEmoji: meta.emoji,
          verified: 1,
        },
      });
      brandId = b.id;
      brandIdMap.set(p.brand, brandId);
    }
    await prisma.equipProduct.create({
      data: {
        brandId,
        seriesName: p.productName,
        category: p.category,
        description: p.description,
        pros: JSON.stringify(p.pros),
        cons: JSON.stringify(p.cons),
        priceRange: p.priceRange,
        tier: p.tier,
        verified: 1,
      },
    });
    productCount++;
  }

  console.log(`✅ 装备 seed 完成: ${brandIdMap.size} 个品牌, ${productCount} 个产品`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
