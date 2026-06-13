@echo off
chcp 65001 >nul

cd /d "%~dp0fitai-web"
if errorlevel 1 (
  echo [ERROR] fitai-web folder not found next to this bat.
  pause
  exit /b 1
)

REM Ensure node is on PATH
where node >nul 2>nul
if errorlevel 1 set "PATH=C:\Program Files\nodejs;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] node not found. Install Node.js from https://nodejs.org first.
  pause
  exit /b 1
)

set NEXT_TELEMETRY_DISABLED=1

if not exist node_modules goto INSTALL
goto AFTER_INSTALL

:INSTALL
echo [FitAI Web] First run: installing dependencies, please wait 3-5 min...
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo [ERROR] npm install failed.
  pause
  exit /b 1
)

:AFTER_INSTALL
if not exist .env (
  copy .env.example .env >nul
  echo [FitAI Web] Created .env from template. Edit it to set DEEPSEEK_API_KEY.
)

REM Always sync schema (safe & fast when already in sync)
echo [FitAI Web] Syncing database schema...
call node_modules\.bin\prisma db push >nul 2>nul
if errorlevel 1 (
  echo [ERROR] prisma db push failed.
  pause
  exit /b 1
)

REM Seed brands/products if empty (idempotent — skips when already present)
echo [FitAI Web] Seeding brands/products if empty...
call node_modules\.bin\tsx prisma\seed.ts

echo.
echo [FitAI Web] Starting dev server at http://localhost:3000
echo [FitAI Web] Press Ctrl+C to stop.
echo.
call npm run dev
pause
