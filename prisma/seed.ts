// 补剂品牌 + 产品 seed — 对齐 seed_brands.py
// 运行: npm run db:seed (或自动通过 prisma db push 时调用)

import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

interface BrandSeed { nameCn: string; nameEn: string; country: string; tier: string; logoEmoji: string; description: string }
interface ProductSeed {
  brandCn: string;
  seriesName: string;
  category: string;
  subcategory?: string;
  description?: string;
  keyFeatures?: string[];
  certifications?: string[];
  refPriceMin?: number;
  refPriceMax?: number;
  sizes?: string[];
  flavors?: string[];
  scienceRating?: number;
  targetUsers?: string[];
  usageTiming?: string;
  dosage?: string;
  cautions?: string;
}

const BRANDS: BrandSeed[] = [
  { nameCn: "奥普帝蒙", nameEn: "Optimum Nutrition", country: "美国", tier: "国际顶级", logoEmoji: "🥇", description: "行业标杆,金标乳清是全球销量最高的乳清蛋白之一" },
  { nameCn: "达美泰滋", nameEn: "Dymatize", country: "美国", tier: "国际顶级", logoEmoji: "💠", description: "ISO100水解乳清以高纯度和快速吸收闻名" },
  { nameCn: "熊猫蛋白", nameEn: "MyProtein", country: "英国", tier: "国际主流", logoEmoji: "🐼", description: "欧洲销量第一,性价比突出,口味丰富" },
  { nameCn: "肌肉科技", nameEn: "MuscleTech", country: "美国", tier: "国际主流", logoEmoji: "🔬", description: "白金系列广受健身人群欢迎" },
  { nameCn: "BSN", nameEn: "BSN", country: "美国", tier: "国际主流", logoEmoji: "🅱️", description: "Syntha-6 多元蛋白配方独特" },
  { nameCn: "Cellucor", nameEn: "Cellucor", country: "美国", tier: "国际主流", logoEmoji: "💪", description: "旗下C4预锻炼是预锻炼市场的王者" },
  { nameCn: "ALLMAX", nameEn: "ALLMAX", country: "加拿大", tier: "国际主流", logoEmoji: "🍁", description: "加拿大老牌,专注运动营养" },
  { nameCn: "GAT", nameEn: "GAT Sport", country: "美国", tier: "国际主流", logoEmoji: "⚙", description: "Nitraflex预锻炼广受认可" },
  { nameCn: "康比特", nameEn: "CPT", country: "中国", tier: "国产主流", logoEmoji: "🇨🇳", description: "国产老牌运动营养,专业线和大众线都有" },
  { nameCn: "诺特兰德", nameEn: "NUTREND", country: "中国", tier: "国产主流", logoEmoji: "🌟", description: "近年抖音爆款,性价比高,包装年轻化" },
  { nameCn: "汤臣倍健", nameEn: "BY-HEALTH", country: "中国", tier: "国产主流", logoEmoji: "🌿", description: "国内维生素和健康营养品龙头" },
  { nameCn: "Wonderlab", nameEn: "WonderLab", country: "中国", tier: "国产主流", logoEmoji: "✨", description: "代餐和功能营养品,包装时尚" },
  { nameCn: "Swisse", nameEn: "Swisse", country: "澳大利亚", tier: "国际主流", logoEmoji: "🇦🇺", description: "澳洲健康营养品牌,TGA认证" },
  { nameCn: "GNC", nameEn: "GNC", country: "美国", tier: "国际主流", logoEmoji: "🏪", description: "美国最大健康营养品零售品牌之一" },
  { nameCn: "Nature Made", nameEn: "Nature Made", country: "美国", tier: "国际主流", logoEmoji: "🌳", description: "USP认证,剂量准确稳定" },
  { nameCn: "Blackmores", nameEn: "Blackmores", country: "澳大利亚", tier: "国际主流", logoEmoji: "🇦🇺", description: "澳洲健康营养老牌,鱼油和维生素出名" },
  { nameCn: "C4", nameEn: "C4", country: "美国", tier: "国际主流", logoEmoji: "💥", description: "Cellucor旗下预锻炼专线,多个口味爆款" },
  { nameCn: "GHOST", nameEn: "GHOST", country: "美国", tier: "国际主流", logoEmoji: "👻", description: "高端预锻炼和补剂,口味联名创意丰富" },
  { nameCn: "Garden of Life", nameEn: "Garden of Life", country: "美国", tier: "国际主流", logoEmoji: "🌿", description: "有机和植物蛋白,非转基因认证" },
  { nameCn: "Vega", nameEn: "Vega", country: "加拿大", tier: "国际主流", logoEmoji: "🥬", description: "专注植物蛋白和素食营养" },
  { nameCn: "氧气能量", nameEn: "O2 Energy", country: "中国", tier: "国产主流", logoEmoji: "💨", description: "新兴国货健身补剂品牌,主打 EGCG、丙氨酸等细分产品" },
  { nameCn: "修正", nameEn: "Xiuzheng", country: "中国", tier: "国产主流", logoEmoji: "💊", description: "国产药企旗下营养品,价格亲民、超市/药店常见" },
  { nameCn: "FANCL", nameEn: "FANCL", country: "日本", tier: "国际主流", logoEmoji: "🌸", description: "日本无添加营养品牌,胶囊小、女性用户多" },
];

