@echo off
chcp 65001 >nul
cd /d "%~dp0fitai-web"

REM 确保 node 在 PATH (开发机可能只在 git bash 装了 node)
where node >nul 2>nul
if errorlevel 1 (
    if exist "C:\Program Files\nodejs\node.exe" (
        set "PATH=C:\Program Files\nodejs;%PATH%"
    )
)

set NEXT_TELEMETRY_DISABLED=1

if not exist node_modules (
    echo [FitAI Web] 首次启动,安装依赖(约 3-5 分钟)...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        echo [FitAI Web] npm install 失败,请手动 cd fitai-web ^&^& npm install
        pause & exit /b 1
    )
)

if not exist .env (
    echo [FitAI Web] 创建 .env 配置...
    copy .env.example .env >nul
    echo.
    echo *** 请编辑 fitai-web\.env 填入 DEEPSEEK_API_KEY 后再启动. ***
    echo *** 当前没有 key 也能跑,但 AI 功能会走降级 mock. ***
    echo.
)

if not exist prisma\dev.db (
    echo [FitAI Web] 初始化数据库...
    call node_modules\.bin\prisma db push
)

echo [FitAI Web] 启动开发服务器 http://localhost:3000
call npm run dev
pause
