@echo off
setlocal
cd /d "%~dp0"
echo ========================================================
echo   ENG-EXAM STUDIO - 1-CLICK GITHUB ATOMIC DEPLOY (PC)
echo ========================================================
where python >nul 2>nul
if %errorlevel%==0 (
  echo [1/3] Running build.py ...
  python scripts\build.py
  if errorlevel 1 (
    echo [ERROR] build.py failed!
    pause
    exit /b 1
  )
  echo [2/3] Running qa_auditor.py ...
  python scripts\qa_auditor.py
  if errorlevel 1 (
    echo [ERROR] qa_auditor.py failed! Fix errors before pushing.
    pause
    exit /b 1
  )
) else (
  echo [INFO] Python not found, skipping local rebuild and using existing built files.
)
echo [3/3] Pushing 1 atomic commit via GitHub REST API ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\deploy_github.ps1"
if errorlevel 1 (
  echo [ERROR] Deploy failed! See message above.
  pause
  exit /b 1
)
echo [DONE] Deploy complete! Vercel will update automatically in ~30 seconds.
pause
