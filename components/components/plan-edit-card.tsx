"use client";

import { useRouter } from "next/navigation";
import { SaveForm } from "./save-form";
import { PlanEditor } from "./plan-editor";
import { createManualPlanAction, updatePlanAction } from "@/app/training/actions";

/**
 * 计划新建/编辑卡 — 保存成功后自动跳回计划列表(收起编辑表单)。
 */
export function PlanEditCard({
  isNew,
  editing,
  daysObj,
  onSaved,
}: {
  isNew: boolean;
  editing: any;
  daysObj: any;
  /** 保存成功后刷新父页面计划列表(否则静态导出下新计划不显示) */
  onSaved?: () => void;
}) {
  const router = useRouter();
  return (
    <SaveForm
      action={isNew ? createManualPlanAction : updatePlanAction}
      successMsg={isNew ? "✅ 计划已创建" : "✅ 计划已更新"}
      className="card space-y-4"
      onSuccess={() => { onSaved?.(); router.push("/training?tab=plans"); }}
    >
      {!isNew && <input type="hidden" name="id" value={editing.id} />}
      <p className="text-cyan-brand font-bold text-lg">{isNew ? "✨ 新建计划" : "✏️ 编辑计划"}</p>
      <PlanEditor
        initialName={editing?.planName ?? ""}
        initialDesc={editing?.description ?? ""}
        initialType={editing?.planType ?? "single"}
        initialDays={daysObj}
      />
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-primary">💾 保存</button>
        <a href="/training?tab=plans" className="btn-ghost text-center">取消</a>
      </div>
    </SaveForm>
  );
}
