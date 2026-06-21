/** @type {import('next').NextConfig} */
// 手机本地版：静态导出 (output:export) → 纯静态文件，由 Capacitor 打进 APK。
// 不再有服务器：数据走 IndexedDB，AI 从手机直发。
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