const PRODUCTS: ProductSeed[] = [
  // 奥普帝蒙
  { brandCn: "奥普帝蒙", seriesName: "金标乳清 Gold Standard 100% Whey", category: "乳清蛋白粉", subcategory: "浓缩+分离混合", description: "行业标杆乳清蛋白,蛋白吸收均衡,溶解度优秀", keyFeatures: ["每勺24g蛋白", "含5.5g BCAA", "Informed-Choice认证", "低糖配方"], certifications: ["Informed-Choice", "BSCG"], refPriceMin: 380, refPriceMax: 620, sizes: ["2lb (907g)", "5lb (2.27kg)", "10lb (4.54kg)"], flavors: ["双重黑巧", "薄荷巧克力", "曲奇奶油", "法式香草", "草莓", "咸味焦糖", "摩卡卡布奇诺", "白巧克力"], scienceRating: 5, targetUsers: ["增肌", "减脂", "健康维持"], usageTiming: "训练后30分钟内/餐间", dosage: "每次1勺(约30g),每日1-2次", cautions: "乳糖不耐受者建议选分离乳清" },
  { brandCn: "奥普帝蒙", seriesName: "金标分离乳清 Gold Standard 100% Isolate", category: "分离乳清蛋白", subcategory: "高纯度分离蛋白", description: "蛋白纯度更高,乳糖含量极低,适合乳糖敏感人群", keyFeatures: ["蛋白纯度>90%", "几乎零脂肪", "几乎零乳糖", "快速吸收"], certifications: ["Informed-Choice"], refPriceMin: 520, refPriceMax: 780, sizes: ["1.6lb", "3lb", "5lb"], flavors: ["浓郁巧克力", "香草冰激凌", "草莓"], scienceRating: 5, targetUsers: ["减脂", "乳糖不耐", "健康维持"], usageTiming: "训练后/餐间", dosage: "每次1勺(约27g)" },
  { brandCn: "奥普帝蒙", seriesName: "金标肌酸 Micronized Creatine", category: "肌酸", subcategory: "一水肌酸", description: "经典一水肌酸,超微粒化提高溶解度", keyFeatures: ["100%纯一水肌酸", "无添加剂", "微粒化工艺"], certifications: ["Informed-Choice"], refPriceMin: 150, refPriceMax: 280, sizes: ["300g", "600g", "2000g"], flavors: ["原味无味"], scienceRating: 5, targetUsers: ["增肌", "运动表现"], usageTiming: "训练后或随餐", dosage: "每日3-5g" },
  // 达美泰滋
  { brandCn: "达美泰滋", seriesName: "ISO100 水解分离乳清", category: "水解乳清蛋白", subcategory: "水解+分离", description: "行业知名水解蛋白,吸收最快,几乎无乳糖", keyFeatures: ["每勺25g蛋白", "水解工艺", "几乎0乳糖0糖", "Informed-Choice认证"], certifications: ["Informed-Choice", "Gluten-Free"], refPriceMin: 580, refPriceMax: 880, sizes: ["1.6lb", "3lb", "5lb"], flavors: ["软糖熊", "巧克力花生酱", "曲奇奶油", "巧克力", "香草", "草莓", "奶油可可", "橙子奶油"], scienceRating: 5, targetUsers: ["增肌", "运动表现", "乳糖不耐"], usageTiming: "训练后立即", dosage: "每次1勺(约30g)" },
  { brandCn: "达美泰滋", seriesName: "Elite Whey 精英乳清", category: "乳清蛋白粉", subcategory: "浓缩乳清", description: "性价比款,适合日常蛋白补充", keyFeatures: ["每勺25g蛋白", "BCAA 5.5g", "含消化酶"], certifications: [], refPriceMin: 280, refPriceMax: 480, sizes: ["2lb", "5lb"], flavors: ["巧克力软糖", "草莓奶昔", "香草", "花生酱奶油"], scienceRating: 4, targetUsers: ["增肌", "健康维持"], usageTiming: "训练后/餐间", dosage: "每次1勺(约35g)" },
  // MyProtein
  { brandCn: "熊猫蛋白", seriesName: "Impact 乳清蛋白", category: "乳清蛋白粉", subcategory: "浓缩乳清", description: "欧洲销量第一的蛋白粉,性价比之王,口味数量惊人", keyFeatures: ["每勺21g蛋白", "BCAA 4.5g", "60+口味可选", "Informed-Sport认证"], certifications: ["Informed-Sport"], refPriceMin: 180, refPriceMax: 520, sizes: ["250g", "1kg", "2.5kg", "5kg"], flavors: ["天然巧克力", "咸味焦糖", "北海道牛奶", "抹茶拿铁", "蓝莓松饼", "花生酱杯", "摩卡", "香草", "草莓奶油", "曲奇奶油"], scienceRating: 4, targetUsers: ["增肌", "减脂", "健康维持", "学生党"], usageTiming: "训练后/餐间", dosage: "每次1勺(约25g)" },
  { brandCn: "熊猫蛋白", seriesName: "Impact 分离乳清", category: "分离乳清蛋白", subcategory: "分离蛋白", description: "高蛋白低脂版本,适合控糖控脂", keyFeatures: ["蛋白含量>90%", "低脂低糖", "Informed-Sport"], certifications: ["Informed-Sport"], refPriceMin: 280, refPriceMax: 680, sizes: ["1kg", "2.5kg", "5kg"], flavors: ["天然巧克力", "香草", "草莓奶油", "咸味焦糖", "抹茶"], scienceRating: 4, targetUsers: ["减脂", "乳糖不耐"], usageTiming: "训练后/餐间", dosage: "每次1勺(约25g)" },
  { brandCn: "熊猫蛋白", seriesName: "肌酸 一水合物", category: "肌酸", subcategory: "一水肌酸", description: "性价比肌酸首选", keyFeatures: ["100%一水肌酸", "无添加剂", "Informed-Sport"], certifications: ["Informed-Sport"], refPriceMin: 80, refPriceMax: 220, sizes: ["250g", "500g", "1kg"], flavors: ["原味无味"], scienceRating: 5, targetUsers: ["增肌", "运动表现"], usageTiming: "训练后/随餐", dosage: "每日3-5g" },
  // 肌肉科技
  { brandCn: "肌肉科技", seriesName: "白金系列 100% Whey", category: "乳清蛋白粉", subcategory: "浓缩+分离", description: "经典白金乳清,包装颜值高", keyFeatures: ["每勺24g蛋白", "含5.5g BCAA", "低糖配方"], certifications: [], refPriceMin: 320, refPriceMax: 580, sizes: ["2lb", "5lb"], flavors: ["奶油巧克力", "曲奇奶油", "香草", "草莓"], scienceRating: 4, targetUsers: ["增肌", "健康维持"], usageTiming: "训练后/餐间", dosage: "每次1勺(约30g)" },
  { brandCn: "肌肉科技", seriesName: "NITRO-TECH 增肌粉", category: "增肌粉", subcategory: "高蛋白增肌", description: "高蛋白增肌专用,含肌酸和氨基酸", keyFeatures: ["每勺30g蛋白", "内含3g肌酸", "6.6g BCAA"], certifications: [], refPriceMin: 420, refPriceMax: 680, sizes: ["4lb", "10lb"], flavors: ["奶油巧克力", "曲奇奶油", "香草", "草莓", "花生酱"], scienceRating: 3, targetUsers: ["增肌", "瘦体型增重"], usageTiming: "训练后/早晨", dosage: "每次1-2勺" },
  // BSN
  { brandCn: "BSN", seriesName: "Syntha-6 多元蛋白", category: "乳清蛋白粉", subcategory: "多元蛋白(乳清+酪蛋白)", description: "乳清+酪蛋白混合,吸收速率分阶段,口味是行业公认顶级", keyFeatures: ["每勺22g蛋白", "6种蛋白来源", "含消化酶", "以口味闻名"], certifications: [], refPriceMin: 350, refPriceMax: 580, sizes: ["2.91lb", "5lb"], flavors: ["奶油巧克力松饼", "草莓奶昔", "曲奇奶油", "花生酱巧克力", "香草冰激凌", "巧克力薄荷"], scienceRating: 4, targetUsers: ["增肌", "健康维持", "在意口味的人"], usageTiming: "训练后/餐间/睡前", dosage: "每次1勺(约47g)" },
  // Cellucor
  { brandCn: "Cellucor", seriesName: "COR-Performance 乳清", category: "乳清蛋白粉", subcategory: "浓缩+分离", description: "高蛋白低糖低脂,溶解度好", keyFeatures: ["每勺25g蛋白", "低糖低脂", "快速溶解"], certifications: [], refPriceMin: 350, refPriceMax: 520, sizes: ["2lb", "4lb"], flavors: ["奶油花生酱", "乳脂软糖", "曲奇奶油", "金色奶油焦糖", "白巧覆盆子"], scienceRating: 4, targetUsers: ["增肌", "减脂"], usageTiming: "训练后", dosage: "每次1勺(约33g)" },
  // ALLMAX
  { brandCn: "ALLMAX", seriesName: "AllWhey Gold", category: "乳清蛋白粉", subcategory: "浓缩乳清", description: "性价比国际款", keyFeatures: ["每勺24g蛋白", "BCAA 5.4g", "无添加色素"], certifications: [], refPriceMin: 260, refPriceMax: 420, sizes: ["2lb", "5lb"], flavors: ["巧克力", "香草", "曲奇奶油", "法式香草", "咸味焦糖"], scienceRating: 4, targetUsers: ["增肌", "健康维持"], usageTiming: "训练后/餐间", dosage: "每次1勺(约30g)" },
  { brandCn: "ALLMAX", seriesName: "肌酸 Creatine", category: "肌酸", subcategory: "一水肌酸", description: "经典一水肌酸,纯度高", keyFeatures: ["100%一水肌酸", "无添加剂", "药品级纯度"], certifications: [], refPriceMin: 120, refPriceMax: 200, sizes: ["400g", "1000g"], flavors: ["原味无味"], scienceRating: 5, targetUsers: ["增肌", "运动表现"], usageTiming: "训练后", dosage: "每日3-5g" },
  // GAT
  { brandCn: "GAT", seriesName: "Nitraflex 预锻炼", category: "氮泵", subcategory: "高刺激预锻炼", description: "业内知名预锻炼,刺激感强,泵感和能量兼具", keyFeatures: ["含咖啡因+柠檬酸西地那非合成物", "含BCAA", "泵感配方"], certifications: [], refPriceMin: 280, refPriceMax: 450, sizes: ["30份", "45份"], flavors: ["红西柚", "蓝树莓", "菠萝", "水果潘趣", "西瓜"], scienceRating: 4, targetUsers: ["运动表现", "老手玩家"], usageTiming: "训练前30分钟", dosage: "每次1勺", cautions: "咖啡因含量高,下午晚上避免使用,新手慎用" },
  // 康比特
  { brandCn: "康比特", seriesName: "乳清蛋白粉", category: "乳清蛋白粉", subcategory: "浓缩乳清", description: "国产老牌,适合入门人群", keyFeatures: ["每份蛋白20g+", "符合国家运动营养标准", "性价比"], certifications: ["国食健注"], refPriceMin: 180, refPriceMax: 380, sizes: ["908g", "2270g"], flavors: ["香草", "巧克力", "草莓"], scienceRating: 3, targetUsers: ["健康维持", "入门人群", "学生党"], usageTiming: "训练后/餐间", dosage: "每次1勺(约30g)" },
  { brandCn: "康比特", seriesName: "肌酸单水合物", category: "肌酸", subcategory: "一水肌酸", description: "国产肌酸性价比之选", keyFeatures: ["一水肌酸", "无添加剂"], certifications: [], refPriceMin: 80, refPriceMax: 180, sizes: ["300g", "500g"], flavors: ["原味无味"], scienceRating: 4, targetUsers: ["增肌", "运动表现"], usageTiming: "训练后", dosage: "每日3-5g" },
  { brandCn: "康比特", seriesName: "康比特 复合维生素B族", category: "维生素B族", subcategory: "B 族复合", description: "B族8种维生素+生物素,运动人群和疲劳人群补充能量代谢", keyFeatures: ["B1/B2/B6/B12齐全", "每天1片", "素食胶囊"], certifications: ["国食健字"], refPriceMin: 59, refPriceMax: 89, sizes: ["60片", "120片"], scienceRating: 4, targetUsers: ["训练人群", "上班族"], usageTiming: "早餐后", dosage: "每天1片" },
  // 诺特兰德
  { brandCn: "诺特兰德", seriesName: "分离乳清蛋白粉", category: "分离乳清蛋白", subcategory: "分离蛋白", description: "抖音爆款,性价比突出,包装年轻化", keyFeatures: ["蛋白含量>85%", "低脂低糖", "主打性价比"], certifications: [], refPriceMin: 120, refPriceMax: 280, sizes: ["454g", "907g"], flavors: ["香草", "巧克力", "抹茶", "草莓"], scienceRating: 3, targetUsers: ["健康维持", "学生党", "入门"], usageTiming: "训练后/餐间", dosage: "每次1勺(约25g)" },
  { brandCn: "诺特兰德", seriesName: "复合维生素片", category: "复合维生素", subcategory: "全面营养", description: "性价比国产复合维生素", keyFeatures: ["含11种维生素+矿物质", "每日1片"], certifications: [], refPriceMin: 40, refPriceMax: 120, sizes: ["60片", "120片"], scienceRating: 3, targetUsers: ["健康维持", "上班族"], usageTiming: "早餐后", dosage: "每日1片" },
  { brandCn: "诺特兰德", seriesName: "鱼油软胶囊 Omega-3", category: "鱼油Omega-3", subcategory: "深海鱼油", description: "国产性价比鱼油", keyFeatures: ["EPA+DHA", "深海鱼提取"], certifications: [], refPriceMin: 40, refPriceMax: 120, sizes: ["100粒", "200粒"], scienceRating: 3, targetUsers: ["健康维持", "关节不适", "中老年"], usageTiming: "随餐", dosage: "每日1-3粒" },
  { brandCn: "诺特兰德", seriesName: "电解质水冲剂", category: "电解质", subcategory: "运动电解质", description: "训练中/出汗多时快速补充电解质", keyFeatures: ["钠 280mg/钾 150mg/镁 50mg", "无糖", "便携包"], certifications: ["第三方检测"], refPriceMin: 49, refPriceMax: 99, sizes: ["30条", "60条"], flavors: ["青柠", "西瓜", "蜜桃", "葡萄"], scienceRating: 4, targetUsers: ["训练人群", "耐力运动"], usageTiming: "训练中/训练后", dosage: "每次1条溶于水" },
  { brandCn: "诺特兰德", seriesName: "维生素B族片", category: "维生素B族", subcategory: "B族复合", description: "性价比 B 族片,每天1片", keyFeatures: ["8种B族", "每天1片", "抖音爆款"], certifications: ["国食健字"], refPriceMin: 29, refPriceMax: 59, sizes: ["100片", "200片"], scienceRating: 3, targetUsers: ["新手", "学生党"], usageTiming: "早餐后", dosage: "每天1片" },
  // 汤臣倍健
  { brandCn: "汤臣倍健", seriesName: "蛋白粉", category: "乳清蛋白粉", subcategory: "复合蛋白", description: "国内大众蛋白粉品牌,适合非运动人群基础补充", keyFeatures: ["乳清+大豆蛋白", "符合国家保健食品标准"], certifications: ["国食健字"], refPriceMin: 280, refPriceMax: 580, sizes: ["450g", "900g"], flavors: ["原味"], scienceRating: 3, targetUsers: ["健康维持", "中老年"], usageTiming: "早晚", dosage: "每次1勺(约10g)" },
  { brandCn: "汤臣倍健", seriesName: "多种维生素片", category: "复合维生素", subcategory: "基础营养", description: "国内复合维生素经典款", keyFeatures: ["含16种维生素和矿物质", "男女款分别"], certifications: ["国食健字"], refPriceMin: 120, refPriceMax: 280, sizes: ["60片", "120片"], scienceRating: 4, targetUsers: ["健康维持", "上班族"], usageTiming: "早餐后", dosage: "每日1片" },
  { brandCn: "汤臣倍健", seriesName: "深海鱼油", category: "鱼油Omega-3", subcategory: "深海鱼油", description: "国产鱼油大众款", keyFeatures: ["EPA+DHA", "深海原料"], certifications: ["国食健字"], refPriceMin: 80, refPriceMax: 180, sizes: ["100粒", "200粒"], scienceRating: 3, targetUsers: ["健康维持", "中老年"], usageTiming: "随餐", dosage: "每日1-2粒" },
  { brandCn: "汤臣倍健", seriesName: "健力多氨糖软骨素", category: "关节保护", subcategory: "氨糖软骨素", description: "高含量氨糖软骨素,长期保护关节", keyFeatures: ["氨糖 750mg/天", "加 Vit D", "骨健康"], certifications: ["国食健字", "蓝帽子"], refPriceMin: 120, refPriceMax: 280, sizes: ["90片", "180片"], scienceRating: 3, targetUsers: ["大重量训练人群", "关节不适"], usageTiming: "餐后", dosage: "每天3片" },
  // Wonderlab
  { brandCn: "Wonderlab", seriesName: "代餐奶昔", category: "代餐", subcategory: "小胖瓶代餐", description: "国内代餐奶昔流行款,包装时尚", keyFeatures: ["每瓶约200kcal", "含蛋白和膳食纤维", "便携小瓶装"], certifications: [], refPriceMin: 180, refPriceMax: 380, sizes: ["6瓶装", "12瓶装"], flavors: ["生椰拿铁", "海盐焦糖", "抹茶", "巧克力", "厚乳", "白桃乌龙"], scienceRating: 3, targetUsers: ["减脂", "上班族", "学生党"], usageTiming: "早餐/午餐替代", dosage: "每次1瓶" },
  { brandCn: "Wonderlab", seriesName: "益生菌瓶", category: "代餐", subcategory: "益生菌冰淇淋瓶", description: "代餐+肠道健康,包装小巧颜值高", keyFeatures: ["20亿益生菌", "低糖", "便携小瓶"], certifications: ["第三方检测"], refPriceMin: 89, refPriceMax: 159, sizes: ["7瓶装", "30瓶装"], flavors: ["原味", "莓果", "巧克力"], scienceRating: 3, targetUsers: ["女性", "减脂期"], usageTiming: "早餐/餐间", dosage: "每天1-2瓶" },
  // Swisse
  { brandCn: "Swisse", seriesName: "复合维生素 男士/女士", category: "复合维生素", subcategory: "分性别配方", description: "澳洲健康营养品代表,男女款分别", keyFeatures: ["50种营养素", "分性别配方", "TGA认证"], certifications: ["澳洲TGA"], refPriceMin: 180, refPriceMax: 380, sizes: ["60片", "120片"], scienceRating: 4, targetUsers: ["健康维持", "上班族"], usageTiming: "早餐后", dosage: "每日1片" },
  { brandCn: "Swisse", seriesName: "深海鱼油 Omega-3", category: "鱼油Omega-3", subcategory: "高浓度鱼油", description: "澳洲鱼油,EPA+DHA含量高", keyFeatures: ["1500mg鱼油", "含EPA+DHA", "TGA认证"], certifications: ["澳洲TGA"], refPriceMin: 150, refPriceMax: 320, sizes: ["200粒", "400粒"], scienceRating: 4, targetUsers: ["健康维持", "关节不适"], usageTiming: "随餐", dosage: "每日1-2粒" },
  { brandCn: "Swisse", seriesName: "维生素D3", category: "维生素D3", subcategory: "高剂量D3", description: "澳洲维生素D3", keyFeatures: ["1000IU/粒", "TGA认证", "脂溶性"], certifications: ["澳洲TGA"], refPriceMin: 80, refPriceMax: 180, sizes: ["250粒", "400粒"], scienceRating: 5, targetUsers: ["健康维持", "室内工作者"], usageTiming: "随餐", dosage: "每日1粒" },
  // GNC
  { brandCn: "GNC", seriesName: "AMP 黄金分离乳清", category: "分离乳清蛋白", subcategory: "分离蛋白", description: "GNC高端运动营养线", keyFeatures: ["每勺25g蛋白", "低糖低脂"], certifications: [], refPriceMin: 450, refPriceMax: 780, sizes: ["1.6lb", "4.7lb"], flavors: ["巧克力", "香草", "曲奇奶油"], scienceRating: 4, targetUsers: ["增肌", "减脂"], usageTiming: "训练后/餐间", dosage: "每次1勺(约30g)" },
  { brandCn: "GNC", seriesName: "男士铂金多维", category: "复合维生素", subcategory: "男士专用", description: "GNC经典男士复合维生素", keyFeatures: ["含锌+镁+B族", "男士专用配方"], certifications: [], refPriceMin: 280, refPriceMax: 480, sizes: ["90片", "180片"], scienceRating: 4, targetUsers: ["健康维持", "男性", "健身人群"], usageTiming: "早餐后", dosage: "每日2片" },
  // Nature Made
  { brandCn: "Nature Made", seriesName: "维生素D3 2000IU", category: "维生素D3", subcategory: "高剂量D3", description: "美国USP认证维生素D3", keyFeatures: ["2000IU/粒", "USP认证", "剂量精准"], certifications: ["USP"], refPriceMin: 80, refPriceMax: 180, sizes: ["100粒", "220粒"], scienceRating: 5, targetUsers: ["健康维持", "室内工作者"], usageTiming: "随餐", dosage: "每日1粒" },
  { brandCn: "Nature Made", seriesName: "鱼油 1200mg", category: "鱼油Omega-3", subcategory: "鱼油", description: "美国USP鱼油", keyFeatures: ["1200mg鱼油", "EPA+DHA", "USP认证"], certifications: ["USP"], refPriceMin: 120, refPriceMax: 250, sizes: ["100粒", "200粒"], scienceRating: 5, targetUsers: ["健康维持", "关节不适"], usageTiming: "随餐", dosage: "每日1-2粒" },
  // Blackmores
  { brandCn: "Blackmores", seriesName: "深海鱼油", category: "鱼油Omega-3", subcategory: "深海鱼油", description: "澳洲鱼油老牌", keyFeatures: ["1000mg鱼油", "低气味", "TGA认证"], certifications: ["澳洲TGA"], refPriceMin: 120, refPriceMax: 280, sizes: ["200粒", "400粒"], scienceRating: 4, targetUsers: ["健康维持", "中老年"], usageTiming: "随餐", dosage: "每日1-2粒" },
  // C4
  { brandCn: "C4", seriesName: "C4 Original 原味预锻炼", category: "氮泵", subcategory: "经典预锻炼", description: "全球预锻炼销量爆款,新手友好", keyFeatures: ["含咖啡因150mg", "含β-丙氨酸", "含肌酸"], certifications: [], refPriceMin: 180, refPriceMax: 380, sizes: ["30份", "60份"], flavors: ["水果潘趣", "蓝树莓", "西瓜", "樱桃柠檬水", "橙汁", "冰冻草莓"], scienceRating: 4, targetUsers: ["运动表现", "新手玩家"], usageTiming: "训练前20-30分钟", dosage: "每次1勺", cautions: "含咖啡因,下午晚上避免使用" },
  { brandCn: "C4", seriesName: "C4 Ultimate 至尊预锻炼", category: "氮泵", subcategory: "高刺激预锻炼", description: "C4高级版,刺激感更强", keyFeatures: ["咖啡因300mg", "泵感配方", "含瓜氨酸"], certifications: [], refPriceMin: 320, refPriceMax: 520, sizes: ["20份", "40份"], flavors: ["冰冻树莓", "橙子芒果", "西瓜糖", "蓝椰子覆盆子", "酸樱桃"], scienceRating: 4, targetUsers: ["运动表现", "老手玩家"], usageTiming: "训练前30分钟", dosage: "每次1勺", cautions: "咖啡因含量高,新手减半使用" },
  // GHOST
  { brandCn: "GHOST", seriesName: "GHOST Whey 乳清", category: "乳清蛋白粉", subcategory: "高端浓缩+分离", description: "高端蛋白粉,与糖果品牌联名口味出名", keyFeatures: ["每勺25g蛋白", "联名口味", "低糖"], certifications: [], refPriceMin: 480, refPriceMax: 720, sizes: ["2lb"], flavors: ["奇巧曲奇", "奇巧威化", "奥利奥曲奇", "花生酱奇巧", "软糖蠕虫", "樱桃饮料"], scienceRating: 4, targetUsers: ["增肌", "口味爱好者"], usageTiming: "训练后/餐间", dosage: "每次1勺(约35g)" },
  { brandCn: "GHOST", seriesName: "GHOST Legend 预锻炼", category: "氮泵", subcategory: "高端预锻炼", description: "高端预锻炼,配方透明,口味创新", keyFeatures: ["瓜氨酸4g", "β-丙氨酸3.2g", "咖啡因202mg", "配方透明"], certifications: [], refPriceMin: 380, refPriceMax: 580, sizes: ["25份", "40份"], flavors: ["酸糖", "汽水", "蓝色覆盆子", "桃子柠檬水"], scienceRating: 4, targetUsers: ["运动表现", "老手玩家"], usageTiming: "训练前30分钟", dosage: "每次1勺" },
  // Garden of Life
  { brandCn: "Garden of Life", seriesName: "Sport 有机植物蛋白", category: "植物蛋白粉", subcategory: "多源植物蛋白", description: "有机认证植物蛋白,适合素食者", keyFeatures: ["豌豆+糙米+大麻蛋白", "NSF认证", "非转基因", "素食"], certifications: ["NSF Certified for Sport", "USDA Organic", "非转基因"], refPriceMin: 380, refPriceMax: 620, sizes: ["1.5lb", "2.5lb"], flavors: ["巧克力", "香草", "原味"], scienceRating: 4, targetUsers: ["素食者", "乳糖不耐"], usageTiming: "训练后/餐间", dosage: "每次1勺(约35g)" },
  // Vega
  { brandCn: "Vega", seriesName: "Sport 高级植物蛋白", category: "植物蛋白粉", subcategory: "多源植物蛋白", description: "专业植物蛋白品牌,NSF认证", keyFeatures: ["每勺30g蛋白", "豌豆+葵花籽+南瓜籽", "NSF认证"], certifications: ["NSF Certified for Sport", "非转基因"], refPriceMin: 380, refPriceMax: 680, sizes: ["1.6lb", "4.2lb"], flavors: ["巧克力", "香草", "莓果", "花生酱", "抹茶"], scienceRating: 4, targetUsers: ["素食者", "乳糖不耐"], usageTiming: "训练后/餐间", dosage: "每次1勺(约44g)" },
  // 氧气能量
  { brandCn: "氧气能量", seriesName: "氧气能量 EGCG 绿茶提取物", category: "燃脂补剂", subcategory: "绿茶提取物", description: "EGCG 是绿茶中的多酚活性成分,可适度提高代谢", keyFeatures: ["每粒 EGCG 200mg", "低咖啡因", "素食胶囊"], certifications: ["第三方检测"], refPriceMin: 59, refPriceMax: 89, sizes: ["60粒", "120粒"], scienceRating: 3, targetUsers: ["减脂期", "咖啡因敏感者"], usageTiming: "早餐前/训练前", dosage: "每天1-2粒" },
  { brandCn: "氧气能量", seriesName: "氧气能量 β-丙氨酸", category: "β-丙氨酸", subcategory: "纯粉", description: "提升肌肉肌肽水平,延缓乳酸堆积", keyFeatures: ["每勺 3.2g β-丙氨酸", "纯度 ≥99%"], certifications: ["第三方纯度检测"], refPriceMin: 89, refPriceMax: 129, sizes: ["200g", "400g"], flavors: ["原味", "西瓜", "蓝莓"], scienceRating: 4, targetUsers: ["力量举", "HIIT训练者"], usageTiming: "训练前 30 分钟", dosage: "每次 3-5g,每日 1-2 次" },
  { brandCn: "氧气能量", seriesName: "氧气能量 L-精氨酸", category: "瓜氨酸", subcategory: "精氨酸/瓜氨酸", description: "一氧化氮前体,提升训练泵感", keyFeatures: ["每勺 6g L-精氨酸", "可与氮泵搭配"], certifications: ["第三方检测"], refPriceMin: 99, refPriceMax: 149, sizes: ["300g"], flavors: ["原味", "柠檬"], scienceRating: 3, targetUsers: ["健美爱好者", "追求泵感"], usageTiming: "训练前 30 分钟", dosage: "每次 6g" },
  // 修正
  { brandCn: "修正", seriesName: "修正 维生素D3", category: "维生素D3", subcategory: "D3 软胶囊", description: "性价比 D3 软胶囊,每粒 1000IU", keyFeatures: ["每粒 1000IU", "软胶囊吸收好"], certifications: ["国食健字"], refPriceMin: 29, refPriceMax: 59, sizes: ["60粒", "100粒"], scienceRating: 4, targetUsers: ["大众", "骨健康"], usageTiming: "早餐后", dosage: "每天1粒" },
  { brandCn: "修正", seriesName: "修正 鱼油软胶囊", category: "鱼油Omega-3", subcategory: "深海鱼油", description: "鱼油性价比之选", keyFeatures: ["EPA 180mg+DHA 120mg", "深海鱼油"], certifications: ["国食健字"], refPriceMin: 49, refPriceMax: 99, sizes: ["100粒", "200粒"], scienceRating: 4, targetUsers: ["大众", "训练人群"], usageTiming: "餐后", dosage: "每天1-2粒" },
  // FANCL
  { brandCn: "FANCL", seriesName: "FANCL 综合维生素 30+", category: "复合维生素", subcategory: "女性向多维", description: "日本无添加品牌,胶囊小、女性常用", keyFeatures: ["小颗粒易吞服", "针对女性配比", "30天分装"], certifications: ["日本厚生劳动省"], refPriceMin: 280, refPriceMax: 380, sizes: ["30袋"], scienceRating: 4, targetUsers: ["女性", "上班族"], usageTiming: "早餐后", dosage: "每天1袋" },
];

