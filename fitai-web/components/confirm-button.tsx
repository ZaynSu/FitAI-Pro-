"use client";
import { useState, type ReactNode } from "react";

/**
 * 2 步确认按钮 — 独立组件,不依赖父 form。
 * 第一次点击进入"armed"状态,第二次直接调用传入的 action。
 * 完成后显示 toast。
 */
export function ConfirmButton({
  children,
  confirmLabel = "再次点击以确认",
  className = "btn-ghost text-rose-brand/80 w-full",
  action,
  successMsg = "🗑️ 已清空",
}: {
  children: ReactNode;
  confirmLabel?: string;
  className?: string;
  /** 服务端 action 或客户端回调 */
  action: () => void | Promise<void>;
  successMsg?: string;
}) {
  const [armed, setArmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fire = () => {
    if (pending) return;
    setPending(true);
    Promise.resolve(action())
      .then(() => {
        setToast(successMsg);
        setArmed(false);
        setTimeout(() => setToast(null), 2500);
      })
      .catch((e: any) => {
        setToast(`❌ ${e?.message ?? "操作失败"}`);
        setTimeout(() => setToast(null), 4000);
      })
      .finally(() => setPending(false));
  };

  if (!armed) {
    return (
      <button type="button" onClick={() => setArmed(true)} className={className}>
        {children}
      </button>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={fire}
        disabled={pending}
        className="btn bg-rose-brand/20 border border-rose-brand/60 text-rose-brand hover:bg-rose-brand/30 w-full"
      >
        {pending ? "处理中…" : `⚠️ ${confirmLabel}`}
      </button>
      {toast && (
        <div className="fixed z-50 top-20 left-1/2 -translate-x-1/2 px-5 py-3 rounded-xl bg-mint-brand/90 text-ink-950 font-bold shadow-glow">
          {toast}
        </div>
      )}
    </>
  );
}
