"use client";
// 单按钮触发一个客户端 action（原 <form action={serverAction}> 在静态导出里不会执行）。
// 把隐藏字段用 fields 传进去，点击时组装成 FormData 调用 action，带 busy 反馈 + 完成回调。
import { useState, type ReactNode } from "react";

export function ActionButton({
  action,
  fields,
  children,
  className,
  busyLabel,
  onDone,
  confirm,
  disabled,
}: {
  action: (fd: FormData) => Promise<void> | void;
  fields?: Record<string, string | number>;
  children: ReactNode;
  className?: string;
  busyLabel?: ReactNode;
  /** 成功后回调（通常是父页面的 reload，或跳转） */
  onDone?: () => void;
  /** 传字符串则点击先弹确认框 */
  confirm?: string;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const click = async () => {
    if (busy) return;
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    try {
      const fd = new FormData();
      for (const [k, v] of Object.entries(fields ?? {})) fd.set(k, String(v));
      await action(fd);
      onDone?.();
    } catch (e) {
      console.error("[ActionButton] action failed:", e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" onClick={click} disabled={busy || disabled} className={className}>
      {busy ? (busyLabel ?? <span className="inline-block w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin align-middle" />) : children}
    </button>
  );
}
