@echo off
chcp 936 >nul
title 五周年 · 本地预览
cd /d "%~dp0"

set PORT=8899

where python >nul 2>nul
if errorlevel 1 (
  where py >nul 2>nul
  if errorlevel 1 (
    echo [错误] 没有找到 Python，请先安装 Python 3 后再双击本文件。
    pause
    exit /b 1
  )
  set "PY=py"
) else (
  set "PY=python"
)

echo.
echo   正在启动本地服务：http://127.0.0.1:%PORT%/%%E7%%BA%%AA%%E5%%BF%%B5%%E6%%97%%A5%%E9%%A1%%B9%%E7%%9B%%AE.html
echo   浏览器会自动打开；关闭那个最小化的服务窗口即可停止。
echo.

start "五周年-本地服务" /min %PY% -m http.server %PORT%
timeout /t 2 >nul
start "" "http://127.0.0.1:%PORT%/%%E7%%BA%%AA%%E5%%BF%%B5%%E6%%97%%A5%%E9%%A1%%B9%%E7%%9B%%AE.html"

echo   已启动。若浏览器没有自动打开，请手动访问上面的地址。
echo.
pause
