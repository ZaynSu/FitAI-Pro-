import { CoachChat } from "@/components/coach-chat";

export const dynamic = "force-dynamic";

export default function CoachPage() {
  return (
    <div className="space-y-6">
      <header>
        <div className="card-title">COACH</div>
        <h1 className="display text-3xl text-cyan-brand mt-1">AI 教练</h1>
        <p className="text-slate-400 text-sm mt-1">
          基于你的档案、PR、训练历史、伤病、在用补剂个性化回答
        </p>
      </header>

      <CoachChat />
    </div>
  );
}
