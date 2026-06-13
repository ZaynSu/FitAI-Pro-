import "./globals.css";
import type { Metadata } from "next";
import { Nav } from "@/components/nav";
import { ensureDefaultUser } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "FitAI Pro — 把你的'好像'变成'确定'",
  description: "为力量训练用户打造的 AI 健身助手",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await ensureDefaultUser().catch(() => {});
  return (
    <html lang="zh-CN">
      <body className="font-sans">
        <Nav />
        <main className="max-w-6xl mx-auto px-5 py-6">{children}</main>
      </body>
    </html>
  );
}
