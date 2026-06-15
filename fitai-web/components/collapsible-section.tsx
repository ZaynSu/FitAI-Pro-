"use client";

import { useState, cloneElement, isValidElement, type ReactNode, type ReactElement } from "react";

/**
 * 可收起表单区块 —
 * 已有数据(hasData=true)时默认收起成摘要卡:「✅ 已填写XXX [重新填写]」;
 * 点「重新填写」展开表单(带上次保存的数据);
 * 表单内的 SaveForm 保存成功后自动收起。
 *
 * 用法: 把 SaveForm 作为唯一 child 传入,会自动注入 onSuccess 让它保存后收起。
 */
export function CollapsibleSection({
  title,
  summary,
  hasData,
  children,
  reopenLabel = "重新填写",
  savedPrefix = "已填写",
}: {
  title: string;              // 如 "用户档案"
  summary?: ReactNode;        // 收起时显示的摘要(如 "张三 · 25岁 · 增肌"),可选
  hasData: boolean;           // 是否已有保存的数据
  children: ReactElement;     // 唯一 child: 一个 SaveForm
  reopenLabel?: string;
  savedPrefix?: string;       // "已填写" / "已提交" 等
}) {
  // 初始: 有数据 → 收起; 无数据 → 展开
  const [open, setOpen] = useState(!hasData);
  // 是否曾保存过(决定收起卡显示"已填写"还是直接是初始 hasData)
  const [savedOnce, setSavedOnce] = useState(false);

  const showCollapsed = !open && (hasData || savedOnce);

  if (showCollapsed) {
    return (
      <div className="card flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-mint-brand font-bold text-sm">✅ {savedPrefix}{title}</div>
          {summary && <div className="text-slate-400 text-xs mt-1 truncate">{summary}</div>}
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-ghost text-cyan-brand text-xs shrink-0"
        >
          ✏️ {reopenLabel}
        </button>
      </div>
    );
  }

  // 展开: 注入 onSuccess 让 SaveForm 保存成功后收起
  const child = isValidElement(children)
    ? cloneElement(children as ReactElement<any>, {
        onSuccess: () => {
          setSavedOnce(true);
          setOpen(false);
          (children.props as any).onSuccess?.();
        },
      })
    : children;

  return (
    <div className="space-y-2">
      {child}
      {(hasData || savedOnce) && (
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-slate-500 text-xs hover:text-slate-300"
        >
          ↑ 收起（不修改）
        </button>
      )}
    </div>
  );
}
