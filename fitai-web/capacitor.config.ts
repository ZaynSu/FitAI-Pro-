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
  plugins: {
    // 把 window.fetch 走原生 HTTP，绕过 WebView 的 CORS，
    // 让手机能直发 DeepSeek / 通义千问 API（方案甲，非流式）。
    CapacitorHttp: { enabled: true },
  },
};

export default config;
