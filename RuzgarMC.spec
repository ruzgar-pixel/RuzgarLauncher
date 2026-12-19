# -*- mode: python ; coding: utf-8 -*-
# PyInstaller derleme tanımı: tek dosyalık RuzgarMC.exe (Python gerekmez).
# Kullanım: pyinstaller --noconfirm RuzgarMC.spec

from pathlib import Path

ROOT = Path(SPECPATH).resolve()
ICON = ROOT / "installer" / "RuzgarMC.ico"

a = Analysis(
    [str(ROOT / "ruzgarmc.py")],
    pathex=[str(ROOT)],
    binaries=[],
    datas=[(str(ROOT / "web"), "web")],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[
        "tkinter", "unittest", "pydoc", "doctest", "test", "lib2to3",
        "PIL", "numpy", "setuptools", "pip", "distutils",
    ],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="RuzgarMC",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=str(ICON) if ICON.exists() else None,
    version=str(ROOT / "installer" / "version_info.txt") if (ROOT / "installer" / "version_info.txt").exists() else None,
)
