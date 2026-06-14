"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";

interface SaveFormProps {
  action: (formData: FormData) => Promise<void> | void;
  children: ReactNode;
  successMsg?: string;
  className?: string;
  /** 提交后是否清空表单(默认 false 保留填的值) */
  resetOnSuccess?: boolean;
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
}: SaveFormProps) {
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(() => {
      Promise.resolve(action(fd))
        .then(() => {
          setToast({ type: "ok", msg: successMsg });
          if (resetOnSuccess) form.reset();
          setTimeout(() => setToast(null), 2500);
        })
        .catch((err: any) => {
          setToast({ type: "err", msg: `❌ ${err?.message ?? "保存失败"}` });
          setTimeout(() => setToast(null), 4000);
        });
    });
  };

  return (
    <>
      <form onSubmit={handleSubmit} className={className} aria-busy={pending}>
        <fieldset disabled={pending} className="contents">
          {children}
        </fieldset>
      </form>
      <Toast pending={pending} toast={toast} />
    </>
  );
}

function Toast({
  pending,
  toast,
}: {
  pending: boolean;
  toast: { type: "ok" | "err"; msg: string } | null;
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
      保存中…
    </span>
  ) : (
    toast?.msg
  );
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed z-50 top-4 left-1/2 -translate-x-1/2 px-5 py-3 rounded-xl shadow-glow font-bold text-base text-ink-950 ${bg}`}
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
