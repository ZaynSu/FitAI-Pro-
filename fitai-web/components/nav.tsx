"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const items = [
  { href: "/", label: "首页", emoji: "⚡" },
  { href: "/profile", label: "档案", emoji: "👤" },
  { href: "/training", label: "训练", emoji: "🏋️" },
  { href: "/anatomy", label: "解剖图", emoji: "🧬" },
  { href: "/posture", label: "体态评估", emoji: "🧍" },
  { href: "/injuries", label: "伤病", emoji: "🩹" },
  { href: "/supplements", label: "补剂", emoji: "💊" },
  { href: "/gear", label: "装备", emoji: "🎽" },
  { href: "/cycle", label: "周期", emoji: "🌙" },
  { href: "/coach", label: "AI 教练", emoji: "🤖" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="sticky top-0 z-30 backdrop-blur bg-ink-900/70 border-b border-ink-600/60">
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
                  "px-3 py-1.5 rounded-lg text-sm whitespace-nowrap transition",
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
  );
}
