"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const items = [
  { href: "/", label: "首页", emoji: "⚡" },
  { href: "/profile", label: "用户档案", short: "档案", emoji: "👤" },
  { href: "/training", label: "力量训练", short: "训练", emoji: "🏋️" },
  { href: "/posture", label: "体态评估", short: "体态", emoji: "🧍" },
  { href: "/supplements", label: "补剂推荐", short: "补剂", emoji: "💊" },
  { href: "/equipment", label: "辅助工具", short: "工具", emoji: "🛡️" },
  { href: "/injury", label: "伤病筛查", short: "伤病", emoji: "🩺" },
];

export function Nav() {
  const path = usePathname();
  return (
    <>
      {/* 桌面顶部导航 */}
      <nav className="hidden sm:block sticky top-0 z-30 backdrop-blur bg-ink-900/70 border-b border-ink-600/60">
        <div className="max-w-6xl mx-auto px-5 h-14 flex items-center gap-1">
          <Link href="/" className="font-display text-xl text-cyan-brand mr-4">
            FitAI<span className="text-mint-brand">Pro</span>
          </Link>
          <div className="flex gap-1 overflow-x-auto">
            {items.map((it) => {
              const active = path === it.href || (it.href !== "/" && path.startsWith(it.href));
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  className={clsx(
                    "px-3 py-2 rounded-lg text-sm whitespace-nowrap transition",
                    active
                      ? "bg-cyan-brand/15 text-cyan-brand border border-cyan-brand/40"
                      : "text-slate-300 hover:bg-ink-700/60 border border-transparent"
                  )}
                >
                  <span className="mr-1">{it.emoji}</span>
                  {it.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* 移动端顶部 Logo */}
      <header className="sm:hidden sticky top-0 z-30 backdrop-blur bg-ink-900/85 border-b border-ink-600/60 h-12 px-4 flex items-center justify-between">
        <Link href="/" className="font-display text-lg text-cyan-brand">
          FitAI<span className="text-mint-brand">Pro</span>
        </Link>
        <span className="text-xs text-slate-500">
          {items.find((it) => path === it.href || (it.href !== "/" && path.startsWith(it.href)))?.label ?? ""}
        </span>
      </header>

      {/* 移动端底部 Tab Bar(iOS 风) */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-ink-900/95 backdrop-blur border-t border-ink-600/60 grid grid-cols-7 pb-[env(safe-area-inset-bottom)]">
        {items.map((it) => {
          const active = path === it.href || (it.href !== "/" && path.startsWith(it.href));
          return (
            <Link
              key={it.href}
              href={it.href}
              className={clsx(
                "flex flex-col items-center justify-center py-2 transition active:scale-95",
                active ? "text-cyan-brand" : "text-slate-400"
              )}
            >
              <span className="text-lg leading-none">{it.emoji}</span>
              <span className="text-[10px] mt-0.5">{it.short ?? it.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
