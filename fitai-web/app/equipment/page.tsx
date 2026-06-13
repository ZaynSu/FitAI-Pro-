export default function Page() {
  return (
    <div className="card text-center py-16">
      <div className="text-5xl">🚧</div>
      <h1 className="font-display text-3xl text-cyan-brand mt-3">辅助工具</h1>
      <p className="text-slate-400 mt-2 text-sm">原 pages/5_辅助工具.py 正在 1:1 移植到新栈中(下一轮提交)。</p>
      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        {["智能推荐", "工具品类", "品牌产品库", "我的评测", "AI 顾问"].map((t) =>
          <span key={t} className="pill border border-cyan-brand/30 text-cyan-brand text-xs">{t}</span>
        )}
      </div>
    </div>
  );
}
