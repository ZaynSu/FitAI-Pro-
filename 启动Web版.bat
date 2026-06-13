@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0fitai-web"

REM Ensure node is on PATH (some users only have it in Git Bash)
where node >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
  )
)

set NEXT_TELEMETRY_DISABLED=1

if not exist node_modules (
  echo [FitAI Web] First run: installing dependencies (3-5 min)...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [FitAI Web] npm install failed. Try: cd fitai-web ^&^& npm install
    pause
    exit /b 1
  )
)

if not exist .env (
  echo [FitAI Web] Creating .env from template...
  copy .env.example .env >nul
  echo.
  echo *** Edit fitai-web\.env to set DEEPSEEK_API_KEY for AI features.
  echo *** Without a key, AI features fall back to mock results.
  echo.
)

if not exist prisma\dev.db (
  echo [FitAI Web] Initializing database...
  call node_modules\.bin\prisma db push
)

echo.
echo [FitAI Web] Starting dev server at http://localhost:3000
echo [FitAI Web] Press Ctrl+C to stop.
echo.
call npm run dev
pause