async function main() {
  const existing = await prisma.suppBrand.count();
  if (existing > 0) {
    console.log(`✓ 已有 ${existing} 个品牌,跳过 seed`);
    await prisma.$disconnect();
    return;
  }

  const brandIdMap = new Map<string, number>();
  for (const b of BRANDS) {
    const row = await prisma.suppBrand.create({ data: { ...b, verified: 1 } });
    brandIdMap.set(b.nameCn, row.id);
  }

  let count = 0;
  for (const p of PRODUCTS) {
    const brandId = brandIdMap.get(p.brandCn);
    if (!brandId) continue;
    await prisma.suppProduct.create({
      data: {
        brandId,
        seriesName: p.seriesName,
        category: p.category,
        subcategory: p.subcategory,
        description: p.description,
        keyFeatures: JSON.stringify(p.keyFeatures ?? []),
        certifications: JSON.stringify(p.certifications ?? []),
        refPriceMin: p.refPriceMin,
        refPriceMax: p.refPriceMax,
        sizes: JSON.stringify(p.sizes ?? []),
        flavors: JSON.stringify(p.flavors ?? []),
        scienceRating: p.scienceRating ?? 3,
        targetUsers: JSON.stringify(p.targetUsers ?? []),
        usageTiming: p.usageTiming,
        dosage: p.dosage,
        cautions: p.cautions,
        verified: 1,
      },
    });
    count++;
  }
  console.log(`✅ 完成: ${BRANDS.length} 个品牌, ${count} 个产品已录入`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
