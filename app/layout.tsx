import "./globals.css";
import type { Metadata } from "next";
import { Nav } from "@/components/nav";

export const metadata: Metadata = {
  title: "FitAI Pro — 运动营养 · 补剂推荐 · 伤病筛查 · 力量训练",
  description: "为力量训练用户打造的 AI 健身助手",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0f19",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="font-sans">
        <Nav />
        <main className="max-w-6xl mx-auto px-4 sm:px-5 py-4 sm:py-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-6">{children}</main>
        <footer className="text-center text-xs text-slate-600 py-6 border-t border-ink-600/30 mt-12 hidden sm:block">
          ⚠️ 本系统内容仅供参考，不构成医疗建议 · 所有数据储存于本地，不上传服务器
        </footer>
      </body>
    </html>
  );
}
