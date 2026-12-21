@echo off
rem Double-click: pull memory vault + active project repos.
rem Active projects changed? Edit the REPOS line only (space separated).
set "REPOS=E:\AI-Memory E:\Projects\old-street-mart E:\Projects\lorenzo E:\Projects\jesus-lithophane E:\Projects\xz04-dont-open-squishy"
set FAIL=0
for %%R in (%REPOS%) do (
  if exist "%%R\.git" (
    echo.
    echo === %%R
    git -C "%%R" pull --ff-only || (echo [FAIL] %%R & set FAIL=1)
  ) else (
    echo [SKIP] %%R not on this PC
  )
)
echo.
if %FAIL%==1 (echo Some repos FAILED, see [FAIL] lines above.) else (echo All synced.)
pause
