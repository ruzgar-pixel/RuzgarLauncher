@echo off
chcp 65001 >nul
setlocal EnableExtensions
title RuzgarMC Launcher
cd /d "%~dp0"

rem ---------------------------------------------------------------- Python bul
set "PY="
set "PYW="

py -3 -c "import sys" >nul 2>nul
if not errorlevel 1 (
  set "PY=py -3"
  set "PYW=py -3"
  where pyw >nul 2>nul
  if not errorlevel 1 set "PYW=pyw -3"
  goto :run
)

python -c "import sys" >nul 2>nul
if not errorlevel 1 (
  set "PY=python"
  set "PYW=python"
  where pythonw >nul 2>nul
  if not errorlevel 1 set "PYW=pythonw"
  goto :run
)

python3 -c "import sys" >nul 2>nul
if not errorlevel 1 (
  set "PY=python3"
  set "PYW=python3"
  goto :run
)

goto :nopython

rem ------------------------------------------------------------------- başlat
:run
if not "%~1"=="" (
  rem Argüman verildiyse (ör. eski CLI: --version 1.21.1 --user Ruzgar) konsolda çalıştır
  %PY% "%~dp0ruzgarmc.py" %*
  exit /b %errorlevel%
)
start "" %PYW% "%~dp0ruzgarmc.py"
exit /b 0

rem ------------------------------------------------------- Python yoksa kurulum
:nopython
echo.
echo  RuzgarMC icin Python 3 gerekli ancak bu bilgisayarda bulunamadi.
echo  Java ve oyun dosyalari RuzgarMC tarafindan otomatik indirilir; Python tek on gereksinimdir.
echo.
where winget >nul 2>nul
if errorlevel 1 goto :manual
choice /C EH /M "Python simdi winget ile otomatik kurulsun mu"
if errorlevel 2 goto :manual
echo.
echo  Python kuruluyor, birkac dakika surebilir. Lutfen bekle...
winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
if errorlevel 1 goto :manual
set "PATH=%LOCALAPPDATA%\Programs\Python\Python312;%LOCALAPPDATA%\Programs\Python\Python312\Scripts;%PATH%"
py -3 -c "import sys" >nul 2>nul
if not errorlevel 1 (
  echo  Kurulum tamamlandi. RuzgarMC baslatiliyor...
  start "" "%~f0"
  exit /b 0
)
python -c "import sys" >nul 2>nul
if not errorlevel 1 (
  echo  Kurulum tamamlandi. RuzgarMC baslatiliyor...
  start "" "%~f0"
  exit /b 0
)
echo.
echo  Otomatik kurulum tamamlanamadi. Python'u elle kurup RuzgarMC.bat dosyasini tekrar calistir.
goto :manual

:manual
echo.
echo  Tarayicida Python indirme sayfasi aciliyor...
echo  Kurulumda "Add python.exe to PATH" secenegini isaretlemeyi unutma.
echo  Kurulum bittikten sonra RuzgarMC.bat dosyasina tekrar cift tikla.
start "" "https://www.python.org/downloads/windows/"
pause
exit /b 1
