"use client";
// 首页 — Stage 1 验证版（待 Stage 2 完整复刻原 app.py）
// 读一次本地档案做问候，验证 IndexedDB 在首页也能正常读。
import Link from "next/link";
import { loadProfile } from "@/lib/profile";
import { useLocalData } from "@/lib/use-local-data";

const MODULES = [
  { href: "/profile/", label: "用户档案", emoji: "👤", live: true, desc: "基础 + 进阶档案 / 经期管理" },
  { href: "/training/", label: "力量训练", emoji: "🏋️", live: false, desc: "训练记录 / AI 教练 / 进步曲线" },
  { href: "/posture/", label: "体态评估", emoji: "🧍", live: false, desc: "拍照 AI 体态识别" },
  { href: "/supplements/", label: "补剂推荐", emoji: "💊", live: false, desc: "品牌库 / 个性化推荐" },
  { href: "/equipment/", label: "辅助工具", emoji: "🛡️", live: false, desc: "护具 / 装备评测" },
  { href: "/injury/", label: "伤病筛查", emoji: "🩺", live: false, desc: "AI 多轮问诊" },
];

export default function HomePage() {
  const { data } = useLocalData(async () => ({ profile: await loadProfile() }));
  const name = data?.profile?.name;

  return (
    <div className="space-y-6">
      <header className="pt-2">
        <h1 className="font-display text-4xl bg-gradient-to-r from-cyan-brand to-mint-brand bg-clip-text text-transparent">
          FitAI Pro
        </h1>
        <p className="text-slate-400 text-sm mt-2">
          {name ? `欢迎回来，${name} 👋` : "AI 健身助手 · 所有数据存在你手机本地"}
        </p>
      </header>

      <div className="rounded-xl border border-cyan-brand/30 bg-cyan-brand/5 px-4 py-3 text-sm text-slate-300">
        📦 <b className="text-cyan-brand">Stage 1 验证版</b>：数据层已搬到手机本地（IndexedDB）。
        先把「用户档案」填一下、杀进程重开看数据还在不在；其余模块正在陆续迁移。
      </div>

      <div className="grid grid-cols-2 gap-3">
        {MODULES.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="card hover:border-cyan-brand/50 transition active:scale-95 relative"
          >
            <div className="text-3xl">{m.emoji}</div>
            <div className="font-bold text-slate-100 mt-2 flex items-center gap-1">
              {m.label}
              {m.live ? (
                <span className="text-[10px] text-mint-brand border border-mint-brand/40 rounded px-1">已上线</span>
              ) : (
                <span className="text-[10px] text-slate-500 border border-slate-600/40 rounded px-1">迁移中</span>
              )}
            </div>
            <div className="text-xs text-slate-400 mt-1">{m.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
