"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import clsx from "clsx";

interface TabsProps {
  defaultValue: string;
  items: { value: string; label: string }[];
  children: Record<string, ReactNode>;
  /** URL 参数 key (默认 "tab"), 不同页可不一样避免冲突 */
  paramKey?: string;
  /** 是否同步到 URL — 默认 true。设为 false 用局部 state */
  syncUrl?: boolean;
}

export function Tabs({
  defaultValue,
  items,
  children,
  paramKey = "tab",
  syncUrl = true,
}: TabsProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [localCur, setLocalCur] = useState(defaultValue);

  const urlValue = searchParams.get(paramKey);
  const cur = syncUrl ? (urlValue ?? defaultValue) : localCur;

  const switchTab = (v: string) => {
    if (syncUrl) {
      const sp = new URLSearchParams(searchParams.toString());
      sp.set(paramKey, v);
      // 切 tab 时清掉详情参数(避免内部状态紊乱)
      sp.delete("p");
      sp.delete("b");
      sp.delete("c");
      sp.delete("cat");
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    } else {
      setLocalCur(v);
    }
  };

  return (
    <div>
      {/* 横滑 tab 条,移动端可滚动 */}
      <div
        className="flex gap-1 border-b border-ink-600 overflow-x-auto -mx-2 px-2 scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
      >
        {items.map((it) => (
          <button
            type="button"
            key={it.value}
            onClick={() => switchTab(it.value)}
            className={clsx(
              "px-4 py-2.5 text-sm whitespace-nowrap border-b-2 transition shrink-0",
              cur === it.value
                ? "text-cyan-brand border-cyan-brand font-bold"
                : "text-slate-400 border-transparent hover:text-slate-200 active:text-cyan-brand"
            )}
          >
            {it.label}
          </button>
        ))}
      </div>
      <div className="mt-5">{children[cur] ?? children[defaultValue]}</div>
    </div>
  );
}
