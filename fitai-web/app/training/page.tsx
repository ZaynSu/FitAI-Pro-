export default function Page() {
  return (
    <div className="card text-center py-16">
      <div className="text-5xl">🚧</div>
      <h1 className="font-display text-3xl text-cyan-brand mt-3">力量训练</h1>
      <p className="text-slate-400 mt-2 text-sm">原 pages/4_力量训练.py (2167 行) 正在 1:1 移植到新栈中,最大件 — 拆成多次提交。</p>
      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        {["AI 训练计划", "计划模板库", "训练日历", "今日训练", "AI 联动建议", "进步曲线"].map((t) =>
          <span key={t} className="pill border border-cyan-brand/30 text-cyan-brand text-xs">{t}</span>
        )}
      </div>
    </div>
  );
}
