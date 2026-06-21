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

## 重新出包（Stage 1 之后的正式流程）

> 用 PowerShell（Node 在 PATH），不要用 git-bash 跑 npm（bash 里 node 不在 PATH）。

```powershell
cd C:\Users\25290\Desktop\AI_Fitness\fitai-web
$env:NEXT_TELEMETRY_DISABLED=1   # 必须：否则遥测写 AppData 触发 EXDEV 崩溃
npm run build                    # 静态导出到 out/
npx cap sync android             # 把 out/ 拷进安卓壳
```

编译 APK（gradle 用 Android Studio 自带 JBR 当 JAVA_HOME，git-bash 里跑）：

```bash
cd /c/Users/25290/Desktop/AI_Fitness/fitai-web/android
export JAVA_HOME="/c/Program Files/Android/Android Studio/jbr"
export PATH="$JAVA_HOME/bin:$PATH"
sh ./gradlew assembleDebug --no-daemon
```

产物：`android/app/build/outputs/apk/debug/app-debug.apk`

### 踩过的坑
- **EXDEV: cross-device link** —— Next 遥测写 `%APPDATA%\nextjs-nodejs` 失败（OneDrive 重定向）。`$env:NEXT_TELEMETRY_DISABLED=1` 解决。
- **'node' 不是内部或外部命令** —— git-bash 的 PATH 没有 node。npm 相关命令一律用 PowerShell。
- **传手机后变 `app-debug.apk.1`** —— 旧同名文件没删导致系统加 `.1` 后缀，安装器认不出。传之前删掉旧文件，或装前把后缀改回 `.apk`。

---

## Stage 路线图

- [x] **Stage 0**：占位页 APK，验证编译/安装链路
- [x] **Stage 1**：数据层 Prisma/SQLite → 手机本地 IndexedDB（`lib/local-db.ts`）；
      首页 + 用户档案已转纯客户端；其余 7 模块暂为占位桩页。**静态导出 + APK 链路已通。**
- [ ] **Stage 1 验证**：手机装 `FitAI-Stage1.apk`，填档案 → 杀进程重开 → 数据还在 ✅
- [ ] **Stage 2**：把训练/补剂/装备/伤病/体态/首页 逐个转客户端组件（数据层已就绪）
- [ ] **Stage 3**：AI 调用从手机直发 DeepSeek/千问（key 打进包）
- [ ] **Stage 4**：图标 / 启动屏 / 应用名 美化

### Stage 1 改造要点（给后续模块照搬）
- 数据访问 `lib/*.ts`：把 `prisma.xxx` 换成 `lib/local-db` 的 `findFirst/findMany/insert/upsert/update/deleteMany`，函数签名不变。
- 页面：顶部加 `"use client"`，删 `export const dynamic`；用 `useLocalData(loader)` 替代顶层 `await`；保存成功 `onSuccess={reload}` 替代 `revalidatePath`。
- actions.ts：删 `"use server"` 和 `revalidatePath`，变普通 async 函数。
- API 路由不支持静态导出，已暂移到 `_disabled/api/`，Stage 3 改客户端直发。
