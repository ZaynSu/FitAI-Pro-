"use client";

import { useState, ReactNode } from "react";
import clsx from "clsx";

export function Tabs({
  defaultValue,
  items,
  children,
}: {
  defaultValue: string;
  items: { value: string; label: string }[];
  children: Record<string, ReactNode>;
}) {
  const [cur, setCur] = useState(defaultValue);
  return (
    <div>
      <div className="flex gap-1 border-b border-ink-600 overflow-x-auto">
        {items.map((it) => (
          <button
            key={it.value}
            onClick={() => setCur(it.value)}
            className={clsx(
              "px-4 py-2 text-sm whitespace-nowrap border-b-2 transition",
              cur === it.value
                ? "text-cyan-brand border-cyan-brand"
                : "text-slate-400 border-transparent hover:text-slate-200"
            )}
          >
            {it.label}
          </button>
        ))}
      </div>
      <div className="mt-5">{children[cur]}</div>
    </div>
  );
}
