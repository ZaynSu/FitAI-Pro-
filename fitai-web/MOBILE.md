# FitAI Pro 手机 App 打包指南

> 目标：把网页应用打成安卓 **APK 测试包**，手机下载安装后独立运行（不依赖电脑）。
> 采用 **Capacitor**（把 Web 应用包进原生安卓壳）。

---

## 当前进度：Stage 0 — 验证打包链路

先用一个**占位页**编译出第一个 APK，确认你的电脑能编译、手机能安装。
通过之后再做 Stage 1+（把完整 App 改成纯手机本地版装进去）。

---

## 一、你需要先装的东西

- ✅ **Java 17**（你已装好）
- ❌ **Android SDK**（必须装，编译 APK 用）

### 装 Android SDK —— 推荐用 Android Studio（最省心）

1. 下载 Android Studio：https://developer.android.com/studio
2. 安装时勾选 **Android SDK** + **Android SDK Platform** + **Android SDK Build-Tools**
3. 安装完打开一次 Android Studio，让它自动下载 SDK（默认装在
   `C:\Users\你的用户名\AppData\Local\Android\Sdk`）

### 告诉项目 SDK 在哪

在 `fitai-web/android/` 下新建文件 `local.properties`，写一行（路径换成你的）：

```
sdk.dir=C:\\Users\\25290\\AppData\\Local\\Android\\Sdk
```

> 注意路径里的 `\` 要写成 `\\`。

---

## 二、编译 APK

### 方式 A：命令行（推荐）

在 `fitai-web` 目录下：

```powershell
npm run apk:debug
```

成功后 APK 在：
```
fitai-web/android/app/build/outputs/apk/debug/app-debug.apk
```

### 方式 B：Android Studio 图形界面

```powershell
npx cap open android
```

打开后顶部菜单 **Build → Build Bundle(s) / APK(s) → Build APK(s)**，
完成后点弹窗的 **locate** 找到 APK。

---

## 三、装到手机

1. 把 `app-debug.apk` 传到手机（微信/USB/网盘都行）
2. 手机点开 APK 安装（需在「设置 → 允许安装未知来源应用」里放行）
3. 打开 App —— 如果看到「FitAI Pro · Capacitor 测试包运行中」= **链路全通** ✅

---

## 四、改了页面后重新出包

```powershell
npm run build        # 生成静态页到 out/ (Stage 1 之后才需要)
npm run apk:debug    # 同步 + 编译 APK
```

---

## Stage 路线图

- [x] **Stage 0**：占位页 APK，验证编译/安装链路
- [ ] **Stage 1**：数据层 Prisma/SQLite → 手机本地存储（IndexedDB）
- [ ] **Stage 2**：所有页面 服务端组件 → 客户端组件；Server Actions → 客户端函数
- [ ] **Stage 3**：AI 调用从手机直发 DeepSeek/千问
- [ ] **Stage 4**：`next build`(静态导出) → 真实 App 装进 APK
- [ ] **Stage 5**：图标 / 启动屏 / 应用名 美化
