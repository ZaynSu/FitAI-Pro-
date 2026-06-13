# FitAI Pro Web

> 基于 PRD v0.6 重写的全栈版本。**Next.js 14 (App Router) + TypeScript + Prisma + SQLite + DeepSeek API**

老的 Streamlit 项目在仓库根目录保持不动，本项目存放于 `fitai-web/`。

## 本轮已实现的 PRD 功能

| PRD 章节 | 功能 | 入口 |
|---------|------|------|
| 6.1 / 痛点 1-3 | 训练记录 · 自动 PR 追踪 · 训练历史 | `/training` |
| 6.3 | 力量训练专用强度模型（容量×强度×频率 + 各肌群恢复时间） | `/training`、`/anatomy` |
| 6.1 + 6.2 | AI 训后总结报告（结束训练自动生成） | `/training/[id]` |
| 6.7 v1 | **AI 用户记忆**（档案+PR+补剂+伤病自动注入 system prompt） | 所有 AI 调用 |
| 6.1 3D 肌肉解剖 | 10 级颜色分级 · 鼠标悬停查看肌群明细 | `/anatomy` |
| **6.5 体态评估 v1** | 4 张照片 · DeepSeek 视觉 AI 识别 + 改善动作推荐 + 隐私设计 | `/posture` |
| 6.4 | 补剂管理 · 在用清单 · AI 三分类（推荐/安慰/不符合） | `/supplements` |
| 6.7 | AI 教练流式对话 | `/coach` |

## 快速启动

**方式 A：双击根目录的 `启动Web版.bat`**（推荐，会自动装依赖、初始化数据库、启动）

**方式 B：手动**
```powershell
cd fitai-web
copy .env.example .env
# 编辑 .env 填入 DEEPSEEK_API_KEY
npm install
npm run db:push   # 初始化 SQLite
npm run dev
```

打开 http://localhost:3000

> Windows 注意：如果 npm 报 `'node' 不是内部或外部命令`，说明 Node.js 没加到系统 PATH。
> 解决：把 `C:\Program Files\nodejs` 加到环境变量，或直接用 `启动Web版.bat`（已处理）。

## 没有 DeepSeek key 时的降级

- **AI 教练**：返回提示文案，不真实调用
- **体态评估**：用 `MOCK_RESULT` 示例填充 UI（圆肩+头前引示例）
- **补剂 AI 分类**：用启发式打标签
- **训后总结**：返回纯数据描述

所有功能仍可正常进入和点击，方便先看 UI。

## 数据库

- 单用户 MVP，`id=1` 在首次访问时自动建出（`lib/prisma.ts` 的 `ensureDefaultUser`）
- SQLite 文件：`fitai-web/prisma/dev.db`
- 修改 `schema.prisma` 后跑 `npm run db:push`
- 查看数据：`npm run db:studio`

## 体态照片存储

上传的照片保存到 `fitai-web/public/uploads/posture/`，仅本机可访问。

## 文件结构

```
fitai-web/
├── app/
│   ├── layout.tsx              # 全局布局 + 导航
│   ├── page.tsx                # 首页 dashboard
│   ├── profile/                # 用户档案
│   ├── training/               # 训练记录 + 强度模型 + AI 总结
│   │   └── [id]/page.tsx       # 单次训练详情
│   ├── anatomy/                # 3D 肌肉解剖图
│   ├── posture/                # 体态评估 v1
│   ├── supplements/            # 补剂管理
│   ├── coach/                  # AI 教练
│   └── api/coach/route.ts      # 流式聊天 API
├── components/
│   ├── nav.tsx                 # 顶部导航
│   ├── anatomy3d.tsx           # react-three-fiber 3D 人体
│   └── coach-chat.tsx          # 流式聊天 UI
├── lib/
│   ├── prisma.ts               # Prisma 单例
│   ├── deepseek.ts             # DeepSeek 文本+视觉客户端
│   ├── memory.ts               # AI 用户记忆 Prompt 构造
│   ├── intensity.ts            # 力量训练强度模型
│   ├── exercises.ts            # 动作→肌群映射库
│   └── posture.ts              # 体态评估 Prompt + Schema
└── prisma/schema.prisma        # 数据模型
```

## PRD 还没做（按优先级排序，可后续接力）

- 训练计划生成 + 训前状态评估 + 重量建议（PRD 6.2）
- 体态评估 v2：AI 读训练数据找"元凶动作"+ 一键修改计划（PRD 6.5.3）
- 训记式深度统计 + 图表（PRD 8.2 学训记的什么）
- 月经周期 / 伤病模块的完整 UI（schema 已就绪）
- 多用户系统 + 鉴权（当前是单机单用户 MVP）
- 部署到 Vercel + 平迁到 Postgres
