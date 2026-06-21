<div align="center">

# 🏋️ FitAI Pro · 移动端（离线安卓版）

**一个可离线运行的 AI 健身 App —— 数据全存手机本地，AI 从手机直连，不需要服务器**

`Next.js 14` · `Capacitor` · `IndexedDB` · `TypeScript` · `DeepSeek` · `通义千问 VL`

</div>

---

## 这是什么

由 [FitAI Pro 全栈 Web 版](https://github.com/ZaynSu/fitai-pro-v2) 改造而来：把依赖服务器的部分全部搬到手机本地，用 **Capacitor** 打包成可独立安装、**完全离线运行**的安卓 APK。

| | 全栈 Web 版 | 移动端（本仓库） |
|---|---|---|
| 数据 | Prisma + SQLite（服务器） | **IndexedDB**（手机本地，杀进程不丢） |
| 逻辑 | Server Actions（服务端） | **客户端函数**（手机本地跑） |
| AI | 服务端转发 | **CapacitorHttp 从手机直连** DeepSeek / 千问（非流式，绕过 WebView 跨域） |
| 形态 | 联网网页 | **离线安卓 APK** |

功能与 Web 版一致：用户档案 · 力量训练（含 AI 教练 / 3D 疲劳图 / 进步曲线）· 补剂推荐 · 辅助工具 · 伤病筛查 · 体态评估。

---

## 架构改造三步（核心）

1. **数据层** → `lib/local-db.ts`：基于 IndexedDB 的本地文档库，提供贴近 Prisma 的 `findMany/insert/upsert/...`；品牌/产品目录从 SQLite 一次性导出为 `lib/seed-catalog.json`，首次启动灌库。
2. **页面/逻辑** → 所有页面 `"use client"` + `useLocalData` 客户端取数；Server Actions 改成本地函数。
3. **AI 直连** → `capacitor.config.ts` 开启 `CapacitorHttp`，`window.fetch` 走原生 HTTP 绕过 CORS；密钥用 `NEXT_PUBLIC_*` 打进包。

---

## 本地开发

```bash
npm install
cp .env.example .env      # 填入 NEXT_PUBLIC_DEEPSEEK_API_KEY 等
npm run dev               # 浏览器调试 http://localhost:3000
```

> 浏览器里 AI 调用会受 CORS 限制（CapacitorHttp 只在真机生效），调 UI / 本地数据没问题；真实 AI 体验请装 APK。

---

## 打包成 APK

**前置**（详见 [`MOBILE.md`](./MOBILE.md)）：
- Node.js + **Java 17**（推荐用 Android Studio 自带 JBR）
- **Android SDK**：platform-35 / build-tools-35 / platform-tools
- 新建 `android/local.properties` 写一行：`sdk.dir=你的Android\\Sdk\\路径`

**出包**：
```bash
npm run build             # next 静态导出到 out/
npx cap sync android      # 把 out/ 同步进安卓壳
cd android
./gradlew assembleDebug   # 需先 export JAVA_HOME 指向 JDK17
```
产物：`android/app/build/outputs/apk/debug/app-debug.apk` —— 传到手机点开安装即可（需允许「安装未知来源应用」）。

---

## ⚠️ 关于密钥的安全提醒

移动端是**纯客户端**，AI 密钥会被**打进 APK**。因此：
- 本仓库**只提交 `.env.example`（占位符）**，真实 `.env` 已被 gitignore，**切勿提交真实密钥**。
- 打出来的 APK 只适合**自用 / 测试**，不要公开分发（密钥可被逆向提取）。
- 要给别人跑，让他们自己在 `.env` 填 `NEXT_PUBLIC_DEEPSEEK_API_KEY` 再打包。

---

## 技术栈

| 层 | 选型 |
|---|---|
| 框架 | Next.js 14 App Router（`output: 'export'` 静态导出） |
| 打包 | Capacitor（安卓原生壳 + CapacitorHttp 原生网络） |
| 本地存储 | IndexedDB（自封装 `lib/local-db.ts`） |
| AI | DeepSeek（文本）+ 通义千问 VL（视觉），手机直连 |
| 3D / 图表 | react-three-fiber / three.js + 自绘 SVG |

```
app/        # 各页面(全 "use client")
components/ # 交互组件(action-button / save-form / 3D / 聊天框 ...)
lib/        # local-db · ai-chat · deepseek · intensity · seed-catalog.json ...
android/    # Capacitor 安卓原生工程(打 APK 用)
prisma/     # schema(本地库结构参考) + 种子脚本
```

---

## 📄 License

MIT
