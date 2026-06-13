"use client";
import { useState } from "react";

/** 二次确认按钮 — 第一次点击进入"确认"状态,第二次才真正提交父 form */
export function ConfirmButton({
  children, confirmLabel = "再次点击以确认", className = "btn-ghost text-rose-brand/80", formAction,
}: {
  children: React.ReactNode;
  confirmLabel?: string;
  className?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
}) {
  const [armed, setArmed] = useState(false);
  if (!armed) {
    return (
      <button
        type="button"
        onClick={() => setArmed(true)}
        className={className}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      type="submit"
      formAction={formAction as any}
      className="btn bg-rose-brand/20 border border-rose-brand/60 text-rose-brand hover:bg-rose-brand/30"
    >
      ⚠️ {confirmLabel}
    </button>
  );
}
