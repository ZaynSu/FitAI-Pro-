import Link from "next/link";

/** Stage 1 迁移占位页 — 该模块尚未转成手机本地版 */
export function StageStub({ title, emoji }: { title: string; emoji: string }) {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-mint-brand to-cyan-brand bg-clip-text text-transparent">
          {emoji} {title}
        </h1>
      </header>
      <div className="card text-center py-12 space-y-3">
        <div className="text-5xl">🚧</div>
        <p className="text-slate-200 font-bold text-lg">该模块正在迁移到手机本地版</p>
        <p className="text-slate-400 text-sm">
          Stage 1 正在把数据层从服务器搬到手机本地存储，<br />
          这个模块稍后上线。当前可先体验「用户档案」。
        </p>
        <Link href="/profile/" className="btn-primary inline-block mt-2">
          👤 去用户档案
        </Link>
      </div>
    </div>
  );
}
