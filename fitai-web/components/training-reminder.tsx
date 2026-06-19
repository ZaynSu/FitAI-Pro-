"use client";
// 训练提醒横幅 — 接近/到点的待训练日程
// 首页 + 训练页共用。开始训练 / 推迟30分钟 / 跳过本次
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startFromScheduleAction, delayScheduleAction, updateScheduleStatusAction } from "@/app/training/actions";
import { ActionButton } from "./action-button";

export function TrainingReminders({ dueSchedules, gender, onChanged }: { dueSchedules: any[]; gender?: string | null; onChanged?: () => void }) {
  const router = useRouter();
  const items = dueSchedules
    .map((s) => {
      let di: any = {};
      try { di = JSON.parse(s.plan?.daysData ?? "{}"); } catch {}
      const day = s.plan?.planType === "weekly" ? di[String(s.weekdayIndex ?? 0)] : di.single;
      const isPeriod = (s.notes ?? "").toLowerCase() === "period_rest" && gender === "女";
      return { s, day, isPeriod };
    })
    .filter(({ day, isPeriod }) => !day?.is_rest && !isPeriod); // 休息日/经期不提醒训练

  if (!items.length) return null;

  return (
    <div className="space-y-3">
      {items.map(({ s, day }) => (
        <div key={s.id} className="rounded-xl border-2 border-cyan-brand bg-gradient-to-r from-cyan-brand/15 to-violet-brand/15 p-4">
          <div className="text-xs text-slate-400 tracking-widest">⏰ 训练提醒</div>
          <div className="text-cyan-brand font-bold text-xl mt-1">
            {s.plan?.planName} · {s.scheduleTime}
          </div>
          <div className="text-slate-300 text-sm mt-1">
            今天练:<span className="pill bg-mint-brand/15 border border-mint-brand/30 text-mint-brand text-xs ml-1">{day?.muscle_group ?? "训练"}</span> · 准备开始训练
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3">
            <ActionButton
              action={startFromScheduleAction}
              fields={{ scheduleId: s.id }}
              onDone={() => { onChanged?.(); router.push("/training?tab=today"); }}
              className="btn-primary w-full"
            >
              ✅ 开始训练
            </ActionButton>
            <ActionButton
              action={delayScheduleAction}
              fields={{ id: s.id, minutes: 30 }}
              onDone={onChanged}
              className="btn-ghost w-full"
            >
              ⏰ 推迟30分
            </ActionButton>
            <ActionButton
              action={updateScheduleStatusAction}
              fields={{ id: s.id, status: "skipped" }}
              onDone={onChanged}
              className="btn-ghost w-full text-rose-brand/80"
            >
              ❌ 跳过
            </ActionButton>
          </div>
          <Link href="/training?tab=today" className="text-xs text-cyan-brand mt-2 inline-block">→ 去今日训练</Link>
        </div>
      ))}
    </div>
  );
}
