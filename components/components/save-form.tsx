"use client";

import { useState, type FormEvent, type ReactNode } from "react";

interface SaveFormProps {
  action: (formData: FormData) => Promise<void> | void;
  children: ReactNode;
  successMsg?: string;
  className?: string;
  /** 提交后是否清空表单(默认 false 保留填的值) */
  resetOnSuccess?: boolean;
  /** 保存成功回调(给 CollapsibleSection 收起表单用) */
  onSuccess?: () => void;
  /** 进行中提示文案(默认「保存中…」;AI 等待类可改成「评估中…」) */
  pendingMsg?: string;
}

/**
 * 表单包装组件 — 提交时显示「保存中...」spinner,
 * 完成后显示「✅ 已保存」toast(2.5s 自动消失),
 * 失败显示「❌ 错误信息」toast(4s)。
 * 所有保存类按钮统一用这个,解决无反馈问题。
 */
export function SaveForm({
  action,
  children,
  successMsg = "✅ 已保存",
  className,
  resetOnSuccess = false,
  onSuccess,
  pendingMsg = "保存中…",
}: SaveFormProps) {
  // 关键: 用显式 busy 状态而非 useTransition。
  // useTransition 的 isPending 只跟踪同步渲染,对 await 一个长耗时(10-30s)的 AI 请求
  // 几乎立刻就变回 false,导致转圈"闪一下就没"。busy 手动在 await 前后置真/置假,
  // 才能让加载反馈完整持续到请求返回。
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return; // 防止提交中重复点击
    const form = e.currentTarget;
    // 同步捕获 FormData,确保拿到用户填的所有值
    const fd = new FormData(form);
    setBusy(true);
    Promise.resolve(action(fd))
      .then(() => {
        setToast({ type: "ok", msg: successMsg });
        if (resetOnSuccess) form.reset();
        setTimeout(() => setToast(null), 2500);
        onSuccess?.();
      })
      .catch((err: any) => {
        setToast({ type: "err", msg: `❌ ${err?.message ?? "保存失败"}` });
        setTimeout(() => setToast(null), 4000);
      })
      .finally(() => setBusy(false));
  };

  return (
    <>
      {/* 不用 fieldset disabled — 那会把 input 排除出 FormData(虽然这里已提前捕获,
          但去掉更稳妥)。pending 时按 aria-busy + 透明度提示,handleSubmit 内部守卫防双击 */}
      <form onSubmit={handleSubmit} className={className} aria-busy={busy} style={busy ? { opacity: 0.7, pointerEvents: "none" } : undefined}>
        {children}
      </form>
      {/* 就地加载横幅 — 紧贴按钮下方,确保用户点完一定看得到(顶部 fixed toast 会被标题栏挡住) */}
      {busy && (
        <div className="mt-3 flex items-center justify-center gap-3 rounded-xl border border-cyan-brand/50 bg-cyan-brand/10 px-4 py-4 text-cyan-brand font-bold animate-pulse">
          <span className="inline-block w-5 h-5 border-2 border-cyan-brand border-t-transparent rounded-full animate-spin shrink-0" />
          {pendingMsg}
        </div>
      )}
      <Toast pending={busy} toast={toast} pendingMsg={pendingMsg} />
    </>
  );
}

function Toast({
  pending,
  toast,
  pendingMsg = "保存中…",
}: {
  pending: boolean;
  toast: { type: "ok" | "err"; msg: string } | null;
  pendingMsg?: string;
}) {
  if (!pending && !toast) return null;
  const bg = pending
    ? "bg-cyan-brand/90"
    : toast?.type === "ok"
    ? "bg-mint-brand/90"
    : "bg-rose-brand/90";
  const content = pending ? (
    <span className="inline-flex items-center gap-2">
      <span className="inline-block w-4 h-4 border-2 border-ink-950 border-t-transparent rounded-full animate-spin" />
      {pendingMsg}
    </span>
  ) : (
    toast?.msg
  );
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed z-50 top-20 left-1/2 -translate-x-1/2 px-5 py-3 rounded-xl shadow-glow font-bold text-base text-ink-950 ${bg}`}
      style={{ animation: "fadeIn .2s ease-out" }}
    >
      {content}
    </div>
  );
}

/**
 * 单独的提交按钮 — 在 SaveForm 内自动 disabled。
 * 也可以直接用 <button className="btn-primary">,
 * 但这个会在 pending 时显示加载状态。
 */
export function SubmitButton({
  children,
  className = "btn-primary",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <button type="submit" className={className}>
      {children}
    </button>
  );
}
