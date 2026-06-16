import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.fitai.pro",
  appName: "FitAI Pro",
  // Next.js 静态导出输出目录(next build with output:'export' → out/)
  // Stage 0 先放占位 index.html 验证打包链路
  webDir: "out",
  android: {
    // 允许调试 debug APK 里的 webview
    webContentsDebuggingEnabled: true,
  },
};

export default config;
