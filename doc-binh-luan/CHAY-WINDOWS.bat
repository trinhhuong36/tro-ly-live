@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo May chua co Node.js. Tai ban LTS o https://nodejs.org roi cai, xong bam lai file nay.
  pause
  exit /b
)
if not exist node_modules (
  echo Lan dau: dang cai thu vien, cho 1-2 phut...
  call npm install --omit=dev
)
node doc.js %*
pause
